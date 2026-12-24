"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Trash,
  ArrowCounterClockwise,
  Folder,
  FileText,
  WarningCircle,
  Clock,
  ArrowLeft,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type DeletedFolder = {
  id: string;
  name: string;
  description: string | null;
  deleted_at: string;
};

type DeletedFile = {
  id: string;
  register_type: string;
  source_file_name: string;
  status: string;
  deleted_at: string;
  patients?: {
    full_name: string;
    hp_id: string;
  } | null;
};

type PendingPermanentDelete =
  | { kind: "folder"; folder: DeletedFolder }
  | { kind: "file"; file: DeletedFile }
  | null;

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function formatCountdown(deletedAt: string, nowMs: number): {
  label: string;
  urgent: boolean;
  expired: boolean;
} {
  const expiresAt = new Date(deletedAt).getTime() + SEVEN_DAYS_MS;
  const remaining = expiresAt - nowMs;

  if (remaining <= 0) {
    return { label: "Expiring now", urgent: true, expired: true };
  }

  const totalHours = Math.floor(remaining / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

  if (days >= 1) {
    return {
      label: `${days}d ${hours}h left`,
      urgent: days <= 1,
      expired: false,
    };
  }
  return {
    label: `${hours}h ${mins}m left`,
    urgent: true,
    expired: false,
  };
}

export default function ProviderRecoveryPage() {
  const supabase = useMemo(() => createClient(), []);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [folders, setFolders] = useState<DeletedFolder[]>([]);
  const [files, setFiles] = useState<DeletedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingPermanentDelete>(null);
  const [deletingForever, setDeletingForever] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const loadRecovery = useCallback(
    async (facId: string, showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError("");

      const cutoffIso = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
      await Promise.all([
        supabase
          .from("register_extractions")
          .delete()
          .eq("facility_id", facId)
          .not("deleted_at", "is", null)
          .lt("deleted_at", cutoffIso),
        supabase
          .from("clinic_folders")
          .delete()
          .eq("facility_id", facId)
          .not("deleted_at", "is", null)
          .lt("deleted_at", cutoffIso),
      ]);

      const [folderRes, fileRes] = await Promise.all([
        supabase
          .from("clinic_folders")
          .select("id, name, description, deleted_at")
          .eq("facility_id", facId)
          .not("deleted_at", "is", null)
          .order("deleted_at", { ascending: true }),
        supabase
          .from("register_extractions")
          .select(
            "id, register_type, source_file_name, status, deleted_at, patients(full_name, hp_id)"
          )
          .eq("facility_id", facId)
          .not("deleted_at", "is", null)
          .order("deleted_at", { ascending: true }),
      ]);

      setFolders((folderRes.data as DeletedFolder[]) ?? []);
      setFiles((fileRes.data as unknown as DeletedFile[]) ?? []);
      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    let active = true;

    async function init() {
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
      await loadRecovery(facId, true);
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadRecovery, supabase]);

  useEffect(() => {
    if (!facilityId) return;

    const refresh = () => void loadRecovery(facilityId, false);
    const channel = supabase
      .channel(`recovery-bin-${facilityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "clinic_folders",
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
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadRecovery, supabase]);

  async function handleRestoreFolder(folder: DeletedFolder) {
    if (!facilityId) return;
    setBusyId(folder.id);
    setError("");
    setNotice("");

    const { error: err } = await supabase
      .from("clinic_folders")
      .update({ deleted_at: null, deleted_by: null })
      .eq("id", folder.id)
      .eq("facility_id", facilityId);

    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }

    window.dispatchEvent(new Event("healthpad:recovery-changed"));
    setNotice(`Restored folder "${folder.name}" to Records Library.`);
    await loadRecovery(facilityId, false);
  }

  async function handleRestoreFile(file: DeletedFile) {
    if (!facilityId) return;
    setBusyId(file.id);
    setError("");
    setNotice("");

    const { error: err } = await supabase
      .from("register_extractions")
      .update({ deleted_at: null, deleted_by: null })
      .eq("id", file.id)
      .eq("facility_id", facilityId);

    setBusyId(null);
    if (err) {
      setError(err.message);
      return;
    }

    window.dispatchEvent(new Event("healthpad:recovery-changed"));
    setNotice(`Restored "${file.source_file_name}" to Records Library.`);
    await loadRecovery(facilityId, false);
  }

  async function handleConfirmPermanentDelete() {
    if (!facilityId || !pendingDelete) return;
    setDeletingForever(true);
    setError("");
    setNotice("");

    if (pendingDelete.kind === "folder") {
      const { folder } = pendingDelete;
      const { error: err } = await supabase
        .from("clinic_folders")
        .delete()
        .eq("id", folder.id)
        .eq("facility_id", facilityId);

      setDeletingForever(false);
      setPendingDelete(null);

      if (err) {
        setError(err.message);
        return;
      }

      window.dispatchEvent(new Event("healthpad:recovery-changed"));
      setNotice(`Permanently deleted folder "${folder.name}".`);
      await loadRecovery(facilityId, false);
      return;
    }

    const { file } = pendingDelete;
    const { error: err } = await supabase
      .from("register_extractions")
      .delete()
      .eq("id", file.id)
      .eq("facility_id", facilityId);

    setDeletingForever(false);
    setPendingDelete(null);

    if (err) {
      setError(err.message);
      return;
    }

    window.dispatchEvent(new Event("healthpad:recovery-changed"));
    setNotice(`Permanently deleted "${file.source_file_name}".`);
    await loadRecovery(facilityId, false);
  }

  const totalCount = folders.length + files.length;

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === "folder"
            ? `Permanently delete folder "${pendingDelete.folder.name}"?`
            : `Permanently delete "${pendingDelete?.file.source_file_name || "file"}"?`
        }
        description="This action cannot be undone. The item will be wiped from the clinic archive immediately."
        confirmLabel="Delete Forever"
        tone="danger"
        loading={deletingForever}
        onConfirm={() => void handleConfirmPermanentDelete()}
        onCancel={() => {
          if (!deletingForever) setPendingDelete(null);
        }}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/provider/records"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#006EFF] hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Records Library</span>
          </Link>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Recovery Bin
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Deleted folders and files stay here for 7 days before permanent removal.
          </p>
        </div>

        {totalCount > 0 && (
          <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
            {totalCount} {totalCount === 1 ? "item" : "items"} in recovery
          </span>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <WarningCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-xs text-[#64748B]">
          Loading recovery bin...
        </div>
      ) : totalCount === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center space-y-2">
          <Trash className="w-9 h-9 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold text-[#0A1628]">
            Recovery Bin is empty
          </p>
          <p className="text-xs text-[#64748B]">
            Any folder or file you delete from Records Library will appear here for 7 days.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {folders.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Deleted Folders ({folders.length})
              </h3>
              <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
                {folders.map((folder) => {
                  const countdown = formatCountdown(folder.deleted_at, nowMs);
                  const busy = busyId === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Folder
                          weight="duotone"
                          className="w-8 h-8 text-amber-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A1628] truncate">
                            {folder.name}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {folder.description || "No description"}
                          </p>
                          <span
                            className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${
                              countdown.urgent ? "text-red-600" : "text-amber-700"
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            {countdown.label} before permanent wipe
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRestoreFolder(folder)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#006EFF] hover:bg-blue-100 disabled:opacity-50"
                        >
                          <ArrowCounterClockwise className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPendingDelete({ kind: "folder", folder })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash className="w-3.5 h-3.5" />
                          <span>Delete Forever</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {files.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Deleted Files ({files.length})
              </h3>
              <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
                {files.map((file) => {
                  const countdown = formatCountdown(file.deleted_at, nowMs);
                  const busy = busyId === file.id;
                  return (
                    <div
                      key={file.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <FileText className="w-7 h-7 text-[#64748B] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A1628] truncate">
                            {file.source_file_name || "Saved Record"}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {file.register_type}
                            {file.patients
                              ? ` · ${file.patients.full_name} (${file.patients.hp_id})`
                              : ""}
                          </p>
                          <span
                            className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${
                              countdown.urgent ? "text-red-600" : "text-amber-700"
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            {countdown.label} before permanent wipe
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRestoreFile(file)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#006EFF] hover:bg-blue-100 disabled:opacity-50"
                        >
                          <ArrowCounterClockwise className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPendingDelete({ kind: "file", file })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash className="w-3.5 h-3.5" />
                          <span>Delete Forever</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
