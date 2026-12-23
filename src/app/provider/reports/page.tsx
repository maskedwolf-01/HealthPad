"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileCsv,
  FileJs,
  ArrowsClockwise,
  CheckCircle,
  WarningCircle,
  WifiHigh,
  WifiSlash,
  FloppyDisk,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import {
  readOfflineQueue,
  enqueueMutation,
  removeQueuedMutation,
} from "@/lib/offline/queue";

type IndicatorRow = {
  code: string;
  label: string;
  service: "ANC" | "FP" | "IMM" | "OPD";
  systemCount: number;
  manualCount: string;
};

const BASE_INDICATORS: Omit<IndicatorRow, "systemCount" | "manualCount">[] = [
  { code: "NHMIS_ANC_TOTAL", label: "Antenatal Care (ANC) Visits", service: "ANC" },
  { code: "NHMIS_FP_TOTAL", label: "Family Planning (FP) Visits", service: "FP" },
  { code: "NHMIS_IMM_TOTAL", label: "Routine Immunisation Doses", service: "IMM" },
  { code: "NHMIS_OPD_TOTAL", label: "General Outpatient (OPD) Visits", service: "OPD" },
];

const SERVICE_UNIT_TO_BUCKET: Record<string, "ANC" | "FP" | "IMM" | "OPD"> = {
  anc: "ANC",
  ANC: "ANC",
  family_planning: "FP",
  FP: "FP",
  immunisation: "IMM",
  IMM: "IMM",
  outpatient: "OPD",
  OPD: "OPD",
};

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function ProviderReportsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [month, setMonth] = useState(getCurrentMonthValue());
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [facilityCode, setFacilityCode] = useState<string>("PHCC-NG");
  const [rows, setRows] = useState<IndicatorRow[]>(
    BASE_INDICATORS.map((i) => ({ ...i, systemCount: 0, manualCount: "" }))
  );
  const [verifiedSheets, setVerifiedSheets] = useState(0);
  const [pendingSheets, setPendingSheets] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPeriodData = useCallback(
    async (selectedMonth: string, showSpinner = true) => {
      if (showSpinner) setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please sign in to see this clinic's counts.");
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_id, facilities(facility_code)")
        .eq("id", user.id)
        .maybeSingle();

      const facId =
        (profile as { facility_id?: string | null } | null)?.facility_id ?? null;
      setFacilityId(facId);

      const facMeta = (
        profile as { facilities?: { facility_code?: string } | null } | null
      )?.facilities;
      if (facMeta?.facility_code) {
        setFacilityCode(facMeta.facility_code);
      }

      if (!facId) {
        setError("Your account is not linked to a clinic yet.");
        setLoading(false);
        return;
      }

      const [yearStr, monthStr] = selectedMonth.split("-");
      const year = Number(yearStr);
      const mon = Number(monthStr);
      const startIso = new Date(Date.UTC(year, mon - 1, 1)).toISOString();
      const endIso = new Date(Date.UTC(year, mon, 1)).toISOString();
      const periodDate = `${selectedMonth}-01`;

      // 1. Live encounter counts
      const { data: encounters } = await supabase
        .from("encounters")
        .select("service_unit")
        .eq("facility_id", facId)
        .gte("created_at", startIso)
        .lt("created_at", endIso);

      const counts: Record<"ANC" | "FP" | "IMM" | "OPD", number> = {
        ANC: 0,
        FP: 0,
        IMM: 0,
        OPD: 0,
      };

      for (const enc of encounters ?? []) {
        const unit = (enc as { service_unit?: string | null }).service_unit;
        const bucket = unit ? SERVICE_UNIT_TO_BUCKET[unit] : undefined;
        if (bucket) counts[bucket] += 1;
      }

      // 2. Digitized register status
      const { data: extractions } = await supabase
        .from("register_extractions")
        .select("status")
        .eq("facility_id", facId)
        .gte("created_at", startIso)
        .lt("created_at", endIso);

      setVerifiedSheets(
        (extractions ?? []).filter((x) => x.status === "verified").length
      );
      setPendingSheets(
        (extractions ?? []).filter((x) => x.status === "pending_review").length
      );

      // 3. Previously saved paper tallies (if any)
      const { data: savedTallies } = await supabase
        .from("dhis2_tallies")
        .select("indicator_code, manual_count")
        .eq("facility_id", facId)
        .eq("period_month", periodDate);

      const manualMap = new Map<string, string>();
      for (const t of savedTallies ?? []) {
        if (t.manual_count !== null && t.manual_count !== undefined) {
          manualMap.set(t.indicator_code, String(t.manual_count));
        }
      }

      setRows((prev) => {
        const draftManual = new Map(prev.map((r) => [r.code, r.manualCount]));
        return BASE_INDICATORS.map((ind) => ({
          ...ind,
          systemCount: counts[ind.service],
          // Keep unsaved in-progress typing if the user is mid-edit; otherwise use DB tally
          manualCount: manualMap.get(ind.code) ?? draftManual.get(ind.code) ?? "",
        }));
      });

      setLoading(false);
    },
    [supabase]
  );

  const handleSyncQueue = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const pending = readOfflineQueue();
    if (pending.length === 0) return;

    setSyncing(true);
    setError("");
    setNotice("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let synced = 0;
    let failed = 0;
    let lastError = "";

    for (const item of pending) {
      if (item.table === "dhis2_tallies") {
        const { error: err } = await supabase
          .from("dhis2_tallies")
          .upsert(item.payload, {
            onConflict: "facility_id,period_month,indicator_code",
          });
        if (!err) {
          removeQueuedMutation(item.id);
          synced += 1;
        } else {
          failed += 1;
          lastError = err.message;
        }
      } else {
        const payloadToInsert =
          !item.payload.recorded_by && user?.id
            ? { ...item.payload, recorded_by: user.id }
            : item.payload;

        if (!payloadToInsert.recorded_by) {
          failed += 1;
          lastError = "Sign in first so saved visits can upload.";
          continue;
        }

        const { error: err } = await supabase
          .from(item.table)
          .insert(payloadToInsert);
        if (!err) {
          removeQueuedMutation(item.id);
          synced += 1;
        } else {
          failed += 1;
          lastError = err.message;
        }
      }
    }

    const remaining = readOfflineQueue().length;
    setQueueCount(remaining);
    setSyncing(false);

    if (synced > 0) {
      setNotice(
        failed > 0
          ? `Uploaded ${synced} item(s); ${failed} still waiting on this device.`
          : `Uploaded ${synced} saved item(s).`
      );
      await loadPeriodData(month, false);
    }

    if (failed > 0) {
      setError(
        `Could not upload ${failed} item(s)${lastError ? `: ${lastError}` : "."}`
      );
    }
  }, [loadPeriodData, month, supabase]);

  useEffect(() => {
    const isOnlineNow = typeof navigator !== "undefined" ? navigator.onLine : true;
    setOnline(isOnlineNow);
    const pendingCount = readOfflineQueue().length;
    setQueueCount(pendingCount);

    const handleOnline = () => {
      setOnline(true);
      if (readOfflineQueue().length > 0) {
        void handleSyncQueue();
      }
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (isOnlineNow && pendingCount > 0) {
      void handleSyncQueue();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [handleSyncQueue]);

  useEffect(() => {
    setNotice("");
    void loadPeriodData(month, true);
  }, [loadPeriodData, month]);

  // Realtime subscription: auto-recalculate monthly counts & sheet statuses
  useEffect(() => {
    if (!facilityId) return;

    const refresh = () => {
      void loadPeriodData(month, false);
    };

    const channel = supabase
      .channel(`reports-live-${facilityId}-${month}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "encounters",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "register_extractions",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "dhis2_tallies",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadPeriodData, month, supabase]);

  function updateManual(code: string, value: string) {
    setRows((prev) =>
      prev.map((r) => (r.code === code ? { ...r, manualCount: value } : r))
    );
  }

  const discrepancies = rows.filter((r) => {
    if (r.manualCount.trim() === "") return false;
    const manualNum = Number(r.manualCount);
    return Number.isNaN(manualNum) || manualNum !== r.systemCount;
  });

  async function handleSaveReconciliation() {
    if (!facilityId) return;
    setError("");
    setNotice("");
    setSaving(true);

    const periodDate = `${month}-01`;
    const payloads = rows.map((r) => {
      const manualNum =
        r.manualCount.trim() === "" ? null : Number(r.manualCount.trim());
      const hasDiscrepancy =
        manualNum !== null && (Number.isNaN(manualNum) || manualNum !== r.systemCount);

      return {
        facility_id: facilityId,
        period_month: periodDate,
        indicator_code: r.code,
        indicator_label: r.label,
        system_count: r.systemCount,
        manual_count: Number.isNaN(manualNum as number) ? null : manualNum,
        discrepancy_flag: hasDiscrepancy,
        status: hasDiscrepancy ? "draft" : "reconciled",
      };
    });

    const isOfflineNow = typeof navigator !== "undefined" && !navigator.onLine;
    if (!online || isOfflineNow) {
      for (const p of payloads) {
        enqueueMutation("dhis2_tallies", p);
      }
      setQueueCount(readOfflineQueue().length);
      setSaving(false);
      setNotice(
        "No internet: counts saved on this device and will upload automatically."
      );
      return;
    }

    const { error: upsertErr } = await supabase
      .from("dhis2_tallies")
      .upsert(payloads, {
        onConflict: "facility_id,period_month,indicator_code",
      });

    setSaving(false);

    if (upsertErr) {
      setError(upsertErr.message);
      return;
    }

    setNotice(`Saved counts for ${month}.`);
  }

  function handleExportCsv() {
    const period = month.replace("-", "");
    const header = "dataelement,period,orgunit,categoryoptioncombo,value";
    const lines = rows.map(
      (r) => `${r.code},${period},${facilityCode},default,${r.systemCount}`
    );
    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `healthpad-dhis2-${facilityCode}-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJson() {
    const period = month.replace("-", "");
    const payload = {
      orgUnit: facilityCode,
      period,
      generatedAt: new Date().toISOString(),
      registerSummary: {
        verifiedSheets,
        pendingSheets,
        discrepancyAlerts: discrepancies.length,
      },
      dataValues: rows.map((r) => ({
        dataElement: r.code,
        indicator: r.label,
        period,
        orgUnit: facilityCode,
        categoryOptionCombo: "default",
        value: r.systemCount,
        manualTally: r.manualCount.trim() === "" ? null : Number(r.manualCount),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `healthpad-dhis2-${facilityCode}-${period}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Monthly DHIS2 Report
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Compare app visit counts with your paper tally book before sending.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
              online
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {online ? (
              <WifiHigh className="w-3.5 h-3.5" />
            ) : (
              <WifiSlash className="w-3.5 h-3.5" />
            )}
            <span>{online ? "Online" : "Saving Offline"}</span>
          </span>

          {queueCount > 0 && (
            <button
              type="button"
              disabled={!online || syncing}
              onClick={() => void handleSyncQueue()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A1628] text-white text-xs font-semibold disabled:opacity-50"
            >
              <ArrowsClockwise className="w-3.5 h-3.5" />
              <span>{syncing ? "Uploading..." : `Upload (${queueCount})`}</span>
            </button>
          )}

          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628]"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle weight="fill" className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Checked Photo Sheets
          </p>
          <p className="text-2xl font-semibold text-[#0A1628] mt-1">
            {verifiedSheets}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Photos Waiting
          </p>
          <p className="text-2xl font-semibold text-amber-700 mt-1">
            {pendingSheets}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Count Differences
          </p>
          <p
            className={`text-2xl font-semibold mt-1 ${
              discrepancies.length > 0 ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {discrepancies.length}
          </p>
        </div>
      </div>

      {/* Tally Check Table */}
      <section className="rounded-xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Monthly Totals ({month.replace("-", "")})
          </span>
          <span className="text-[11px] text-[#64748B]">
            Clinic Code:{" "}
            <strong className="font-mono text-[#0A1628]">{facilityCode}</strong>
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            Counting visits for {month}...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">App Count</th>
                  <th className="px-4 py-3 font-semibold">Paper Book</th>
                  <th className="px-4 py-3 font-semibold">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((r) => {
                  const hasManual = r.manualCount.trim() !== "";
                  const manualNum = Number(r.manualCount);
                  const mismatch =
                    hasManual && (Number.isNaN(manualNum) || manualNum !== r.systemCount);

                  return (
                    <tr key={r.code}>
                      <td className="px-5 py-3.5 font-medium text-[#0A1628]">
                        {r.label}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#64748B]">
                        {r.code}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#0A1628]">
                        {r.systemCount}
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="number"
                          min={0}
                          value={r.manualCount}
                          onChange={(e) => updateManual(r.code, e.target.value)}
                          placeholder="Paper total"
                          className="w-28 h-8 px-2.5 rounded border border-[#CBD5E1] font-mono text-xs focus:outline-none focus:border-[#006EFF]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        {!hasManual ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[11px] font-medium">
                            Not Checked
                          </span>
                        ) : mismatch ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-semibold">
                            Off by {manualNum - r.systemCount}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                            Matches
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSaveReconciliation()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F1F5F9] disabled:opacity-50"
          >
            <FloppyDisk className="w-4 h-4 text-[#006EFF]" />
            <span>{saving ? "Saving..." : "Save Check"}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F1F5F9]"
          >
            <FileJs className="w-4 h-4 text-[#0A1628]" />
            <span>Download JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
          >
            <FileCsv className="w-4 h-4" />
            <span>Download DHIS2 CSV</span>
          </button>
        </div>
      </section>
    </div>
  );
}
