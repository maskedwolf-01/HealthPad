"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  WarningOctagon,
  FileText,
  CalendarBlank,
  Phone,
  SignOut,
  CheckCircle,
  Hospital,
  Key,
} from "@phosphor-icons/react";

type PatientCard = {
  id: string;
  hp_id: string;
  full_name: string;
  phone_normalized: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string[];
  next_of_kin_name: string | null;
  next_of_kin_phone: string | null;
  facility_code: string | null;
};

type EncounterItem = {
  id: string;
  service_type: string;
  notes: string | null;
  recorded_at: string;
  facility_name?: string | null;
};

type LinkedRecordItem = {
  id: string;
  register_type: string;
  source_file_name: string | null;
  status: string;
  created_at: string;
  facility_name?: string | null;
  summary_lines: string[];
};

type DashboardPayload = {
  patient: PatientCard;
  encounters: EncounterItem[];
  linkedRecords: LinkedRecordItem[];
};

export default function PatientDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardPayload | null>(null);

  // Patient ID + password sign-in state (when no valid patient cookie/session exists)
  const [hpId, setHpId] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/me", { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/patient/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hpId: hpId.trim().toUpperCase(),
          password,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(payload.error || "Could not sign in with that ID and password.");
        return;
      }
      setPassword("");
      await loadDashboard();
    } catch {
      setAuthError("Network issue while signing in. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/patient/logout", { method: "POST" }).catch(() => null);
    setData(null);
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
          <span className="w-4 h-4 rounded-full border-2 border-[#006EFF] border-t-transparent animate-spin" />
          Checking your HealthPad session...
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] flex flex-col">
        <header className="h-14 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-5 w-auto object-contain"
            />
          </Link>
          <Link
            href="/login"
            className="text-xs font-semibold text-[#006EFF] hover:underline"
          >
            Clinic staff login
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={handleLogin}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
                <Key weight="duotone" className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-[#0A1628]">
                  Patient Card Sign In
                </h1>
                <p className="text-xs text-[#64748B]">
                  Use the HealthPad ID and password from your clinic.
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
                value={hpId}
                onChange={(e) => setHpId(e.target.value)}
                placeholder="HP-8492-NG"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-xs font-mono uppercase focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#006EFF] text-white text-xs font-bold hover:bg-[#0058CC] disabled:opacity-50"
            >
              {submitting ? "Signing in..." : "Open my HealthPad"}
            </button>
          </form>
        </main>
      </div>
    );
  }

  const { patient, encounters, linkedRecords } = data;
  const allergyText =
    patient.allergies?.length > 0 ? patient.allergies.join(", ") : "None recorded";
  const qrUrl = `https://healthpad-omega.vercel.app/provider/patient/${patient.hp_id}`;

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628]">
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <img
            src="/images/logo-blue.png"
            alt="HealthPad"
            className="h-5 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-mono text-[#006EFF] font-semibold">
            {patient.hp_id}
          </span>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#475569] hover:text-[#0A1628]"
          >
            <SignOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="grid lg:grid-cols-12 gap-5 items-stretch">
          <section className="lg:col-span-7 rounded-2xl bg-[#0A1628] text-white p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-[#6EADFF] font-semibold">
                  HealthPad ID Card
                </p>
                <h1 className="text-2xl font-bold truncate">{patient.full_name}</h1>
                <p className="text-sm font-mono text-slate-200">{patient.hp_id}</p>
                {patient.phone_normalized && (
                  <p className="text-xs text-slate-400 inline-flex items-center gap-1.5 pt-0.5">
                    <Phone className="w-3.5 h-3.5" />
                    {patient.phone_normalized}
                  </p>
                )}
              </div>

              <div className="p-2.5 bg-white rounded-xl shrink-0">
                <QRCodeSVG
                  value={qrUrl}
                  size={84}
                  level="M"
                  fgColor="#0A1628"
                  bgColor="#FFFFFF"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-[10px] text-slate-300">Blood / Genotype</p>
                <p className="text-sm font-bold mt-0.5">
                  {patient.blood_group || "—"} · {patient.genotype || "—"}
                </p>
              </div>
              <div className="rounded-xl bg-red-500/20 border border-red-400/30 p-3">
                <p className="text-[10px] text-red-200 font-semibold">Allergy</p>
                <p className="text-sm font-bold text-white mt-0.5 truncate">
                  {allergyText}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-[10px] text-slate-300">Records</p>
                <p className="text-sm font-bold mt-0.5">
                  {encounters.length + linkedRecords.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-300">
              <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
              <span>Show this QR code at check-in for faster lookup.</span>
            </div>
          </section>

          <section className="lg:col-span-5 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-red-700">
              <WarningOctagon weight="fill" className="w-5 h-5" />
              <h2 className="text-sm font-bold">Emergency &amp; Allergy Info</h2>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2 text-xs">
              <div>
                <span className="text-[#64748B]">Allergies: </span>
                <span className="font-semibold text-[#0A1628]">{allergyText}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Emergency contact: </span>
                <span className="font-semibold text-[#0A1628]">
                  {patient.next_of_kin_name || "Not set"}{" "}
                  {patient.next_of_kin_phone ? `· ${patient.next_of_kin_phone}` : ""}
                </span>
              </div>
              {patient.facility_code && (
                <div>
                  <span className="text-[#64748B]">Clinic code: </span>
                  <span className="font-mono font-semibold text-[#0A1628]">
                    {patient.facility_code}
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="grid lg:grid-cols-12 gap-5">
          <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <CalendarBlank className="w-4 h-4 text-[#006EFF]" />
              <h2 className="text-sm font-bold text-[#0A1628]">Clinic Visits</h2>
            </div>
            {encounters.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No visits logged yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {encounters.map((enc) => (
                  <div
                    key={enc.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A1628]">
                        {enc.service_type}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(enc.recorded_at).toLocaleDateString()}
                      </span>
                    </div>
                    {enc.facility_name && (
                      <p className="text-[11px] text-[#006EFF] inline-flex items-center gap-1">
                        <Hospital className="w-3 h-3" />
                        {enc.facility_name}
                      </p>
                    )}
                    {enc.notes && <p className="text-xs text-[#475569]">{enc.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#006EFF]" />
              <h2 className="text-sm font-bold text-[#0A1628]">
                Uploaded Clinic Records
              </h2>
            </div>
            {linkedRecords.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No clinic-uploaded files linked to this ID yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {linkedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A1628] truncate">
                        {rec.source_file_name || `${rec.register_type} Sheet`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                        <CheckCircle className="w-3 h-3" />
                        {rec.status === "verified" ? "Checked" : "Saved"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      {rec.facility_name || "Clinic"} ·{" "}
                      {new Date(rec.created_at).toLocaleDateString()}
                    </p>
                    {rec.summary_lines.slice(0, 2).map((line, i) => (
                      <p key={i} className="text-xs text-[#475569]">
                        • {line}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
