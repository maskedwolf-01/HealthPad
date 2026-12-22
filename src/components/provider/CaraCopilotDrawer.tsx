"use client";

import React, { useState } from "react";
import {
  ChatsCircle,
  X,
  PaperPlaneRight,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";

type Message = {
  id: string;
  role: "user" | "cara";
  text: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  periodMonth?: string;
};

const QUICK_PROMPTS = [
  "How many ANC, FP, IMM, and OPD visits this month?",
  "Any pending photo sheets or count differences?",
  "What do I do if a patient already has a folder?",
];

function cleanCaraText(raw: string): string {
  return raw.replace(/\*\*/g, "").replace(/^\s*[-*]\s+/gm, "• ");
}

export default function CaraCopilotDrawer({
  open,
  onClose,
  periodMonth,
}: Props) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "cara",
      text: "Hi, I'm Cara. I can help you check clinic visit counts, photo sheets waiting for review, or monthly report steps. I do not diagnose illness or prescribe medicine.",
    },
  ]);

  if (!open) return null;

  async function askCara(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setError("");
    setSending(true);

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network problem reaching Cara. Try again."
      );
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
              <h2 className="text-sm font-bold text-[#0A1628]">Cara Help</h2>
              <p className="text-[11px] text-[#64748B]">
                Records &amp; report guide · No medical advice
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
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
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
              placeholder="Ask about visits, photo sheets, or monthly reports..."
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
            <span>Only uses your clinic&apos;s data · Not for diagnosis</span>
          </div>
        </form>
      </aside>
    </div>
  );
}
