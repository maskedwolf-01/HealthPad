"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Hospital,
  ShieldCheck,
  UsersThree,
  QrCode,
  CheckCircle,
} from "@phosphor-icons/react";

type StaffRole = "facility_head" | "clerk" | "nurse" | "clinician" | "data_officer";

export default function OnboardingPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [facilityName, setFacilityName] = useState("");
  const [facilityCode, setFacilityCode] = useState("PHCC-NG-001");
  const [lgaState, setLgaState] = useState("");
  const [role, setRole] = useState<StaffRole>("clerk");
  const [sharedDevice, setSharedDevice] = useState(true);
  const [acceptedGuardrails, setAcceptedGuardrails] = useState(false);

  function handleContinueToAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedGuardrails) return;

    const draft = {
      facilityName: facilityName.trim() || "Primary Healthcare Centre",
      facilityCode: facilityCode.trim() || "PHCC-NG-001",
      lgaState: lgaState.trim(),
      role,
      sharedDevice,
    };

    try {
      sessionStorage.setItem("healthpad_facility_onboarding", JSON.stringify(draft));
    } catch {
      // Ignore storage errors in restricted browsers
    }

    router.push(`/signup?role=provider&facilityRole=${role}`);
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* LEFT PANEL: Facility Governance Brief */}
      <aside className="bg-[#0A1628] text-white lg:col-span-5 xl:col-span-4 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
        <div className="flex items-center justify-between">
          <Link href="/">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain"
            />
          </Link>
          <Link
            href="/login"
            className="text-xs font-bold text-[#6EADFF] hover:text-white transition-colors"
          >
            Staff login
          </Link>
        </div>

        <div className="space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#6EADFF]">
            <Hospital weight="duotone" className="w-4 h-4" />
            PHCC Facility Setup
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
            Onboard the clinic first—not shared passwords.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Each staff member signs in with their own account for audit trails,
            while patients receive lifelong HP-XXXX-NG IDs at intake.
          </p>

          <div className="space-y-2.5 pt-2 text-xs text-slate-200">
            <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl p-3">
              <UsersThree weight="duotone" className="w-4 h-4 text-[#6EADFF] shrink-0" />
              <span>Named accounts + kiosk PIN lock for shared tablets</span>
            </div>
            <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl p-3">
              <QrCode weight="duotone" className="w-4 h-4 text-[#6EADFF] shrink-0" />
              <span>Duplicate-folder check before minting HP-XXXX-NG IDs</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF] shrink-0" />
          <span>NDPA-aligned · Non-diagnostic records &amp; DHIS2 tallies</span>
        </div>
      </aside>

      {/* RIGHT PANEL: 3-Step Facility Intake */}
      <main className="lg:col-span-7 xl:col-span-8 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-xl space-y-6">
          {/* Stepper */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
            {[
              { id: 1, label: "1. Facility" },
              { id: 2, label: "2. Role & Desk" },
              { id: 3, label: "3. Guardrails" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id as 1 | 2 | 3)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
                  step === item.id
                    ? "bg-[#006EFF] text-white"
                    : "bg-[#F1F5F9] text-[#475569] hover:text-[#0A1628]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleContinueToAuth} className="space-y-5">
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    Facility details
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Identify the PHCC workspace your staff account will belong to.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0A1628]">
                    Facility Name
                  </label>
                  <input
                    type="text"
                    required
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="e.g. Turaki A Primary Healthcare Centre"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#0A1628]">
                      Facility / DHIS2 Code
                    </label>
                    <input
                      type="text"
                      required
                      value={facilityCode}
                      onChange={(e) => setFacilityCode(e.target.value)}
                      placeholder="PHCC-NG-001"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#0A1628]">
                      LGA / State
                    </label>
                    <input
                      type="text"
                      value={lgaState}
                      onChange={(e) => setLgaState(e.target.value)}
                      placeholder="e.g. Epe, Lagos"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
                  >
                    Next
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    Your staff role &amp; device mode
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Determines default desk permissions and audit attribution.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      ["clerk", "Records Clerk", "Intake, QR & dedup"],
                      ["nurse", "CHEW / Nurse", "ANC, immunisation & vitals"],
                      ["clinician", "Clinician", "OPD & timeline review"],
                      ["data_officer", "M&E / DHIS2 Officer", "Tallies & reconciliation"],
                      ["facility_head", "Officer-in-Charge", "Facility governance"],
                    ] as const
                  ).map(([value, title, sub]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRole(value)}
                      className={`text-left p-3.5 rounded-2xl border transition-colors ${
                        role === value
                          ? "border-[#006EFF] bg-[#EFF6FF]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <p className="text-sm font-bold text-[#0A1628]">{title}</p>
                      <p className="text-xs text-[#475569] mt-0.5">{sub}</p>
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#0A1628]">
                  <input
                    type="checkbox"
                    checked={sharedDevice}
                    onChange={(e) => setSharedDevice(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>
                    Shared clinic tablet/PC (enable quick PIN lock between shifts instead of sharing passwords)
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-sm font-bold text-[#475569] hover:text-[#0A1628]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
                  >
                    Next
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    NDPA &amp; non-diagnostic confirmation
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Required before creating your named staff credentials.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs text-[#475569]">
                  <div className="flex items-center gap-2 text-[#0A1628] font-bold">
                    <CheckCircle weight="fill" className="w-4 h-4 text-[#006EFF]" />
                    <span>Summary</span>
                  </div>
                  <p>
                    Facility: <strong className="text-[#0A1628]">{facilityName || "PHCC"}</strong> ({facilityCode})
                  </p>
                  <p>
                    Role: <strong className="text-[#0A1628]">{role}</strong> · B2B/B2G licensing (₦0 direct patient billing)
                  </p>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#CBD5E1] text-xs text-[#0A1628]">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedGuardrails}
                    onChange={(e) => setAcceptedGuardrails(e.target.checked)}
                    className="mt-0.5 rounded border-[#CBD5E1]"
                  />
                  <span>
                    I confirm HealthPad is used for records, human-verified AI digitization, and reporting—not autonomous diagnosis or prescribing—and I will record patient consent per NDPA.
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-sm font-bold text-[#475569] hover:text-[#0A1628]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
                  >
                    Continue to staff account
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Already have a staff account?{" "}
            <Link href="/login" className="font-bold text-[#006EFF] hover:underline">
              Sign in
            </Link>
            {" · "}
            Patient looking for an existing ID? Ask your PHCC desk for your{" "}
            <code className="text-[#0A1628]">HP-XXXX-NG</code> card.
          </p>
        </div>
      </main>
    </div>
  );
}
