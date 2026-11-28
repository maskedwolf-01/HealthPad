"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, UserCircle, Hospital } from "@phosphor-icons/react";

const slides = [
  {
    svg: "/images/records-illustration.svg",
    title: "Your health records, all in one place.",
    desc: "Keep your medical history, prescriptions, and test results organized in one secure passport. No more searching through paper folders.",
  },
  {
    svg: "/images/connected-care.svg",
    title: "Your health history goes where you go.",
    desc: "Moving between hospitals shouldn't mean starting over. Share verified medical records with participating providers in seconds.",
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#006EFF] text-white flex flex-col items-center justify-center px-5 py-5">
      <div className="w-full max-w-[400px] h-full max-h-[760px] flex flex-col justify-between gap-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between shrink-0">
          <Link href="/">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-5 sm:h-6 w-auto object-contain"
            />
          </Link>
          {step < 2 ? (
            <button
              onClick={() => setStep(2)}
              className="text-xs font-bold text-white/90 hover:text-white transition-colors px-3.5 py-1.5 rounded-full bg-white/15"
            >
              Skip
            </button>
          ) : (
            <Link
              href="/login"
              className="text-xs font-bold text-white/90 hover:text-white transition-colors px-3.5 py-1.5 rounded-full bg-white/15"
            >
              Log in
            </Link>
          )}
        </div>

        {/* Middle Content — Flex-1 + min-h-0 prevents overflow */}
        {step < 2 ? (
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-5">
            <div className="flex-1 max-h-[300px] min-h-[180px] w-full bg-white/95 rounded-[26px] p-5 flex items-center justify-center shadow-xl overflow-hidden">
              <object
                key={slides[step].svg}
                type="image/svg+xml"
                data={slides[step].svg}
                className="h-full w-auto max-w-full pointer-events-none"
                aria-label={slides[step].title}
              />
            </div>

            <div className="space-y-2.5 shrink-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.15]">
                {slides[step].title}
              </h1>
              <p className="text-sm text-white/90 leading-relaxed">
                {slides[step].desc}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
            <div className="space-y-1.5 shrink-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                Your health. Unified.
              </h1>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                Choose how you want to use HealthPad to get started.
              </p>
            </div>

            <div className="flex-1 max-h-[180px] min-h-[120px] w-full bg-white/95 rounded-[22px] p-3 flex items-center justify-center shadow-lg overflow-hidden">
              <object
                type="image/svg+xml"
                data="/images/emergency-triage.svg"
                className="h-full w-auto max-w-full pointer-events-none"
                aria-label="Unified health passport"
              />
            </div>

            <div className="space-y-2.5 shrink-0">
              <Link
                href="/signup?role=patient"
                className="flex items-center justify-between gap-3 bg-white text-[#0A1628] rounded-[20px] p-4 shadow-lg hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#DEECFF] flex items-center justify-center text-[#006EFF] shrink-0">
                    <UserCircle weight="duotone" className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#0A1628]">
                      I&apos;m a Patient
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#606060] leading-snug">
                      Create your digital health passport and manage records
                    </p>
                  </div>
                </div>
                <div className="w-9 h-9 rounded-full bg-[#006EFF] flex items-center justify-center text-white shrink-0">
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </div>
              </Link>

              <Link
                href="/signup?role=provider"
                className="flex items-center justify-between gap-3 bg-white text-[#0A1628] rounded-[20px] p-4 shadow-lg hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#DEECFF] flex items-center justify-center text-[#006EFF] shrink-0">
                    <Hospital weight="duotone" className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#0A1628]">
                      I&apos;m a Healthcare Provider
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#606060] leading-snug">
                      Verify patients and access authorized medical records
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
                      step === i ? "w-7 bg-white" : "w-2 bg-[#92C1FF]"
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={() => setStep(step + 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#006EFF] text-sm font-bold shadow-md hover:bg-[#EFF6FF] transition-colors"
              >
                Next
                <ArrowRight weight="bold" className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p className="text-center text-xs text-white/85">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-white underline">
                Log in
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
