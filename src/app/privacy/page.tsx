"use client";

import Link from "next/link";
import {
  FirstAidKit,
  LockKey,
  ArrowRight,
  BellRinging,
  ShieldCheck,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/context/LanguageContext";

export default function PrivacyPage() {
  const { language } = useLanguage();
  const isPidgin = language === "pcm";
  const isYoruba = language === "yo";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      <section className="bg-[#0A1628] text-white py-16 sm:py-22">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 space-y-4">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
            {isYoruba
              ? "Ìlànà NDPA & Ààbò"
              : isPidgin
              ? "NDPA & Privacy Rules"
              : "NDPA Privacy & Non-Diagnostic Scope"}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            {isYoruba
              ? "Ìṣàkóso ààbò fún PHCC—kì í ṣe ìwádìí àrùn aládàáṣe."
              : isPidgin
              ? "Privacy-by-design for PHCC—no auto diagnosis or prescribing."
              : "Privacy-by-design for PHCC records—strictly non-diagnostic."}
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {isYoruba
              ? "HealthPad ń ṣiṣẹ́ gẹ́gẹ́ bí olùrànlọ́wọ́ àkọsílẹ̀ àti ìròyìn pẹ̀lú àṣẹ NDPA, ìfọwọ́sí aláìsàn, àti ìdánilójú ènìyàn."
              : isPidgin
              ? "HealthPad work as record, scan, and reporting helper with NDPA consent, role access, and human sign-off."
              : "HealthPad operates strictly as an administrative records, digitization, and reporting assistant—never autonomous medical diagnosis or prescribing—under NDPA-aligned controls."}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-10">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
              <FirstAidKit weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
              Tier 1 · Check-In &amp; Safety Flags
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Minimal identity &amp; consent markers
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              At reception or triage, authorized staff verify the HP-XXXX-NG ID, recorded allergy flags, next-of-kin contact, and active consent status.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• HP-XXXX-NG ID &amp; blood/genotype flags</li>
              <li>• Recorded drug &amp; food allergy warnings</li>
              <li>• Emergency contact &amp; sharing consent state</li>
            </ul>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
              <LockKey weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
              Tier 2 · Role-Scoped Clinical Timeline
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Protected by PIN, RLS &amp; sign-off
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Full ANC, family planning, immunisation, and outpatient records require authorization and side-by-side staff verification before committing AI-parsed fields.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• Role-based access (clerks, nurses, clinicians, heads)</li>
              <li>• Human-in-the-loop review for digitized paper</li>
              <li>• Postgres Row Level Security &amp; encrypted transit</li>
            </ul>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3.5">
            <ShieldCheck weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#0A1628]">
                Governance &amp; Commercial Boundary
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Final clinical decisions stay with trained healthcare staff. HealthPad is licensed to clinics, health boards, and NGOs (B2B/B2G)—patients are never billed directly to access care or keep records.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <BellRinging weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#0A1628]">
                Auditable scan &amp; sync logs
              </h3>
              <p className="text-sm text-[#475569]">
                Every QR lookup, digitization sign-off, and offline-to-cloud sync event is recorded for accountability.
              </p>
            </div>
          </div>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors shrink-0"
          >
            Create passport
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
