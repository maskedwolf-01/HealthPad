"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CloudSlash, ArrowsClockwise, CheckCircle } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { flushQueue, readQueue } from "@/lib/offline/queue";

export default function OfflineSyncBanner() {
  const supabase = useMemo(() => createClient(), []);
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState<number | null>(null);

  const runSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await flushQueue(supabase);
      setPendingCount(result.remainingCount);
      if (result.syncedCount > 0) {
        setJustSynced(result.syncedCount);
        window.setTimeout(() => setJustSynced(null), 4000);
      }
    } finally {
      setSyncing(false);
    }
  }, [supabase, syncing]);

  useEffect(() => {
    setOnline(navigator.onLine);
    setPendingCount(readQueue().length);

    const handleOnline = () => {
      setOnline(true);
      void runSync();
    };
    const handleOffline = () => setOnline(false);
    const handleQueueUpdate = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      setPendingCount(typeof detail === "number" ? detail : readQueue().length);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("healthpad:queue-updated", handleQueueUpdate);

    // Attempt one silent sync on mount if online and items are waiting
    if (navigator.onLine && readQueue().length > 0) {
      void runSync();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("healthpad:queue-updated", handleQueueUpdate);
    };
  }, [runSync]);

  if (online && pendingCount === 0 && justSynced === null) {
    return null;
  }

  return (
    <div className="mb-4">
      {!online ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <CloudSlash className="w-4 h-4 shrink-0" />
            <span>
              You are offline. New visits are saved on this device
              {pendingCount > 0 ? ` (${pendingCount} waiting)` : ""} and will sync
              when internet returns.
            </span>
          </div>
        </div>
      ) : pendingCount > 0 ? (
        <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#0A1628]">
          <span>
            <strong>{pendingCount}</strong> offline visit
            {pendingCount === 1 ? "" : "s"} waiting to upload to the clinic.
          </span>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void runSync()}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#006EFF] text-white font-semibold hover:bg-[#0058CC] disabled:opacity-60"
          >
            <ArrowsClockwise
              className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            <span>{syncing ? "Syncing..." : "Sync Now"}</span>
          </button>
        </div>
      ) : justSynced !== null ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle weight="fill" className="w-4 h-4 shrink-0" />
          <span>
            Synced {justSynced} offline visit{justSynced === 1 ? "" : "s"} to
            the clinic.
          </span>
        </div>
      ) : null}
    </div>
  );
}
