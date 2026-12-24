"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MagnifyingGlass,
  FolderOpen,
  FolderPlus,
  FileText,
  CheckCircle,
  Clock,
  Scan,
  User,
  ArrowRight,
  X,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type ExtractedRow = {
  patient_name: string;
  healthpad_id?: string;
  summary: string;
};

type SavedRecord = {
  id: string;
  register_type: string;
  source_file_name: string;
  status: "pending_review" | "verified" | "rejected";
  flagged_count: number;
  extracted_rows: ExtractedRow[] | null;
  created_at: string;
  patient_id: string | null;
  folder_id: string | null;
  patients?: {
    full_name: string;
    hp_id: string;
    phone_normalized: string | null;
  } | null;
};

type ClinicFolder = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
};

const REGISTER_TYPES = [
  "OPD",
  "ANC",
  "DEL_PNC",
  "IMM",
  "IMCI",
  "FP",
  "MAL",
  "HIV_TB",
  "NCD",
  "STI",
  "NTD",
  "LAB",
  "RX",
  "REF",
  "MORT",
];

export default function ProviderRecordsLibraryPage() {
  const supabase = useMemo(() => createClient(), []);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [folders, setFolders] = useState<ClinicFolder[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"all" | "patients" | "folders">("all");
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [activePatientId, setActivePatientId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selected, setSelected] = useState<SavedRecord | null>(null);

  // Create custom folder UI
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  const loadData = useCallback(
    async (facId: string, showSpinner = false) => {
      if (showSpinner) setLoading(true);

      const [recRes, folderRes] = await Promise.all([
        supabase
          .from("register_extractions")
          .select(
            "id, register_type, source_file_name, status, flagged_count, extracted_rows, created_at, patient_id, folder_id, patients(full_name, hp_id, phone_normalized)"
          )
          .eq("facility_id", facId)
          .order("created_at", { ascending: false }),
        supabase
          .from("clinic_folders")
          .select("id, name, description, created_at")
          .eq("facility_id", facId)
          .order("name", { ascending: true }),
      ]);

      const rows = (recRes.data as unknown as SavedRecord[]) ?? [];
      setRecords(rows);
      setFolders((folderRes.data as ClinicFolder[]) ?? []);
      setSelected((prev) => {
        if (!prev) return rows[0] ?? null;
        return rows.find((r) => r.id === prev.id) ?? rows[0] ?? null;
      });
      setLoading(false);
    },
    [supabase]
  );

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
      await loadData(facId, true);
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadData, supabase]);

  // Realtime subscription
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
        () => void loadData(facilityId, false)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "clinic_folders",
          filter: `facility_id=eq.${facilityId}`,
        },
        () => void loadData(facilityId, false)
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadData, supabase]);

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!facilityId || !newFolderName.trim()) return;
    setCreatingFolder(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("clinic_folders").insert({
      facility_id: facilityId,
      name: newFolderName.trim(),
      description: newFolderDesc.trim() || null,
      created_by: user?.id ?? null,
    });

    setCreatingFolder(false);
    if (!error) {
      setNewFolderName("");
      setNewFolderDesc("");
      setShowNewFolder(false);
      await loadData(facilityId, false);
    }
  }

  async function handleMoveToFolder(recordId: string, folderId: string | null) {
    if (!facilityId) return;
    await supabase
      .from("register_extractions")
      .update({ folder_id: folderId })
      .eq("id", recordId)
      .eq("facility_id", facilityId);

    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, folder_id: folderId } : r))
    );
    setSelected((prev) =>
      prev && prev.id === recordId ? { ...prev, folder_id: folderId } : prev
    );
  }

  const patientFolders = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        hp_id: string;
        count: number;
      }
    >();
    for (const r of records) {
      if (!r.patient_id || !r.patients) continue;
      const existing = map.get(r.patient_id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(r.patient_id, {
          id: r.patient_id,
          name: r.patients.full_name,
          hp_id: r.patients.hp_id,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [records]);

  const filtered = records.filter((rec) => {
    if (viewMode === "folders" && activeFolderId && rec.folder_id !== activeFolderId) {
      return false;
    }
    if (viewMode === "patients" && activePatientId && rec.patient_id !== activePatientId) {
      return false;
    }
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
            Records Library &amp; Folders
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Every patient folder and custom clinic folder in one searchable archive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewFolder((v) => !v)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628] hover:border-[#006EFF]"
          >
            <FolderPlus className="w-4 h-4 text-[#006EFF]" />
            <span>New Folder</span>
          </button>

          <Link
            href="/provider/digitize"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
          >
            <Scan className="w-4 h-4" />
            <span>Upload New Photo</span>
          </Link>
        </div>
      </div>

      {/* Inline New Folder Form */}
      {showNewFolder && (
        <form
          onSubmit={handleCreateFolder}
          className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[180px] space-y-1">
            <label className="text-[11px] font-semibold text-[#0A1628]">
              Folder Name
            </label>
            <input
              type="text"
              required
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g. 2026 LGA Monthly Audits"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
            />
          </div>
          <div className="flex-1 min-w-[180px] space-y-1">
            <label className="text-[11px] font-semibold text-[#0A1628]">
              Description (optional)
            </label>
            <input
              type="text"
              value={newFolderDesc}
              onChange={(e) => setNewFolderDesc(e.target.value)}
              placeholder="Short note about what goes here"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={creatingFolder}
            className="h-9 px-4 rounded-lg bg-[#0A1628] text-white text-xs font-semibold disabled:opacity-50"
          >
            {creatingFolder ? "Creating..." : "Create"}
          </button>
          <button
            type="button"
            onClick={() => setShowNewFolder(false)}
            className="h-9 px-2.5 rounded-lg text-[#64748B] hover:text-[#0A1628]"
            aria-label="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* View Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-2">
        <div className="flex gap-1.5">
          {(
            [
              { key: "all", label: `All Files (${records.length})` },
              { key: "patients", label: `Patient Folders (${patientFolders.length})` },
              { key: "folders", label: `Clinic Folders (${folders.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setViewMode(tab.key);
                setActiveFolderId(null);
                setActivePatientId(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === tab.key
                  ? "bg-[#0A1628] text-white"
                  : "bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Folder / Patient Chips */}
      {viewMode === "folders" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveFolderId(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              activeFolderId === null
                ? "bg-[#EFF6FF] border-[#006EFF] text-[#006EFF]"
                : "bg-white border-[#E2E8F0] text-[#475569]"
            }`}
          >
            All Folders
          </button>
          {folders.map((f) => {
            const count = records.filter((r) => r.folder_id === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFolderId(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  activeFolderId === f.id
                    ? "bg-[#EFF6FF] border-[#006EFF] text-[#006EFF]"
                    : "bg-white border-[#E2E8F0] text-[#0A1628]"
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{f.name}</span>
                <span className="text-[10px] text-[#64748B]">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {viewMode === "patients" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActivePatientId(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              activePatientId === null
                ? "bg-[#EFF6FF] border-[#006EFF] text-[#006EFF]"
                : "bg-white border-[#E2E8F0] text-[#475569]"
            }`}
          >
            All Patient Folders
          </button>
          {patientFolders.map((pf) => (
            <button
              key={pf.id}
              type="button"
              onClick={() => setActivePatientId(pf.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                activePatientId === pf.id
                  ? "bg-[#EFF6FF] border-[#006EFF] text-[#006EFF]"
                  : "bg-white border-[#E2E8F0] text-[#0A1628]"
              }`}
            >
              <User className="w-3.5 h-3.5 text-[#006EFF]" />
              <span>{pf.name}</span>
              <span className="font-mono text-[10px] text-[#64748B]">
                ({pf.count})
              </span>
            </button>
          ))}
        </div>
      )}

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
          {REGISTER_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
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
          <p className="text-sm font-semibold text-[#0A1628]">No records found</p>
          <p className="text-xs text-[#64748B]">
            Try clearing your filter or upload a photo on the AI Digitization page.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0] max-h-[540px] overflow-y-auto">
            {filtered.map((rec) => {
              const active = selected?.id === rec.id;
              const folderName = folders.find((f) => f.id === rec.folder_id)?.name;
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

                  {folderName && (
                    <p className="text-[10px] text-[#006EFF] mt-0.5 inline-flex items-center gap-1">
                      <FolderOpen className="w-3 h-3" /> {folderName}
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

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selected.folder_id ?? ""}
                      onChange={(e) =>
                        void handleMoveToFolder(
                          selected.id,
                          e.target.value || null
                        )
                      }
                      className="h-8 px-2 rounded-lg border border-[#CBD5E1] bg-white text-[11px] text-[#0A1628]"
                    >
                      <option value="">No custom folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          Folder: {f.name}
                        </option>
                      ))}
                    </select>

                    {selected.patients && selected.patient_id && (
                      <Link
                        href={`/provider/patients/${selected.patient_id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-semibold text-[#006EFF] hover:bg-blue-100"
                      >
                        <span>
                          {selected.patients.full_name} ({selected.patients.hp_id})
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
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
