"use client";

import React, { useEffect, useState } from "react";
import {
  ChatsCircle,
  X,
  PaperPlaneRight,
  ShieldCheck,
  WarningCircle,
  CloudSlash,
} from "@phosphor-icons/react";
import { readQueue } from "@/lib/offline/queue";

type Message = {
  id: string;
  role: "user" | "cara";
  text: string;
  offline?: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  periodMonth?: string;
};

const QUICK_PROMPTS_ONLINE = [
  "How many ANC, FP, IMM, and OPD visits this month?",
  "Any pending photo sheets or count differences?",
  "What do I do if a patient already has a folder?",
];

const QUICK_PROMPTS_OFFLINE = [
  "How many offline items are waiting to sync?",
  "How do I log a visit while offline?",
  "What do I do if a patient already has a folder?",
  "How do monthly DHIS2 reports work?",
];

function cleanCaraText(raw: string): string {
  return raw.replace(/\*\*/g, "").replace(/^\s*[-*]\s+/gm, "• ");
}

function getOfflineReply(prompt: string): string {
  const q = prompt.toLowerCase();
  const queue = readQueue();
  const pendingCount = queue.length;
  const pendingVisits = queue.filter((i) => i.table === "encounters").length;
  const pendingTallies = queue.filter((i) => i.table === "dhis2_tallies").length;

  if (
    q.includes("sync") ||
    q.includes("queue") ||
    q.includes("waiting") ||
    q.includes("offline") && q.includes("how many")
  ) {
    if (pendingCount === 0) {
      return "Offline mode: You have 0 items waiting to sync right now. Any new visits you log inside a patient folder will be saved safely on this device and uploaded automatically when internet returns.";
    }
    return `Offline mode: You currently have ${pendingCount} item${pendingCount === 1 ? "" : "s"} waiting to sync (${pendingVisits} visit${pendingVisits === 1 ? "" : "s"}, ${pendingTallies} DHIS2 tall${pendingTallies === 1 ? "y" : "ies"}). Keep working normally—once signal returns, HealthPad will upload them automatically or you can tap "Sync Now" on the top banner.`;
  }

  if (q.includes("visit") || q.includes("log") || q.includes("encounter") || q.includes("anc") || q.includes("opd") || q.includes("imm") || q.includes("fp")) {
    return "Offline visit logging:\n• Open the patient's folder from QR Scan & Lookup (or a previously cached folder).\n• Click Add Visit and choose ANC, FP, IMM, or OPD.\n• Fill in the visit details and save.\n• You will see a 'Waiting to sync' badge—do not worry, it is stored locally and will upload with zero duplicates once internet returns.";
  }

  if (q.includes("already has") || q.includes("duplicate") || q.includes("folder")) {
    return "To prevent duplicate folders:\n• Always search QR Scan & Lookup by HP-XXXX-NG ID, phone number, or full name before adding a new patient.\n• If a possible match appears during registration, open that existing folder instead of creating a second ID.\n• Only tick the override box if you have confirmed it is a completely different person.";
  }

  if (q.includes("dhis") || q.includes("report") || q.includes("tally") || q.includes("monthly")) {
    return "Monthly DHIS2 reporting:\n• Live database counts require internet, so I cannot fetch this month's server totals while offline.\n• When back online, open DHIS2 Reports to compare system visit counts (ANC, FP, IMM, OPD) against your paper tallies, resolve any discrepancies, and export the sheet.";
  }

  if (q.includes("photo") || q.includes("digitize") || q.includes("scan") || q.includes("sheet")) {
    return "Photo Register Check (AI Digitization) needs internet to run OCR on register photos. Hold off on uploading register pages until signal returns, and continue logging individual visits inside patient folders offline.";
  }

  return `I'm currently offline, so I can't check live server counts or run AI analysis right now. Right now you have ${pendingCount} queued item${pendingCount === 1 ? "" : "s"} stored on this device. You can ask me how to log visits offline, check your sync queue, avoid duplicate folders, or prepare DHIS2 reports.`;
}

export default function CaraCopilotDrawer({
  open,
  onClose,
  periodMonth,
}: Props) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "cara",
      text: "Hi, I'm Cara. I can help you check clinic visit counts, photo sheets waiting for review, or monthly report steps. I do not diagnose illness or prescribe medicine.",
    },
  ]);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setPendingCount(readQueue().length);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleQueue = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      setPendingCount(typeof detail === "number" ? detail : readQueue().length);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("healthpad:queue-updated", handleQueue);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("healthpad:queue-updated", handleQueue);
    };
  }, []);

  if (!open) return null;

  const quickPrompts = isOnline ? QUICK_PROMPTS_ONLINE : QUICK_PROMPTS_OFFLINE;

  async function askCara(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setError("");
    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    // Offline-first fallback: answer immediately without waiting for network timeout
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: "cara",
          text: getOfflineReply(trimmed),
          offline: true,
        },
      ]);
      return;
    }

    setSending(true);

    try {
      const res = await fetch("/api/provider/cara", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, periodMonth }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setError(data.error || "Cara could not reply right now.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: "cara",
          text: cleanCaraText(data.reply!),
        },
      ]);
    } catch {
      // Network drop mid-request: fall back smoothly to local offline assistant
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: "cara",
          text: getOfflineReply(trimmed),
          offline: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A1628]/40 backdrop-blur-[1px]">
      <aside className="w-full max-w-md bg-white h-full border-l border-[#E2E8F0] flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
              <ChatsCircle weight="fill" className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#0A1628]">Cara Help</h2>
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                    <CloudSlash className="w-3 h-3" />
                    Offline
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#64748B]">
                {isOnline
                  ? "Records & report guide · No medical advice"
                  : `Local desk help · ${pendingCount} queued`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cara Help"
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0A1628]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!isOnline && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <CloudSlash className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                You are offline. Cara is answering common desk questions locally and watching your sync queue.
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void askCara(q)}
                className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155] hover:border-[#006EFF]"
              >
                {q}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-[#0A1628] text-white ml-6"
                  : m.offline
                    ? "bg-amber-50/70 border border-amber-200 text-[#0A1628] mr-4"
                    : "bg-[#F8FAFC] border border-[#E2E8F0] text-[#0A1628] mr-4"
              }`}
            >
              {m.text}
            </div>
          ))}

          {sending && (
            <div className="text-[11px] text-[#64748B] px-1">
              Checking your clinic numbers...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askCara(input);
          }}
          className="p-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isOnline
                  ? "Ask about visits, photo sheets, or monthly reports..."
                  : "Ask about offline visits, sync queue, or duplicates..."
              }
              className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs focus:outline-none focus:border-[#006EFF]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send question"
              className="h-10 px-3.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-50 inline-flex items-center gap-1"
            >
              <PaperPlaneRight weight="fill" className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              {isOnline
                ? "Only uses your clinic's data · Not for diagnosis"
                : "Offline desk guide · Live AI resumes when online"}
            </span>
          </div>
        </form>
      </aside>
    </div>
  );
}
