"use client";

import Link from "next/link";
import {
  ShieldCheck,
  LockKey,
  FirstAidKit,
  ListChecks,
  ArrowRight,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      {/* Header */}
      <section className="bg-[#0A1628] text-white py-16 sm:py-22">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-4">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
            Privacy &amp; Security Architecture
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            Your medical data belongs to you—not a filing cabinet.
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            HealthPad enforces a strict two-tier consent boundary so emergency
            responders can save your life without exposing your private medical
            history.
          </p>
        </div>
      </section>

      {/* Two-Tier Breakdown */}
      <section className="max-w-5xl mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-12">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
              <FirstAidKit weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
              Tier 1 · Emergency Access
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Life-saving vitals only
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Visible immediately upon QR scan so paramedics and ER doctors can
              act within seconds—even if you are unconscious.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• Blood group &amp; genotype</li>
              <li>• Severe drug or food allergies</li>
              <li>• Critical chronic conditions</li>
              <li>• Emergency next-of-kin contact</li>
            </ul>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0A1628] flex items-center justify-center text-white">
              <LockKey weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0A1628]">
              Tier 2 · Consent Required
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Complete clinical history
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Locked behind your 4-digit Consent PIN. No clinic, pharmacy, or
              insurer can view your full history without your explicit approval.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• Full chronological visit history</li>
              <li>• Past diagnoses &amp; clinical notes</li>
              <li>• Prescriptions &amp; dispense logs</li>
              <li>• Lab results &amp; digitized paper scans</li>
            </ul>
          </div>
        </div>

        {/* Audit & Isolation */}
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="border border-[#E2E8F0] rounded-[20px] p-6 space-y-2.5">
            <ListChecks weight="duotone" className="w-6 h-6 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">
              Immutable Access Audit Log
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Every time a facility scans your passport—whether Emergency or
              Full—HealthPad logs the facility name, access tier, and exact
              timestamp directly in your dashboard.
            </p>
          </div>

          <div className="border border-[#E2E8F0] rounded-[20px] p-6 space-y-2.5">
            <ShieldCheck weight="duotone" className="w-6 h-6 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">
              Database-Level Isolation
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Backed by PostgreSQL Row-Level Security (RLS), ensuring only you
              can modify your personal vitals and only verified providers can
              append stamped clinical records.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors"
          >
            Create your secure passport
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
