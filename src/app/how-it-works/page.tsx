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
    role: "Patient",
    title: "Create your HealthPad profile",
    desc: "Enter your blood group, genotype, severe allergies, chronic conditions, emergency contact, and a private 4-digit Consent PIN.",
    icon: UserCirclePlus,
  },
  {
    num: "02",
    role: "Patient",
    title: "Get your dynamic QR Health Passport",
    desc: "HealthPad generates a unique ID (e.g., HP-8492-NG) and a high-contrast QR card you can access anytime from your phone.",
    icon: QrCode,
  },
  {
    num: "03",
    role: "Emergency / Provider",
    title: "Instant Tier 1 emergency scan",
    desc: "Any verified hospital or responder scans your QR code in their browser to immediately view life-saving vitals—no PIN required.",
    icon: FirstAidKit,
  },
  {
    num: "04",
    role: "Patient + Provider",
    title: "PIN-protected Tier 2 clinical history",
    desc: "To view past diagnoses, lab results, and prescriptions, the provider enters your 4-digit Consent PIN with your approval.",
    icon: LockKeyOpen,
  },
  {
    num: "05",
    role: "Provider",
    title: "Log verified records in real time",
    desc: "Doctors and pharmacists add new diagnoses or prescriptions directly to your timeline, stamped with a verified facility badge.",
    icon: ClipboardText,
  },
  {
    num: "06",
    role: "Patient",
    title: "Real-time audit log transparency",
    desc: "Every scan is automatically recorded on your phone—showing which facility accessed your passport, what tier they viewed, and when.",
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
            From scattered paper folders to a 3-second verified scan.
          </h1>
          <p className="text-[15px] sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
            Designed so patients own their medical data and hospitals can verify
            it without installing specialized hardware.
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
              Try both sides of HealthPad today.
            </h3>
            <p className="text-sm text-slate-300">
              Set up a patient passport or open the browser-based provider QR
              scanner.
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
