"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MagnifyingGlass,
  FolderOpen,
  FileText,
  CheckCircle,
  Clock,
  Scan,
  User,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type ExtractedRow = {
  patient_name: string;
  healthpad_id?: string;
  summary: string;
};

type SavedRecord = {
  id: string;
  register_type: "ANC" | "IMM" | "OPD" | "FP";
  source_file_name: string;
  status: "pending_review" | "verified" | "rejected";
  flagged_count: number;
  extracted_rows: ExtractedRow[] | null;
  created_at: string;
  patient_id: string | null;
  patients?: {
    full_name: string;
    hp_id: string;
    phone_normalized: string | null;
  } | null;
};

export default function ProviderRecordsLibraryPage() {
  const supabase = useMemo(() => createClient(), []);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selected, setSelected] = useState<SavedRecord | null>(null);

  const loadRecords = useCallback(
    async (facId: string, showSpinner = false) => {
      if (showSpinner) setLoading(true);

      const { data } = await supabase
        .from("register_extractions")
        .select(
          "id, register_type, source_file_name, status, flagged_count, extracted_rows, created_at, patient_id, patients(full_name, hp_id, phone_normalized)"
        )
        .eq("facility_id", facId)
        .order("created_at", { ascending: false });

      const rows = (data as unknown as SavedRecord[]) ?? [];
      setRecords(rows);
      setSelected((prev) => {
        if (!prev) return rows[0] ?? null;
        return rows.find((r) => r.id === prev.id) ?? rows[0] ?? null;
      });
      setLoading(false);
    },
    [supabase]
  );

  // Initial facility lookup + first load
  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_id")
        .eq("id", user.id)
        .maybeSingle();

      const facId =
        (profile as { facility_id?: string | null } | null)?.facility_id ?? null;
      if (!facId || !active) {
        setLoading(false);
        return;
      }

      setFacilityId(facId);
      await loadRecords(facId, true);
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadRecords, supabase]);

  // Realtime subscription: keep register library & active preview fresh automatically
  useEffect(() => {
    if (!facilityId) return;

    const channel = supabase
      .channel(`records-library-${facilityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "register_extractions",
          filter: `facility_id=eq.${facilityId}`,
        },
        () => {
          void loadRecords(facilityId, false);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadRecords, supabase]);

  const filtered = records.filter((rec) => {
    if (typeFilter !== "ALL" && rec.register_type !== typeFilter) return false;
    if (statusFilter !== "ALL" && rec.status !== statusFilter) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;

    const inFile = (rec.source_file_name || "").toLowerCase().includes(q);
    const inPatient =
      (rec.patients?.full_name || "").toLowerCase().includes(q) ||
      (rec.patients?.hp_id || "").toLowerCase().includes(q) ||
      (rec.patients?.phone_normalized || "").toLowerCase().includes(q);
    const inRows = (rec.extracted_rows ?? []).some(
      (r) =>
        (r.patient_name || "").toLowerCase().includes(q) ||
        (r.healthpad_id || "").toLowerCase().includes(q) ||
        (r.summary || "").toLowerCase().includes(q)
    );

    return inFile || inPatient || inRows;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Records Library
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Find every uploaded register sheet and patient-linked record in your clinic.
          </p>
        </div>

        <Link
          href="/provider/digitize"
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
        >
          <Scan className="w-4 h-4" />
          <span>Upload New Photo</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <MagnifyingGlass className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, phone, HP-XXXX-NG, or file name..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] bg-white text-xs focus:outline-none focus:border-[#006EFF]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
        >
          <option value="ALL">All Types</option>
          <option value="ANC">ANC</option>
          <option value="IMM">Immunisation</option>
          <option value="OPD">OPD</option>
          <option value="FP">Family Planning</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
        >
          <option value="ALL">All Status</option>
          <option value="verified">Checked</option>
          <option value="pending_review">Waiting for Review</option>
        </select>
      </div>

      {/* List + Preview */}
      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-xs text-[#64748B]">
          Loading saved records...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold text-[#0A1628]">
            No records found
          </p>
          <p className="text-xs text-[#64748B]">
            Try clearing your search or upload a new photo on the AI Digitization page.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0] max-h-[540px] overflow-y-auto">
            {filtered.map((rec) => {
              const active = selected?.id === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelected(rec)}
                  className={`w-full p-4 text-left transition-colors ${
                    active ? "bg-[#EFF6FF]" : "hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#006EFF]">
                      {rec.register_type}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        rec.status === "verified"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {rec.status === "verified" ? (
                        <>
                          <CheckCircle className="w-3 h-3" /> Checked
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Waiting
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#0A1628] mt-1 truncate">
                    {rec.source_file_name || "Uploaded Sheet"}
                  </p>

                  {rec.patients ? (
                    <p className="text-[11px] text-[#475569] mt-1 inline-flex items-center gap-1">
                      <User className="w-3 h-3 text-[#006EFF]" />
                      {rec.patients.full_name} · {rec.patients.hp_id}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#64748B] mt-1">
                      Clinic register · {(rec.extracted_rows ?? []).length} rows
                    </p>
                  )}

                  <p className="text-[10px] text-[#94A3B8] mt-1">
                    {new Date(rec.created_at).toLocaleDateString()}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#006EFF]" />
                      <h3 className="text-sm font-bold text-[#0A1628]">
                        {selected.source_file_name || "Saved Sheet"}
                      </h3>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {selected.register_type} · Saved{" "}
                      {new Date(selected.created_at).toLocaleString()}
                    </p>
                  </div>

                  {selected.patients && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-semibold text-[#006EFF]">
                      Linked: {selected.patients.full_name} (
                      {selected.patients.hp_id})
                    </span>
                  )}
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {(selected.extracted_rows ?? []).length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No extracted rows saved on this sheet.
                    </p>
                  ) : (
                    (selected.extracted_rows ?? []).map((row, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0A1628]">
                            {row.patient_name || "Unnamed row"}
                          </span>
                          {row.healthpad_id && (
                            <span className="font-mono text-[10px] text-[#006EFF]">
                              {row.healthpad_id}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569]">{row.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#64748B]">
                Select a record on the left to view its details.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
