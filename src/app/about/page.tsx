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
            {isYoruba ? "Ìtàn HealthPad" : isPidgin ? "Why HealthPad Dey" : "Our Story"}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            {isYoruba
              ? "Ìtàn ìlera rẹ kò gbọ́dọ̀ parẹ́ nígbà tí o bá kúrò ní ilé-ìwòsàn."
              : isPidgin
              ? "Your health gist no suppose scatter once you comot hospital."
              : "Your care story shouldn't get lost when you step out of a clinic."}
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {isYoruba
              ? "A dá HealthPad sílẹ̀ kí àwọn ìdílé àti àwọn olùtọ́jú ìlera lè rí àlàyé ìlera pàtàkì ní ọ̀nà tí ó rọrùn, tí ó tọ́, tí ó sì wà ní ààbò."
              : isPidgin
              ? "We build HealthPad so families and care workers fit see important health gist fast, clear, and safe without plenty wahala."
              : "We built HealthPad out of a simple belief: when someone needs care, clear and trusted health details should be right there to protect them."}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-14">
        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
              <WarningOctagon weight="fill" className="w-4 h-4" />
              {isYoruba ? "Àkókò Pàjáwìrì" : isPidgin ? "When Emergency Happen" : "When Every Second Counts"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
              {isYoruba
                ? "Àwọn ìṣẹ̀lẹ̀ pàjáwìrì nílò ìdáhùn tí ó yára àti tí ó péye."
                : isPidgin
                ? "Emergency time no need guesswork."
                : "Good care starts with knowing what matters most."}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isYoruba
                ? "Nígbà tí ìjàǹbá tàbí àìsàn pàjáwìrì bá ṣẹlẹ̀, bí àwọn oníṣègùn bá mọ ẹ̀yà ẹ̀jẹ̀, genotype, àti oògùn tí ara kò gba kíákíá, ìrànlọ́wọ́ máa ń yára dé."
                : isPidgin
                ? "When accident or sudden sickness happen, if helper see blood group, genotype, and drug wey no fit person sharp-sharp, e go save time."
                : "When a sudden accident or illness happens, knowing a person's blood group, genotype, and severe allergies right away helps care teams act safely and gently."}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isYoruba
                ? "Ní àkókò déédéé pẹ̀lú, àwọn ìdílé ń gbé àkọsílẹ̀ sí ibi kan tí ó rọrùn láti lò fún gbogbo ilé-ìwòsàn tàbí ilé-oògùn."
                : isPidgin
                ? "Even for normal checkup, family fit keep record for one place wey easy to show for clinic or chemist."
                : "For everyday visits too, families can keep past checkups, lab notes, and medication details together without starting over every time."}
            </p>
          </div>

          <div className="md:col-span-6">
            <div className="rounded-[22px] overflow-hidden border border-[#E2E8F0] aspect-[16/10] bg-slate-100 shadow-lg">
              <img
                src="/images/emergency-room.jpg"
                alt="Care team supporting a patient"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6 pt-2">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <ClockCountdown weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">Ready in seconds</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Vital emergency details open quickly on a scan so helpers aren&apos;t left guessing.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <GlobeHemisphereWest weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">Made for real homes</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Clear everyday wording and multiple languages help every member of the household feel included.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <Buildings weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">Easy for clinics to use</h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Clinics and chemists can view and update records in a standard browser without heavy setup.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#006EFF] py-14 sm:py-18">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-white/90 text-xs font-bold uppercase tracking-wider">
              <Heartbeat weight="fill" className="w-4 h-4" />
              Start today
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Create your HealthPad passport in two minutes.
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
