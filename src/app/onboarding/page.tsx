"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, UserCircle, Hospital, ShieldCheck } from "@phosphor-icons/react";

const slides = [
  {
    svg: "/images/records-illustration.svg",
    title: "One lifelong HP-XXXX-NG ID per patient.",
    desc: "Stop duplicate folders and misplaced cards. Link every patient to a scannable QR card and check for matching records before creating a new profile.",
  },
  {
    svg: "/images/connected-care.svg",
    title: "Multi-service records, AI-assisted digitization.",
    desc: "Unify antenatal care, family planning, immunisation, and outpatient visits in one timeline—with side-by-side staff verification for paper scans.",
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#006EFF] lg:bg-white text-white lg:text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* DESKTOP LEFT PANEL (Hidden on Mobile) */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#006EFF] text-white flex-col justify-between p-12 xl:p-16">
        <Link href="/">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <div className="max-w-lg space-y-8 my-auto">
          <div className="w-full bg-white/95 rounded-[32px] p-8 h-80 flex items-center justify-center shadow-2xl overflow-hidden">
            <object
              key={step < 2 ? slides[step].svg : "/images/emergency-triage.svg"}
              type="image/svg+xml"
              data={step < 2 ? slides[step].svg : "/images/emergency-triage.svg"}
              className="h-full w-auto max-w-full pointer-events-none"
              aria-label="HealthPad illustration"
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
              {step < 2 ? slides[step].title : "Unified records. DHIS2 ready."}
            </h2>
            <p className="text-base text-white/90 leading-relaxed">
              {step < 2
                ? slides[step].desc
                : "Offline-resilient clinic operations, NDPA-aligned access control, and automated monthly tallies—with zero direct billing to patients."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#C8E0FF]" />
          <span>Built for Nigerian Primary Healthcare Centres (PHCCs).</span>
        </div>
      </div>

      {/* RIGHT PANEL (Desktop) / FULL SCREEN (Mobile) */}
      <div className="h-full lg:col-span-6 flex flex-col items-center justify-center px-5 py-5 lg:px-12">
        <div className="w-full max-w-[420px] h-full max-h-[760px] lg:max-h-[640px] flex flex-col justify-between gap-4">
          {/* Top Bar */}
          <div className="flex items-center justify-between shrink-0">
            <Link href="/" className="lg:hidden">
              <img
                src="/images/logo-white.png"
                alt="HealthPad"
                className="h-5 sm:h-6 w-auto object-contain"
              />
            </Link>
            <span className="hidden lg:inline-block text-xs font-bold uppercase tracking-wider text-[#006EFF]">
              Get Started
            </span>

            {step < 2 ? (
              <button
                onClick={() => setStep(2)}
                className="text-xs font-bold text-white/90 lg:text-[#64748B] hover:text-white lg:hover:text-[#0A1628] transition-colors px-3.5 py-1.5 rounded-full bg-white/15 lg:bg-[#F1F5F9]"
              >
                Skip
              </button>
            ) : (
              <Link
                href="/login"
                className="text-xs font-bold text-white/90 lg:text-[#006EFF] hover:underline px-3.5 py-1.5 rounded-full bg-white/15 lg:bg-[#EFF6FF]"
              >
                Log in
              </Link>
            )}
          </div>

          {/* Middle Content */}
          {step < 2 ? (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-5">
              {/* Mobile-only SVG (Desktop shows it on the left) */}
              <div className="lg:hidden flex-1 max-h-[300px] min-h-[180px] w-full bg-white/95 rounded-[26px] p-5 flex items-center justify-center shadow-xl overflow-hidden">
                <object
                  key={slides[step].svg}
                  type="image/svg+xml"
                  data={slides[step].svg}
                  className="h-full w-auto max-w-full pointer-events-none"
                  aria-label={slides[step].title}
                />
              </div>

              <div className="space-y-2.5 shrink-0">
                <span className="hidden lg:inline-block text-xs font-bold text-[#64748B]">
                  Step {step + 1} of 3
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.15]">
                  {slides[step].title}
                </h1>
                <p className="text-sm lg:text-base text-white/90 lg:text-[#475569] leading-relaxed">
                  {slides[step].desc}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
              <div className="space-y-1.5 shrink-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                  Choose your workspace.
                </h1>
                <p className="text-xs sm:text-sm text-white/90 lg:text-[#475569] leading-relaxed">
                  Select your role to continue into HealthPad.
                </p>
              </div>

              {/* Mobile-only SVG */}
              <div className="lg:hidden flex-1 max-h-[180px] min-h-[120px] w-full bg-white/95 rounded-[22px] p-3 flex items-center justify-center shadow-lg overflow-hidden">
                <object
                  type="image/svg+xml"
                  data="/images/emergency-triage.svg"
                  className="h-full w-auto max-w-full pointer-events-none"
                  aria-label="Unified health records"
                />
              </div>

              <div className="space-y-3 shrink-0">
                <Link
                  href="/signup?role=patient"
                  className="flex items-center justify-between gap-3 bg-white lg:bg-[#F8FAFC] lg:border lg:border-[#E2E8F0] text-[#0A1628] rounded-[20px] p-4 sm:p-5 shadow-lg lg:shadow-none hover:border-[#006EFF] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#DEECFF] flex items-center justify-center text-[#006EFF] shrink-0">
                      <UserCircle weight="duotone" className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-[#0A1628]">
                        I&apos;m a Patient
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#606060] leading-snug">
                        Access your HP-XXXX-NG passport, QR card, and consent log
                      </p>
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#006EFF] flex items-center justify-center text-white shrink-0">
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </div>
                </Link>

                <Link
                  href="/signup?role=provider"
                  className="flex items-center justify-between gap-3 bg-white lg:bg-[#F8FAFC] lg:border lg:border-[#E2E8F0] text-[#0A1628] rounded-[20px] p-4 sm:p-5 shadow-lg lg:shadow-none hover:border-[#006EFF] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#DEECFF] flex items-center justify-center text-[#006EFF] shrink-0">
                      <Hospital weight="duotone" className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-[#0A1628]">
                        I&apos;m a PHCC Staff Member
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#606060] leading-snug">
                        Scan QR cards, digitize paper registers, and export DHIS2 tallies
                      </p>
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#006EFF] flex items-center justify-center text-white shrink-0">
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </div>
                </Link>
              </div>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="shrink-0 pt-2">
            {step < 2 ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {[0, 1, 2].map((i) => (
                    <button
                      key={i}
                      onClick={() => setStep(i)}
                      aria-label={`Slide ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        step === i
                          ? "w-7 bg-white lg:bg-[#006EFF]"
                          : "w-2 bg-[#92C1FF] lg:bg-[#CBD5E1]"
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white lg:bg-[#006EFF] text-[#006EFF] lg:text-white text-sm font-bold shadow-md hover:opacity-95 transition-opacity"
                >
                  Next
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-white/85 lg:text-[#475569]">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-white lg:text-[#006EFF] underline"
                >
                  Log in
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
