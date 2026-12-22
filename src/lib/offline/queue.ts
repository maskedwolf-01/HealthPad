export type QueuedMutation = {
  id: string;
  table: "encounters" | "dhis2_tallies";
  payload: Record<string, unknown>;
  createdAt: string;
};

const STORAGE_KEY = "healthpad_offline_queue_v1";

export function readOfflineQueue(): QueuedMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueMutation(
  table: QueuedMutation["table"],
  payload: Record<string, unknown>
): QueuedMutation {
  const item: QueuedMutation = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    table,
    payload,
    createdAt: new Date().toISOString(),
  };
  const next = [...readOfflineQueue(), item];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return item;
}

export function removeQueuedMutation(id: string): void {
  const next = readOfflineQueue().filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
}
