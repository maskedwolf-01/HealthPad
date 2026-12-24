"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

export type QueuedMutation = {
  id: string;
  table: "encounters" | "dhis2_tallies" | "nhmis_facility_monthly_logs";
  payload: Record<string, unknown>;
  createdAt: string;
};

export type QueuedItem = QueuedMutation;

const STORAGE_KEY = "healthpad_offline_queue_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readQueue(): QueuedMutation[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

export function readOfflineQueue(): QueuedMutation[] {
  return readQueue();
}

function writeQueue(items: QueuedMutation[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(
      new CustomEvent("healthpad:queue-updated", { detail: items.length })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueMutation(
  table: QueuedMutation["table"],
  payload: Record<string, unknown>
): QueuedMutation {
  const id =
    typeof payload.client_mutation_id === "string" && payload.client_mutation_id
      ? payload.client_mutation_id
      : typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const entry: QueuedMutation = {
    id,
    table,
    payload:
      table === "encounters"
        ? { ...payload, client_mutation_id: id }
        : payload,
    createdAt: new Date().toISOString(),
  };

  const current = readQueue();
  writeQueue([...current, entry]);
  return entry;
}

export function removeQueuedMutation(id: string): void {
  const current = readQueue();
  writeQueue(current.filter((item) => item.id !== id));
}

export async function flushQueue(supabase: SupabaseClient): Promise<{
  syncedCount: number;
  remainingCount: number;
}> {
  if (!isBrowser()) return { syncedCount: 0, remainingCount: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { syncedCount: 0, remainingCount: readQueue().length };
  }

  const queue = readQueue();
  if (queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { syncedCount: 0, remainingCount: queue.length };
  }

  const remaining: QueuedMutation[] = [];
  let syncedCount = 0;

  for (const item of queue) {
    if (item.table === "encounters") {
      const insertPayload = {
        ...item.payload,
        verified_by: user.id,
        verified_at: new Date().toISOString(),
        sync_status: "synced",
      };

      const { error } = await supabase
        .from("encounters")
        .upsert(insertPayload, {
          onConflict: "client_mutation_id",
          ignoreDuplicates: true,
        });

      if (!error) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } else if (item.table === "dhis2_tallies") {
      const { error } = await supabase.from("dhis2_tallies").upsert(item.payload, {
        onConflict: "facility_id,period_month,indicator_code",
      });

      if (!error) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } else if (item.table === "nhmis_facility_monthly_logs") {
      const { error } = await supabase
        .from("nhmis_facility_monthly_logs")
        .upsert(item.payload, {
          onConflict: "facility_id,period,indicator_key",
        });

      if (!error) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } else {
      remaining.push(item);
    }
  }

  writeQueue(remaining);
  return { syncedCount, remainingCount: remaining.length };
}
