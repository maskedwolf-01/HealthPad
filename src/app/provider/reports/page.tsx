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
  FileText,
  ShieldWarning,
  ClipboardText,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import {
  readOfflineQueue,
  enqueueMutation,
  removeQueuedMutation,
} from "@/lib/offline/queue";
import {
  NHMIS_INDICATORS,
  NHMIS_SECTIONS,
  NHMIS_SUBMISSION_DAY_DEADLINE,
  type NhmisSectionNumber,
} from "@/lib/nhmis/catalog";
import {
  buildDataValueSetDedupeKey,
  isFutureDhis2Period,
  isValidDhis2Period,
} from "@/lib/nhmis/disaggregation";
import type { NhmisEncounterPayload } from "@/lib/nhmis/types";

type IndicatorRow = {
  code: string;
  dhis2DataElement: string;
  section: NhmisSectionNumber;
  label: string;
  service: string;
  systemCount: number;
  manualCount: string;
  categoryOptionCombo: string;
  attributeOptionCombo: string;
};

type BaseIndicator = Omit<IndicatorRow, "systemCount" | "manualCount">;

const CORE_SUMMARY_INDICATORS: BaseIndicator[] = Object.values(NHMIS_INDICATORS).map(
  (ind) => ({
    code: ind.key,
    dhis2DataElement: ind.dhis2DataElement,
    section: ind.section,
    label: ind.label,
    service: NHMIS_SECTIONS[ind.section].shortTitle,
    categoryOptionCombo: ind.defaultCategoryOptionCombo,
    attributeOptionCombo: ind.defaultAttributeOptionCombo,
  })
);

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function ProviderReportsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [month, setMonth] = useState(getCurrentMonthValue());
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [facilityCode, setFacilityCode] = useState<string>("PHCC-NG");
  const [dhis2OrgUnitUid, setDhis2OrgUnitUid] = useState<string | null>(null);

  const [rows, setRows] = useState<IndicatorRow[]>(
    CORE_SUMMARY_INDICATORS.map((i) => ({ ...i, systemCount: 0, manualCount: "" }))
  );
  const [verifiedSheets, setVerifiedSheets] = useState(0);
  const [pendingSheets, setPendingSheets] = useState(0);
  const [activeSectionFilter, setActiveSectionFilter] = useState<"all" | "core">("core");

  // Sections 2, 18, 19 facility-level monthly logs
  const [stockoutFlagged, setStockoutFlagged] = useState(false);
  const [stockoutNote, setStockoutNote] = useState("");
  const [functionalBeds, setFunctionalBeds] = useState("");
  const [outreachSessions, setOutreachSessions] = useState("");
  const [savingLogs, setSavingLogs] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const effectiveOrgUnit = dhis2OrgUnitUid?.trim() || facilityCode;
  const period = month.replace("-", "");
  const isFuturePeriod = isFutureDhis2Period(period);
  const isPeriodValid = isValidDhis2Period(period);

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
        .select("facility_id, facilities(facility_code, dhis2_org_unit_uid)")
        .eq("id", user.id)
        .maybeSingle();

      const facId =
        (profile as { facility_id?: string | null } | null)?.facility_id ?? null;
      setFacilityId(facId);

      const facMeta = (
        profile as {
          facilities?: {
            facility_code?: string;
            dhis2_org_unit_uid?: string | null;
          } | null;
        } | null
      )?.facilities;
      if (facMeta?.facility_code) setFacilityCode(facMeta.facility_code);
      setDhis2OrgUnitUid(facMeta?.dhis2_org_unit_uid ?? null);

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
      const yyyymm = selectedMonth.replace("-", "");

      // 1. Live encounter counts (supports both legacy service_unit and new nhmis_data)
      const { data: encounters } = await supabase
        .from("encounters")
        .select("service_unit, nhmis_data")
        .eq("facility_id", facId)
        .gte("created_at", startIso)
        .lt("created_at", endIso);

      const counts: Record<string, number> = {};
      for (const ind of CORE_SUMMARY_INDICATORS) {
        counts[ind.code] = 0;
      }

      for (const enc of encounters ?? []) {
        const nhmis = (enc as { nhmis_data?: NhmisEncounterPayload | null })
          .nhmis_data;
        const legacyUnit = (enc as { service_unit?: string | null }).service_unit;

        if (nhmis?.indicators && nhmis.indicators.length > 0) {
          for (const key of nhmis.indicators) {
            if (counts[key] !== undefined) counts[key] += 1;
          }
        } else if (legacyUnit === "outpatient") {
          counts.OPD_NEW = (counts.OPD_NEW ?? 0) + 1;
        } else if (legacyUnit === "anc") {
          counts.ANC_1 = (counts.ANC_1 ?? 0) + 1;
        } else if (legacyUnit === "immunisation") {
          counts.IMM_PENTA_3 = (counts.IMM_PENTA_3 ?? 0) + 1;
        }
      }

      // 2. Facility-level monthly NHMIS logs (Sections 2, 18, 19)
      const { data: monthlyLogs } = await supabase
        .from("nhmis_facility_monthly_logs")
        .select("section_number, indicator_key, value_numeric, value_bool, notes")
        .eq("facility_id", facId)
        .eq("period", yyyymm);

      let loadedStockoutFlag = false;
      let loadedStockoutNote = "";
      let loadedBeds = "";
      let loadedOutreach = "";

      for (const log of monthlyLogs ?? []) {
        const row = log as {
          section_number: number;
          indicator_key: string;
          value_numeric: number;
          value_bool: boolean | null;
          notes: string | null;
        };

        if (counts[row.indicator_key] !== undefined) {
          counts[row.indicator_key] +=
            row.value_bool !== null ? (row.value_bool ? 1 : 0) : row.value_numeric;
        }

        if (row.indicator_key === "LOG_STOCKOUT_7D") {
          loadedStockoutFlag = Boolean(row.value_bool) || row.value_numeric > 0;
          loadedStockoutNote = row.notes ?? "";
        } else if (row.indicator_key === "LOG_FUNCTIONAL_BEDS") {
          loadedBeds = String(row.value_numeric ?? "");
        } else if (row.indicator_key === "LOG_OUTREACH_SESSIONS") {
          loadedOutreach = String(row.value_numeric ?? "");
        }
      }

      setStockoutFlagged(loadedStockoutFlag);
      setStockoutNote(loadedStockoutNote);
      setFunctionalBeds(loadedBeds);
      setOutreachSessions(loadedOutreach);

      // 3. Digitized register status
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

      // 4. Previously saved paper tallies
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
        return CORE_SUMMARY_INDICATORS.map((ind) => ({
          ...ind,
          systemCount: counts[ind.code] ?? 0,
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
      const tableName = item.table as string;
      const rawPayload = item.payload as Record<string, unknown>;

      if (tableName === "dhis2_tallies") {
        const { error: err } = await supabase
          .from("dhis2_tallies")
          .upsert(rawPayload as never, {
            onConflict: "facility_id,period_month,indicator_code",
          });
        if (!err) {
          removeQueuedMutation(item.id);
          synced += 1;
        } else {
          failed += 1;
          lastError = err.message;
        }
      } else if (tableName === "nhmis_facility_monthly_logs") {
        const { error: err } = await supabase
          .from("nhmis_facility_monthly_logs")
          .upsert(rawPayload as never, {
            onConflict: "facility_id,period,indicator_key",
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
          !rawPayload.recorded_by && user?.id
            ? { ...rawPayload, recorded_by: user.id }
            : rawPayload;

        if (!payloadToInsert.recorded_by) {
          failed += 1;
          lastError = "Sign in first so saved visits can upload.";
          continue;
        }

        const { error: err } = await supabase
          .from(tableName as never)
          .insert(payloadToInsert as never);
        if (!err) {
          removeQueuedMutation(item.id);
          synced += 1;
        } else {
          failed += 1;
          lastError = err.message;
        }
      }
    }

    setQueueCount(readOfflineQueue().length);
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
      if (readOfflineQueue().length > 0) void handleSyncQueue();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (isOnlineNow && pendingCount > 0) void handleSyncQueue();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [handleSyncQueue]);

  useEffect(() => {
    setNotice("");
    void loadPeriodData(month, true);
  }, [loadPeriodData, month]);

  // Realtime refresh for encounters, extractions, tallies, and monthly logs
  useEffect(() => {
    if (!facilityId) return;
    const refresh = () => void loadPeriodData(month, false);

    const channel = supabase
      .channel(`reports-live-${facilityId}-${month}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "encounters", filter: `facility_id=eq.${facilityId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "register_extractions", filter: `facility_id=eq.${facilityId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "dhis2_tallies", filter: `facility_id=eq.${facilityId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "nhmis_facility_monthly_logs", filter: `facility_id=eq.${facilityId}` }, refresh)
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

  const visibleRows = useMemo(() => {
    if (activeSectionFilter === "all") return rows;
    return rows.filter((r) => NHMIS_SECTIONS[r.section].coreEight);
  }, [activeSectionFilter, rows]);

  async function handleSaveReconciliation() {
    if (!facilityId) return;
    setError("");
    setNotice("");
    setSaving(true);

    const periodDate = `${month}-01`;
    const payloads = rows.map((r) => {
      const trimmed = r.manualCount.trim();
      const parsed = trimmed === "" ? null : Number(trimmed);
      const manualNum = parsed !== null && !Number.isNaN(parsed) ? parsed : null;
      const hasDiscrepancy =
        trimmed !== "" && (manualNum === null || manualNum !== r.systemCount);

      return {
        facility_id: facilityId,
        period_month: periodDate,
        indicator_code: r.code,
        indicator_label: r.label,
        system_count: r.systemCount,
        manual_count: manualNum,
        discrepancy_flag: hasDiscrepancy,
        status: hasDiscrepancy ? "draft" : "reconciled",
      };
    });

    const isOfflineNow = typeof navigator !== "undefined" && !navigator.onLine;
    if (!online || isOfflineNow) {
      for (const p of payloads) enqueueMutation("dhis2_tallies", p);
      setQueueCount(readOfflineQueue().length);
      setSaving(false);
      setNotice("No internet: counts saved on this device and will upload automatically.");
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

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("audit_logs").insert({
        facility_id: facilityId,
        actor_id: user.id,
        action: "reports.reconciliation_saved",
        entity_type: "dhis2_tallies",
        metadata: {
          period,
          discrepancies_count: discrepancies.length,
        },
      });
    }

    setNotice(`Saved reconciliation for ${month}.`);
  }

  async function handleSaveFacilityLogs() {
    if (!facilityId) return;
    setError("");
    setNotice("");
    setSavingLogs(true);

    const bedsNum = functionalBeds.trim() === "" ? 0 : Math.max(0, Number(functionalBeds));
    const outreachNum =
      outreachSessions.trim() === "" ? 0 : Math.max(0, Number(outreachSessions));

    const payloads = [
      {
        facility_id: facilityId,
        period,
        section_number: 18,
        indicator_key: "LOG_STOCKOUT_7D",
        value_numeric: stockoutFlagged ? 1 : 0,
        value_bool: stockoutFlagged,
        notes: stockoutNote.trim() || null,
      },
      {
        facility_id: facilityId,
        period,
        section_number: 2,
        indicator_key: "LOG_FUNCTIONAL_BEDS",
        value_numeric: Number.isNaN(bedsNum) ? 0 : bedsNum,
        value_bool: null,
        notes: null,
      },
      {
        facility_id: facilityId,
        period,
        section_number: 19,
        indicator_key: "LOG_OUTREACH_SESSIONS",
        value_numeric: Number.isNaN(outreachNum) ? 0 : outreachNum,
        value_bool: null,
        notes: null,
      },
    ];

    const isOfflineNow = typeof navigator !== "undefined" && !navigator.onLine;
    if (!online || isOfflineNow) {
      for (const p of payloads) enqueueMutation("nhmis_facility_monthly_logs", p);
      setQueueCount(readOfflineQueue().length);
      setSavingLogs(false);
      setNotice("No internet: facility monthly logs saved offline and will upload automatically.");
      return;
    }

    const { error: logErr } = await supabase
      .from("nhmis_facility_monthly_logs")
      .upsert(payloads, {
        onConflict: "facility_id,period,indicator_key",
      });

    setSavingLogs(false);
    if (logErr) {
      setError(logErr.message);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("audit_logs").insert({
        facility_id: facilityId,
        actor_id: user.id,
        action: "reports.monthly_logs_saved",
        entity_type: "nhmis_facility_monthly_logs",
        metadata: {
          period,
          stockout_flagged: stockoutFlagged,
          functional_beds: bedsNum,
          outreach_sessions: outreachNum,
        },
      });
    }

    setNotice(`Saved facility monthly logs (Sections 2, 18, 19) for ${month}.`);
    await loadPeriodData(month, false);
  }

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportDhis2Csv() {
    if (!isPeriodValid) {
      setError("Invalid reporting period. Use YYYY-MM.");
      return;
    }

    const seen = new Set<string>();
    const header =
      "dataElement,period,orgUnit,categoryOptionCombo,attributeOptionCombo,value";
    const lines: string[] = [];

    for (const r of rows) {
      const dedupeKey = buildDataValueSetDedupeKey({
        orgUnit: effectiveOrgUnit,
        period,
        dataElement: r.dhis2DataElement,
        categoryOptionCombo: r.categoryOptionCombo,
        attributeOptionCombo: r.attributeOptionCombo,
      });
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      lines.push(
        `${r.dhis2DataElement},${period},${effectiveOrgUnit},${r.categoryOptionCombo},${r.attributeOptionCombo},${r.systemCount}`
      );
    }

    downloadFile(
      `healthpad-dhis2-dataValueSets-${effectiveOrgUnit}-${period}.csv`,
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8;"
    );
  }

  function handleExportNhmisSummaryCsv() {
    const header = "Section,Section Title,Indicator Code,Indicator,App Count,Paper Count,Status";
    const lines = rows.map((r) => {
      const sec = NHMIS_SECTIONS[r.section];
      const hasManual = r.manualCount.trim() !== "";
      const manualNum = Number(r.manualCount);
      const status = !hasManual
        ? "Not Checked"
        : manualNum === r.systemCount
        ? "Matches"
        : `Variance (${manualNum - r.systemCount})`;
      return `"S${sec.section}","${sec.title}","${r.code}","${r.label}",${r.systemCount},${hasManual ? r.manualCount : ""},${status}`;
    });

    downloadFile(
      `healthpad-nhmis-19-section-summary-${effectiveOrgUnit}-${period}.csv`,
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8;"
    );
  }

  function handleExportJson() {
    const payload = {
      orgUnit: effectiveOrgUnit,
      facilityCode,
      period,
      submissionDeadlineDay: NHMIS_SUBMISSION_DAY_DEADLINE,
      generatedAt: new Date().toISOString(),
      registerSummary: {
        verifiedSheets,
        pendingSheets,
        discrepancyAlerts: discrepancies.length,
      },
      facilityLogs: {
        stockoutFlagged,
        stockoutNote: stockoutNote.trim() || null,
        functionalBeds: functionalBeds.trim() === "" ? null : Number(functionalBeds),
        outreachSessions:
          outreachSessions.trim() === "" ? null : Number(outreachSessions),
      },
      dataValues: rows.map((r) => ({
        dataElement: r.dhis2DataElement,
        section: r.section,
        indicator: r.label,
        period,
        orgUnit: effectiveOrgUnit,
        categoryOptionCombo: r.categoryOptionCombo,
        attributeOptionCombo: r.attributeOptionCombo,
        value: r.systemCount,
        manualTally: r.manualCount.trim() === "" ? null : Number(r.manualCount),
      })),
    };

    downloadFile(
      `healthpad-dhis2-${effectiveOrgUnit}-${period}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8;"
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Monthly NHMIS &amp; DHIS2 Reports
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Reconcile counts before the {NHMIS_SUBMISSION_DAY_DEADLINE}th-of-month LGA deadline and export DHIS2-native CSVs.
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
            {online ? <WifiHigh className="w-3.5 h-3.5" /> : <WifiSlash className="w-3.5 h-3.5" />}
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

      {isFuturePeriod && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <ShieldWarning className="w-4 h-4 shrink-0" />
          <span>
            You selected a future reporting period (<strong>{period}</strong>). DHIS2 typically rejects future monthly submissions.
          </span>
        </div>
      )}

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

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Checked Photo Sheets
          </p>
          <p className="text-2xl font-semibold text-[#0A1628] mt-1">{verifiedSheets}</p>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Photos Waiting
          </p>
          <p className="text-2xl font-semibold text-amber-700 mt-1">{pendingSheets}</p>
        </div>
        <div className="rounded-xl bg-white border border-[#E2E8F0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Count Differences
          </p>
          <p className={`text-2xl font-semibold mt-1 ${discrepancies.length > 0 ? "text-red-600" : "text-emerald-700"}`}>
            {discrepancies.length}
          </p>
        </div>
      </div>

      <section className="rounded-xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              NHMIS Totals ({period})
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setActiveSectionFilter("core")}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                  activeSectionFilter === "core"
                    ? "bg-[#0A1628] text-white"
                    : "bg-[#F1F5F9] text-[#475569]"
                }`}
              >
                Core 8
              </button>
              <button
                type="button"
                onClick={() => setActiveSectionFilter("all")}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                  activeSectionFilter === "all"
                    ? "bg-[#0A1628] text-white"
                    : "bg-[#F1F5F9] text-[#475569]"
                }`}
              >
                All Mapped
              </button>
            </div>
          </div>

          <span className="text-[11px] text-[#64748B]">
            OrgUnit:{" "}
            <strong className="font-mono text-[#0A1628]">{effectiveOrgUnit}</strong>
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            Counting NHMIS visits for {month}...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Section</th>
                  <th className="px-4 py-3 font-semibold">Indicator</th>
                  <th className="px-4 py-3 font-semibold">DHIS2 Element</th>
                  <th className="px-4 py-3 font-semibold">App Count</th>
                  <th className="px-4 py-3 font-semibold">Paper Book</th>
                  <th className="px-4 py-3 font-semibold">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {visibleRows.map((r) => {
                  const hasManual = r.manualCount.trim() !== "";
                  const manualNum = Number(r.manualCount);
                  const mismatch =
                    hasManual && (Number.isNaN(manualNum) || manualNum !== r.systemCount);

                  return (
                    <tr key={r.code}>
                      <td className="px-5 py-3.5 font-mono text-[#64748B]">
                        S{r.section}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#0A1628]">
                        {r.label}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-[#64748B]">
                        {r.dhis2DataElement}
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
            onClick={handleExportNhmisSummaryCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F1F5F9]"
          >
            <FileText className="w-4 h-4 text-[#0A1628]" />
            <span>NHMIS Summary CSV</span>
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
            onClick={handleExportDhis2Csv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
          >
            <FileCsv className="w-4 h-4" />
            <span>DHIS2 Import CSV</span>
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardText className="w-4 h-4 text-[#006EFF]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Facility Monthly Logs · Sections 2, 18 &amp; 19 ({period})
            </h3>
          </div>
          <span className="text-[11px] text-[#64748B]">
            Feeds Cara stock-out alerts &amp; monthly JSON
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1628]">
              <input
                type="checkbox"
                checked={stockoutFlagged}
                onChange={(e) => setStockoutFlagged(e.target.checked)}
              />
              <span>Stock-out ≥ 7 days (S18)</span>
            </label>
            <input
              type="text"
              value={stockoutNote}
              onChange={(e) => setStockoutNote(e.target.value)}
              placeholder="e.g. Penta 3 or Amoxicillin"
              className="w-full h-8 px-2.5 rounded border border-[#CBD5E1] bg-white text-xs"
            />
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
            <label className="block text-xs font-semibold text-[#0A1628]">
              Functional Beds (S2)
            </label>
            <input
              type="number"
              min={0}
              value={functionalBeds}
              onChange={(e) => setFunctionalBeds(e.target.value)}
              placeholder="0"
              className="w-full h-8 px-2.5 rounded border border-[#CBD5E1] bg-white font-mono text-xs"
            />
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
            <label className="block text-xs font-semibold text-[#0A1628]">
              Outreach Sessions (S19)
            </label>
            <input
              type="number"
              min={0}
              value={outreachSessions}
              onChange={(e) => setOutreachSessions(e.target.value)}
              placeholder="0"
              className="w-full h-8 px-2.5 rounded border border-[#CBD5E1] bg-white font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingLogs || loading}
            onClick={() => void handleSaveFacilityLogs()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50"
          >
            <FloppyDisk className="w-4 h-4" />
            <span>{savingLogs ? "Saving Logs..." : "Save Facility Logs"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
