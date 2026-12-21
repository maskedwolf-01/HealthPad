"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClockCountdown,
  GlobeHemisphereWest,
  Heartbeat,
  Buildings,
  WarningOctagon,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/context/LanguageContext";

export default function AboutPage() {
  const { language } = useLanguage();
  const isPidgin = language === "pcm";
  const isYoruba = language === "yo";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      <section className="bg-[#0A1628] text-white py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 space-y-5">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
            {isYoruba ? "Ìtàn HealthPad" : isPidgin ? "About HealthPad" : "About HealthPad"}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            {isYoruba
              ? "Àkọsílẹ̀ ìlera ìpìlẹ̀ tí ó wà ní ìṣọ̀kan àti ìròyìn tí ó múra fún DHIS2."
              : isPidgin
              ? "One patient record for PHCC and clean monthly DHIS2 report."
              : "Unified PHCC records and automated monthly reporting—built for real clinics."}
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {isYoruba
              ? "A ṣe HealthPad fún àwọn ilé-ìwòsàn ìpìlẹ̀ (PHCC) ní Nàìjíríà láti dènà fáìlì tí ó sọnù, ìlọ́po-méjì, àti kíkà ìròyìn oṣooṣù pẹ̀lú ọwọ́."
              : isPidgin
              ? "We build HealthPad for Nigerian PHCCs to cut missing folders, duplicate cards, and manual end-of-month tally wahala."
              : "HealthPad bridges paper-based Primary Healthcare Centres in Nigeria with lifelong HP-XXXX-NG IDs, human-verified AI digitization, offline sync, and DHIS2-ready summaries."}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-14">
        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
              <WarningOctagon weight="fill" className="w-4 h-4" />
              {isYoruba ? "Ìṣòro Ní PHCC" : isPidgin ? "PHCC Reality" : "Why Fragmented Paper Fails"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
              {isYoruba
                ? "Àwọn fáìlì tí ó túká ń fa ìdádúró àti àṣìṣe ìròyìn."
                : isPidgin
                ? "Loose registers and missing folders slow clinic flow."
                : "Lost folders, split registers, and manual tallies cost hours."}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isYoruba
                ? "Ní àwọn ilé-ìwòsàn ìpìlẹ̀ bíi Turaki A PHCC, ANC, immunisation, family planning, àti outpatient máa ń wà nínú ìwé ọ̀tọ̀ọ̀tọ̀, èyí tí ń fa ìṣòro nígbà tí a bá ń ṣe ìròyìn DHIS2."
                : isPidgin
                ? "For PHCCs like Turaki A PHCC, ANC, immunisation, family planning, and outpatient entries sit inside separate books, so month-end DHIS2 tallying takes long and brings mistakes."
                : "In frontline clinics like Turaki A PHCC, misplaced folders, duplicate card numbers, and separate ANC, immunisation, family planning, and outpatient registers slow check-in and introduce transcription errors during monthly DHIS2 reconciliation."}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isYoruba
                ? "HealthPad kì í ṣe ìwádìí àrùn tàbí fífúnni ní oògùn fúnra rẹ̀—àṣẹ NDPA, ìfọwọ́sí aláìsàn, àti ìdánilójú ènìyàn ló ń ṣàkóso gbogbo àkọsílẹ̀."
                : isPidgin
                ? "HealthPad no dey diagnose or prescribe drug by itself—NDPA consent, role access, and human sign-off keep every record safe."
                : "HealthPad operates strictly as an administrative records, digitization, and reporting assistant—never autonomous diagnosis or prescribing—backed by NDPA-aligned access controls, explicit consent, and B2B/B2G licensing with zero direct billing to patients."}
            </p>
          </div>

          <div className="md:col-span-6">
            <div className="rounded-[22px] overflow-hidden border border-[#E2E8F0] aspect-[16/10] bg-slate-100 shadow-lg">
              <img
                src="/images/emergency-room.jpg"
                alt="Primary healthcare team reviewing patient records"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6 pt-2">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <ClockCountdown weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">Sub-10s lookup &amp; dedup</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Lifelong HP-XXXX-NG IDs, QR cards, and duplicate-folder checks replace shelf hunting and prevent split identities.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <GlobeHemisphereWest weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">Human-verified AI &amp; offline</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Side-by-side photo verification turns legacy sheets into structured timelines with offline queueing and auto-sync.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <Buildings weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">DHIS2-ready &amp; B2B/B2G</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Automated daily tallies and anomaly checks for PHCCs and health boards—zero direct charges to patients.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#006EFF] py-14 sm:py-18">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-white/90 text-xs font-bold uppercase tracking-wider">
              <Heartbeat weight="fill" className="w-4 h-4" />
              ATF AI Challenge 2026
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Test the HealthPad onboarding and clinic flow.
            </h2>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#0A1628] text-sm font-bold hover:bg-[#EFF6FF] transition-colors shrink-0"
          >
            Get started
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
