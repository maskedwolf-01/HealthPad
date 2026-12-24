"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MagnifyingGlass,
  Folder,
  FolderOpen,
  FolderPlus,
  FileText,
  CheckCircle,
  Clock,
  Scan,
  User,
  ArrowRight,
  ArrowLeft,
  ArrowSquareOut,
  UploadSimple,
  Trash,
  X,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type ExtractedRow = {
  patient_name: string;
  healthpad_id?: string;
  summary: string;
};

type SavedRecord = {
  id: string;
  register_type: string;
  source_file_name: string;
  status: "pending_review" | "verified" | "rejected" | "raw_archive";
  flagged_count: number;
  extracted_rows: ExtractedRow[] | null;
  image_url?: string | null;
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

type PendingDelete =
  | { kind: "folder"; folder: ClinicFolder }
  | { kind: "record"; record: SavedRecord }
  | null;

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

const STORAGE_BUCKET = "register-scans";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export default function ProviderRecordsLibraryPage() {
  const supabase = useMemo(() => createClient(), []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadLockRef = useRef(false);

  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [folders, setFolders] = useState<ClinicFolder[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"all" | "patients" | "folders">("folders");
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

  // Custom delete confirmation modal state
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [deleting, setDeleting] = useState(false);

  // Direct raw upload & signed open UI
  const [uploading, setUploading] = useState(false);
  const [openingFile, setOpeningFile] = useState(false);
  const [uploadCategory, setUploadCategory] = useState("LAB");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(
    async (facId: string, showSpinner = false) => {
      if (showSpinner) setLoading(true);

      const [recRes, folderRes] = await Promise.all([
        supabase
          .from("register_extractions")
          .select(
            "id, register_type, source_file_name, status, flagged_count, extracted_rows, image_url, created_at, patient_id, folder_id, patients(full_name, hp_id, phone_normalized)"
          )
          .eq("facility_id", facId)
          .is("deleted_at", null)
          .order("created_at", { ascending: false }),
        supabase
          .from("clinic_folders")
          .select("id, name, description, created_at")
          .eq("facility_id", facId)
          .is("deleted_at", null)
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
      setUserId(user.id);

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
    setError("");
    setNotice("");

    const { error: createErr } = await supabase.from("clinic_folders").insert({
      facility_id: facilityId,
      name: newFolderName.trim(),
      description: newFolderDesc.trim() || null,
      created_by: userId ?? null,
    });

    setCreatingFolder(false);
    if (createErr) {
      setError(createErr.message);
      return;
    }

    setNewFolderName("");
    setNewFolderDesc("");
    setShowNewFolder(false);
    setViewMode("folders");
    setNotice("Folder created.");
    await loadData(facilityId, false);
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

  async function handleConfirmDelete() {
    if (!facilityId || !pendingDelete) return;
    setDeleting(true);
    setError("");
    setNotice("");

    if (pendingDelete.kind === "folder") {
      const { folder } = pendingDelete;
      const { error: delErr } = await supabase
        .from("clinic_folders")
        .update({
          deleted_at: new Date().toISOString(),
          deleted_by: userId ?? null,
        })
        .eq("id", folder.id)
        .eq("facility_id", facilityId);

      setDeleting(false);
      setPendingDelete(null);

      if (delErr) {
        setError(delErr.message);
        return;
      }

      if (activeFolderId === folder.id) setActiveFolderId(null);
      window.dispatchEvent(new Event("healthpad:recovery-changed"));
      setNotice(`Moved "${folder.name}" to Recovery Bin (kept for 7 days).`);
      await loadData(facilityId, false);
      return;
    }

    const { record } = pendingDelete;
    const { error: delErr } = await supabase
      .from("register_extractions")
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: userId ?? null,
      })
      .eq("id", record.id)
      .eq("facility_id", facilityId);

    setDeleting(false);
    setPendingDelete(null);

    if (delErr) {
      setError(delErr.message);
      return;
    }

    if (selected?.id === record.id) setSelected(null);
    window.dispatchEvent(new Event("healthpad:recovery-changed"));
    setNotice(
      `Moved "${record.source_file_name || "file"}" to Recovery Bin (kept for 7 days).`
    );
    await loadData(facilityId, false);
  }

  async function handleDirectUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !facilityId || uploadLockRef.current) return;

    if (file.size === 0) {
      setError("Selected file is empty.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File exceeds the 10 MB clinic upload limit.");
      return;
    }

    uploadLockRef.current = true;
    setUploading(true);
    setError("");
    setNotice("");

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${facilityId}/raw/${Date.now()}-${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, file, { upsert: false });

      if (uploadErr) {
        setError(`Upload failed: ${uploadErr.message}`);
        return;
      }

      const { error: insertErr } = await supabase.from("register_extractions").insert({
        facility_id: facilityId,
        folder_id: viewMode === "folders" ? activeFolderId : null,
        patient_id: viewMode === "patients" ? activePatientId : null,
        register_type: uploadCategory,
        source_file_name: file.name,
        status: "raw_archive",
        flagged_count: 0,
        extracted_rows: [],
        image_url: path,
        created_by: userId ?? null,
      });

      if (insertErr) {
        setError(`File uploaded, but record could not be saved: ${insertErr.message}`);
        return;
      }

      setNotice(
        `Uploaded "${file.name}" directly to private clinic storage without AI rewriting.`
      );
      await loadData(facilityId, false);
    } finally {
      uploadLockRef.current = false;
      setUploading(false);
    }
  }

  async function handleOpenFile(storedValue: string) {
    setError("");
    if (/^https?:\/\//i.test(storedValue)) {
      window.open(storedValue, "_blank", "noopener,noreferrer");
      return;
    }

    setOpeningFile(true);
    const { data, error: signErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(storedValue, 300);
    setOpeningFile(false);

    if (signErr || !data?.signedUrl) {
      setError(signErr?.message || "Could not generate a secure file link.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) ?? null,
    [activeFolderId, folders]
  );

  const patientFolders = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; hp_id: string; count: number }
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

  const q = search.trim().toLowerCase();

  const matchingFolders = useMemo(() => {
    if (!q) return folders;
    return folders.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.description || "").toLowerCase().includes(q)
    );
  }, [folders, q]);

  const filtered = useMemo(() => {
    return records.filter((rec) => {
      if (viewMode === "folders" && activeFolderId && rec.folder_id !== activeFolderId) {
        return false;
      }
      if (viewMode === "patients" && activePatientId && rec.patient_id !== activePatientId) {
        return false;
      }
      if (typeFilter !== "ALL" && rec.register_type !== typeFilter) return false;
      if (statusFilter !== "ALL" && rec.status !== statusFilter) return false;

      if (!q) return true;

      const folderObj = folders.find((f) => f.id === rec.folder_id);
      const inFolder =
        (folderObj?.name || "").toLowerCase().includes(q) ||
        (folderObj?.description || "").toLowerCase().includes(q);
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

      return inFolder || inFile || inPatient || inRows;
    });
  }, [activeFolderId, activePatientId, folders, q, records, statusFilter, typeFilter, viewMode]);

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx,.csv,.xlsx"
        onChange={(e) => void handleDirectUpload(e)}
        className="hidden"
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === "folder"
            ? `Move "${pendingDelete.folder.name}" to Recovery Bin?`
            : `Move "${pendingDelete?.record.source_file_name || "file"}" to Recovery Bin?`
        }
        description="It will stay in the Recovery Bin for 7 days so staff can restore it, and then it will be permanently deleted."
        confirmLabel="Move to Recovery"
        tone="warning"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Records Library &amp; Folders
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Every patient folder and custom clinic folder in one searchable archive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewFolder((v) => !v)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628] hover:border-[#006EFF]"
          >
            <FolderPlus className="w-4 h-4 text-[#006EFF]" />
            <span>New Folder</span>
          </button>

          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            aria-label="Category for direct upload"
            className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0A1628]"
          >
            {REGISTER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={uploading || !facilityId}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50"
          >
            <UploadSimple className="w-4 h-4" />
            <span>{uploading ? "Uploading..." : "Upload File"}</span>
          </button>

          <Link
            href="/provider/digitize"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
          >
            <Scan className="w-4 h-4" />
            <span>AI Digitize</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <Link
            href="/provider/recovery"
            className="font-semibold underline whitespace-nowrap"
          >
            View Recovery Bin
          </Link>
        </div>
      )}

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
              placeholder="e.g. Laboratory Results"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
            />
          </div>
          <div className="flex-1 min-w-[200px] space-y-1">
            <label className="text-[11px] font-semibold text-[#0A1628]">
              Description (visible on folder card)
            </label>
            <input
              type="text"
              value={newFolderDesc}
              onChange={(e) => setNewFolderDesc(e.target.value)}
              placeholder="Short note so other staff know what belongs here"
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

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <MagnifyingGlass className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search folders, descriptions, patient name, phone, HP-XXXX-NG, or file..."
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
          <option value="raw_archive">Original File (No AI)</option>
          <option value="verified">Checked</option>
          <option value="pending_review">Waiting for Review</option>
        </select>
      </div>

      {viewMode === "folders" && !activeFolder && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {matchingFolders.map((f) => {
            const count = records.filter((r) => r.folder_id === f.id).length;
            return (
              <div
                key={f.id}
                onClick={() => setActiveFolderId(f.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveFolderId(f.id);
                  }
                }}
                className="cursor-pointer text-left rounded-xl border border-[#E2E8F0] bg-white hover:border-[#006EFF] hover:shadow-sm transition-all p-4 space-y-2 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <Folder
                    weight="duotone"
                    className="w-11 h-11 text-amber-500 shrink-0 group-hover:scale-105 transition-transform"
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[10px] font-semibold text-[#475569]">
                      {count} {count === 1 ? "file" : "files"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingDelete({ kind: "folder", folder: f });
                      }}
                      title="Move folder to Recovery Bin"
                      aria-label={`Delete folder ${f.name}`}
                      className="p-1 rounded-md text-[#94A3B8] hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0A1628] group-hover:text-[#006EFF]">
                    {f.name}
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5 line-clamp-2">
                    {f.description || "No description provided."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "folders" && activeFolder && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveFolderId(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#006EFF] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Clinic Folders</span>
            </button>
            <div className="flex items-center gap-2">
              <Folder weight="duotone" className="w-6 h-6 text-amber-500" />
              <h3 className="text-base font-bold text-[#0A1628]">
                {activeFolder.name}
              </h3>
            </div>
            <p className="text-xs text-[#475569]">
              {activeFolder.description || "No description provided for this folder."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingDelete({ kind: "folder", folder: activeFolder })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
            >
              <Trash className="w-4 h-4" />
              <span>Delete Folder</span>
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B]"
            >
              <UploadSimple className="w-4 h-4" />
              <span>Upload Into Folder</span>
            </button>
          </div>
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

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-xs text-[#64748B]">
          Loading saved records...
        </div>
      ) : viewMode === "folders" && !activeFolder && matchingFolders.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold text-[#0A1628]">
            No folders match &quot;{search}&quot;
          </p>
          <p className="text-xs text-[#64748B]">
            Try clearing your search or click New Folder to create one.
          </p>
        </div>
      ) : (viewMode !== "folders" || Boolean(activeFolder)) && filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold text-[#0A1628]">No records found</p>
          <p className="text-xs text-[#64748B]">
            Click <strong>Upload File</strong> to store an original document here, or use{" "}
            <strong>AI Digitize</strong> for structured extraction.
          </p>
        </div>
      ) : viewMode !== "folders" || Boolean(activeFolder) ? (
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
                          : rec.status === "raw_archive"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {rec.status === "verified" ? (
                        <>
                          <CheckCircle className="w-3 h-3" /> Checked
                        </>
                      ) : rec.status === "raw_archive" ? (
                        <>Original File</>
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
                      {rec.status === "raw_archive"
                        ? "Archived original (no AI)"
                        : `Clinic register · ${(rec.extracted_rows ?? []).length} rows`}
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

                    {selected.image_url && (
                      <button
                        type="button"
                        disabled={openingFile}
                        onClick={() => void handleOpenFile(selected.image_url!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A1628] text-white text-[11px] font-semibold hover:bg-[#1E293B] disabled:opacity-50"
                      >
                        <span>{openingFile ? "Opening..." : "Open File"}</span>
                        <ArrowSquareOut className="w-3 h-3" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPendingDelete({ kind: "record", record: selected })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100"
                    >
                      <Trash className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>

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
                      {selected.status === "raw_archive"
                        ? "This file was uploaded as an untouched original without AI extraction."
                        : "No extracted rows saved on this sheet."}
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
      ) : null}
    </div>
  );
}
