"use client";

import Link from "next/link";
import {
  UserCirclePlus,
  QrCode,
  FirstAidKit,
  LockKeyOpen,
  ClipboardText,
  BellRinging,
  ArrowRight,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const steps = [
  {
    num: "01",
    role: "Records Clerk",
    title: "Register with duplicate checks",
    desc: "Issue a lifelong HP-XXXX-NG ID after checking names, phone numbers, ages, and prior visits to prevent duplicate folders.",
    icon: UserCirclePlus,
  },
  {
    num: "02",
    role: "Patient + Desk",
    title: "Generate QR patient card",
    desc: "Link the HP-XXXX-NG identifier to a scannable QR card and emergency/consent flags accessible on standard phones.",
    icon: QrCode,
  },
  {
    num: "03",
    role: "PHCC / Responder",
    title: "Fast Tier 1 check-in scan",
    desc: "Scan the QR code in any browser to pull up the patient record in seconds—targeting under 10 seconds instead of shelf searches.",
    icon: FirstAidKit,
  },
  {
    num: "04",
    role: "Patient + Staff",
    title: "Consent-gated Tier 2 timeline",
    desc: "Unlock full ANC, family planning, immunisation, and outpatient history with explicit patient consent and 4-digit PIN/role checks.",
    icon: LockKeyOpen,
  },
  {
    num: "05",
    role: "AI + Staff Sign-Off",
    title: "Digitize paper with human verification",
    desc: "Photograph legacy cards or registers, compare AI-extracted fields side-by-side with the original image, and sign off before saving.",
    icon: ClipboardText,
  },
  {
    num: "06",
    role: "Facility / DHIS2",
    title: "Offline sync & monthly reconciliation",
    desc: "Queue updates offline with automatic sync, audit every scan, and reconcile daily service tallies for DHIS2-ready exports.",
    icon: BellRinging,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      {/* Header */}
      <section className="bg-[#F8FAFC] border-b border-[#E2E8F0] py-16 sm:py-22">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-4">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            How HealthPad Works
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0A1628] leading-[1.08] max-w-3xl">
            From loose PHCC registers to verified timelines and DHIS2 tallies.
          </h1>
          <p className="text-[15px] sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
            An administrative records, human-verified AI digitization, and
            reporting workflow—with zero autonomous diagnosis or prescribing.
          </p>
        </div>
      </section>

      {/* 6-Step Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white border border-[#E2E8F0] rounded-[22px] p-6 sm:p-7 space-y-4 flex flex-col justify-between hover:border-[#006EFF]/40 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF] shrink-0">
                      <Icon weight="duotone" className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                      {step.num} · {step.role}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0A1628]">
                    {step.title}
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Strip */}
        <div className="mt-14 bg-[#0A1628] rounded-[24px] p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-white">
          <div className="space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-bold">
              Walk through both sides of the PHCC workflow.
            </h3>
            <p className="text-sm text-slate-300">
              Register an HP-XXXX-NG patient passport or open the browser-based
              clinic QR scanner.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <Link
              href="/onboarding"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors"
            >
              Patient setup
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
            <Link
              href="/provider/scan"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-full bg-white/10 border border-white/20 text-white text-sm font-bold hover:bg-white/20 transition-colors"
            >
              Provider scanner
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
