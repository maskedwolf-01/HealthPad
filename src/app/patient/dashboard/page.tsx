"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  QrCode,
  ClipboardText,
  ClockCounterClockwise,
  SignOut,
  WarningOctagon,
  ShieldCheck,
  CheckCircle,
  FirstAidKit,
  PhoneCall,
  Robot,
  PaperPlaneRight,
  Key,
} from "@phosphor-icons/react";

type PatientCard = {
  id: string;
  hp_id: string;
  full_name: string;
  date_of_birth: string | null;
  phone_normalized: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string[];
  next_of_kin_name: string | null;
  next_of_kin_phone: string | null;
  facility_code: string | null;
  facility_name: string | null;
};

type PatientRecordItem = {
  id: string;
  facility_name: string;
  record_type: string;
  title: string;
  notes: string | null;
  verified: boolean;
  created_at: string;
};

type AccessLogItem = {
  id: string;
  facility_name: string;
  access_level: string;
  scanned_at: string;
};

type ChatMessage = {
  role: "user" | "ai";
  text: string;
};

type SessionPayload = {
  patient: PatientCard;
  records: PatientRecordItem[];
  logs: AccessLogItem[];
  synced_at?: string;
};

function buildOfflinePatientReply(question: string, data: SessionPayload): string {
  const q = question.toLowerCase();
  const { patient, records } = data;
  const allergiesText =
    patient.allergies && patient.allergies.length > 0
      ? patient.allergies.join(", ")
      : "None listed on your card";

  if (q.includes("avoid") || q.includes("allerg") || q.includes("drug")) {
    return `Offline card check: Listed allergies are ${allergiesText}. Always confirm medications with a licensed clinician or pharmacist before taking them.`;
  }

  if (q.includes("last visit") || q.includes("record") || q.includes("visit")) {
    const latest = records[0];
    if (!latest) {
      return "Offline card check: No clinic visits are saved on your card yet.";
    }
    return `Offline card check: Latest entry is ${latest.title} (${latest.record_type.replace("_", " ")}) at ${latest.facility_name} on ${new Date(latest.created_at).toLocaleDateString()}. ${latest.notes || ""}`.trim();
  }

  const emergency = patient.next_of_kin_phone
    ? `${patient.next_of_kin_name || "Emergency contact"} (${patient.next_of_kin_phone})`
    : "Not listed";

  return `Offline card summary for ${patient.full_name} (${patient.hp_id}): Blood group ${patient.blood_group || "—"}, genotype ${patient.genotype || "—"}, allergies: ${allergiesText}, emergency contact: ${emergency}.`;
}

export default function PatientDashboardPage() {
  const [tab, setTab] = useState<"passport" | "timeline" | "ai" | "audit">("passport");
  const [loading, setLoading] = useState(true);
  const [sessionData, setSessionData] = useState<SessionPayload | null>(null);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  // Patient ID + password sign-in state
  const [hpIdInput, setHpIdInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  // Ask AI State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "ai",
      text: "Hi! Ask me about your blood group, allergies, emergency contact, or clinic records.",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [aiThinking, setAiThinking] = useState(false);

  const showToast = useCallback((msg: string) => {
    setLiveToast(msg);
    window.setTimeout(() => {
      setLiveToast((prev) => (prev === msg ? null : prev));
    }, 5000);
  }, []);

  const loadSession = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await fetch("/api/patient/session", { cache: "no-store" });
      if (!res.ok) {
        if (!quiet) setSessionData(null);
        return;
      }
      const payload = (await res.json()) as SessionPayload;
      setSessionData(payload);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  // Refresh cached session quietly when connectivity returns
  useEffect(() => {
    const onOnline = () => {
      void loadSession(true).then(() => {
        showToast("Back online · Card synced");
      });
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [loadSession, showToast]);

  // Quietly refresh card when the patient returns to this tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && navigator.onLine && sessionData) {
        void loadSession(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [loadSession, sessionData]);

  async function handlePatientLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSigningIn(true);

    try {
      const res = await fetch("/api/patient/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hp_id: hpIdInput.trim().toUpperCase(),
          password: passwordInput,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(
          payload.error || "Check your HealthPad ID and password and try again."
        );
        return;
      }
      setPasswordInput("");
      await loadSession();
      showToast("Signed in to your HealthPad card");
    } catch {
      setAuthError("Network issue while signing in. Try again.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/patient/logout", { method: "POST" }).catch(() => null);
    setSessionData(null);
  }

  async function askAi(questionText: string) {
    const q = questionText.trim();
    if (!q || aiThinking || !sessionData) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setChatInput("");

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: buildOfflinePatientReply(q, sessionData) },
      ]);
      return;
    }

    setAiThinking(true);

    try {
      const summary = {
        hp_id: sessionData.patient.hp_id,
        blood_group: sessionData.patient.blood_group,
        genotype: sessionData.patient.genotype,
        allergies: sessionData.patient.allergies,
      };
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          vitals: summary,
          patientSummary: summary,
          records: sessionData.records.slice(0, 10),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: buildOfflinePatientReply(q, sessionData) },
        ]);
        return;
      }
      setMessages((prev) => [...prev, { role: "ai", text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: buildOfflinePatientReply(q, sessionData) },
      ]);
    } finally {
      setAiThinking(false);
    }
  }

  if (loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-white text-sm font-semibold text-[#64748B]">
        Loading your HealthPad...
      </div>
    );
  }

  if (!sessionData) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] flex flex-col">
        <header className="h-14 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-5 w-auto object-contain"
            />
          </Link>
          <Link
            href="/login"
            className="text-xs font-bold text-[#006EFF] hover:underline"
          >
            Clinic staff login
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={handlePatientLogin}
            className="w-full max-w-sm rounded-3xl bg-white border border-[#E2E8F0] p-6 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center shrink-0">
                <Key weight="duotone" className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-[#0A1628]">
                  Open Your HealthPad
                </h1>
                <p className="text-xs text-[#64748B]">
                  Sign in with the HealthPad ID and password given by your clinic.
                </p>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {authError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                HealthPad ID
              </label>
              <input
                type="text"
                required
                value={hpIdInput}
                onChange={(e) => setHpIdInput(e.target.value)}
                placeholder="HP-8492-NG"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono uppercase focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Password
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full h-11 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] disabled:opacity-60"
            >
              {signingIn ? "Checking..." : "View My Card"}
            </button>

            <p className="text-center text-[11px] text-[#64748B]">
              First time?{" "}
              <Link href="/login/patient" className="font-bold text-[#006EFF] hover:underline">
                Activate with clinic code
              </Link>
            </p>
          </form>
        </main>
      </div>
    );
  }

  const { patient, records, logs } = sessionData;
  const qrPayload = `HEALTHPAD:${patient.hp_id}`;

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] pb-24">
      {liveToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-[400px] bg-[#0A1628] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle weight="fill" className="w-5 h-5 text-[#6EADFF] shrink-0" />
          <span>{liveToast}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[520px] mx-auto px-4 h-14 flex items-center justify-between">
          <img
            src="/images/logo-blue.png"
            alt="HealthPad"
            className="h-5 w-auto object-contain"
          />
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#0A1628]"
          >
            <SignOut weight="bold" className="w-4 h-4" />
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-[520px] mx-auto px-4 pt-5 space-y-5">
        {tab === "passport" && (
          <div className="space-y-4">
            <div className="bg-[#0A1628] rounded-[26px] p-4 shadow-xl space-y-4">
              <div className="bg-white rounded-[20px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <img
                    src="/images/logo-blue.png"
                    alt="HealthPad"
                    className="h-4 w-auto object-contain"
                  />
                  <span className="text-[10px] font-bold tracking-widest uppercase text-[#64748B]">
                    Health Card
                  </span>
                </div>

                <div className="h-px bg-[#E2E8F0]" />

                <div className="min-w-0 space-y-0.5">
                  <h1 className="text-xl font-bold text-[#0A1628] truncate">
                    {patient.full_name}
                  </h1>
                  <p className="text-sm font-bold text-[#006EFF] font-mono">
                    {patient.hp_id}
                  </p>
                  {patient.facility_name && (
                    <p className="text-xs text-[#64748B]">
                      Clinic: {patient.facility_name}
                    </p>
                  )}
                </div>

                <div className="bg-white border-2 border-[#E2E8F0] rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
                  <QRCodeSVG
                    value={qrPayload}
                    size={180}
                    level="M"
                    fgColor="#0A1628"
                    bgColor="#FFFFFF"
                  />
                  <p className="text-[11px] font-semibold text-[#64748B]">
                    Show this QR at the clinic desk to open your folder
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#F1F5F9] rounded-xl p-3">
                    <p className="text-[11px] text-[#64748B]">Blood Group</p>
                    <p className="text-base font-bold text-[#0A1628]">
                      {patient.blood_group || "—"}
                    </p>
                  </div>
                  <div className="bg-[#F1F5F9] rounded-xl p-3">
                    <p className="text-[11px] text-[#64748B]">Genotype</p>
                    <p className="text-base font-bold text-[#0A1628]">
                      {patient.genotype || "—"}
                    </p>
                  </div>
                </div>

                {patient.allergies && patient.allergies.length > 0 && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2.5">
                    <WarningOctagon
                      weight="fill"
                      className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-red-800">Allergies</p>
                      <p className="text-red-700 font-medium">
                        {patient.allergies.join(", ")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-2 text-white text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
                  <span className="text-white/80">
                    Read-only card · Records are updated by your clinic
                  </span>
                </div>
              </div>
            </div>

            {patient.next_of_kin_phone && (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Who to Call in an Emergency
                  </p>
                  <p className="text-sm font-bold text-[#0A1628]">
                    {patient.next_of_kin_name || "Emergency Contact"}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {patient.next_of_kin_phone}
                  </p>
                </div>
                <a
                  href={`tel:${patient.next_of_kin_phone}`}
                  className="w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]"
                >
                  <PhoneCall weight="duotone" className="w-5 h-5" />
                </a>
              </div>
            )}
          </div>
        )}

        {tab === "timeline" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0A1628]">My Records</h2>
              <span className="text-[11px] font-semibold text-[#64748B]">
                Updated by clinic
              </span>
            </div>

            {records.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-2">
                <FirstAidKit weight="duotone" className="w-10 h-10 text-[#94A3B8] mx-auto" />
                <p className="text-sm font-bold text-[#0A1628]">No records yet</p>
                <p className="text-xs text-[#64748B]">
                  Visits and verified sheets logged by your clinic will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
                        {rec.record_type.replace("_", " ")}
                      </span>
                      {rec.verified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          <CheckCircle weight="fill" className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0A1628]">{rec.title}</h3>
                    {rec.notes && (
                      <p className="text-xs text-[#475569] leading-relaxed">{rec.notes}</p>
                    )}
                    <div className="pt-1 flex items-center justify-between text-[11px] text-[#64748B]">
                      <span className="font-semibold">{rec.facility_name}</span>
                      <span>{new Date(rec.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "ai" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1628]">Health Helper</h2>
              <p className="text-xs text-[#64748B]">
                Ask about your allergies, blood group, or clinic-recorded visits.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "Summary of my health",
                "Drugs I should avoid",
                "Explain my last visit",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void askAi(prompt)}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0A1628] hover:border-[#006EFF] hover:text-[#006EFF] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3 min-h-[280px] max-h-[380px] overflow-y-auto">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[#006EFF] text-white"
                        : "bg-[#F1F5F9] text-[#0A1628]"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {aiThinking && (
                <div className="text-xs font-semibold text-[#64748B] animate-pulse">
                  Checking your records...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askAi(chatInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about your drugs, allergies, or visits..."
                className="flex-1 h-11 px-4 rounded-full bg-white border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
              <button
                type="submit"
                disabled={aiThinking}
                className="w-11 h-11 rounded-full bg-[#006EFF] text-white flex items-center justify-center shrink-0 disabled:opacity-50"
                aria-label="Send"
              >
                <PaperPlaneRight weight="fill" className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1628]">Who Checked My Card</h2>
              <p className="text-xs text-[#64748B]">
                See every clinic that looked up your HealthPad ID.
              </p>
            </div>

            {logs.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-2">
                <ShieldCheck weight="duotone" className="w-10 h-10 text-[#94A3B8] mx-auto" />
                <p className="text-sm font-bold text-[#0A1628]">No scans yet</p>
                <p className="text-xs text-[#64748B]">
                  Clinic lookups and updates will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0A1628] truncate">
                        {log.facility_name}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {new Date(log.scanned_at).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        log.access_level === "full"
                          ? "bg-[#EFF6FF] text-[#006EFF]"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {log.access_level === "full" ? "Full View" : "Emergency"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0]">
        <div className="max-w-[520px] mx-auto grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => setTab("passport")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "passport" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <QrCode weight={tab === "passport" ? "fill" : "duotone"} className="w-5 h-5" />
            My Card
          </button>
          <button
            type="button"
            onClick={() => setTab("timeline")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "timeline" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <ClipboardText weight={tab === "timeline" ? "fill" : "duotone"} className="w-5 h-5" />
            Records
          </button>
          <button
            type="button"
            onClick={() => setTab("ai")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "ai" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <Robot weight={tab === "ai" ? "fill" : "duotone"} className="w-5 h-5" />
            Ask AI
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "audit" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <ClockCounterClockwise weight={tab === "audit" ? "fill" : "duotone"} className="w-5 h-5" />
            Activity
          </button>
        </div>
      </nav>
    </div>
  );
}
