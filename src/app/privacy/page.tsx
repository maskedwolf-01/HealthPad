"use client";

import Link from "next/link";
import {
  FirstAidKit,
  LockKey,
  ArrowRight,
  BellRinging,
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
            {isYoruba ? "Ààbò Àti Ìkọ̀kọ̀" : isPidgin ? "How We Protect Your Info" : "Privacy & Care Boundaries"}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            {isYoruba
              ? "Ìtàn ìlera rẹ jẹ́ ti rẹ—kì í ṣe ti ẹlòmíràn."
              : isPidgin
              ? "Your health record na your own—nobody go just open am."
              : "Your health details belong to you—shared only when needed."}
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {isYoruba
              ? "A pín àlàyé pàjáwìrì tí ó ń gba ẹ̀mí là kúrò nínú ìtàn ìlera rẹ tó kún, kí o lè wà ní ààbò ní gbogbo ìgbà."
              : isPidgin
              ? "We separate quick emergency info from your full health history so help fit come fast while your private record stay safe."
              : "HealthPad separates urgent life-saving details from your full history so emergency helpers get key facts fast while private records stay locked."}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-12">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
              <FirstAidKit weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
              Tier 1 · Emergency Access
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Only what helps in a rush
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              When someone scans a passport in an emergency, they see essential details like blood group, genotype, serious allergies, and who to call.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• Blood group &amp; genotype</li>
              <li>• Severe drug &amp; food allergies</li>
              <li>• Emergency contact details</li>
            </ul>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-7 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
              <LockKey weight="duotone" className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
              Tier 2 · Protected History
            </span>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Locked behind your 4-digit PIN
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Your full visit notes, lab sheets, and prescription history stay protected unless unlocked with your PIN.
            </p>
            <ul className="text-sm text-[#0A1628] font-medium space-y-1.5 pt-2">
              <li>• Past clinic visits &amp; care notes</li>
              <li>• Lab results &amp; prescriptions</li>
              <li>• Activity updates when records are checked</li>
            </ul>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[22px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <BellRinging weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#0A1628]">
                Clear record of activity
              </h3>
              <p className="text-sm text-[#475569]">
                You can check recent activity on your account and keep control over how your health information is shared.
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
