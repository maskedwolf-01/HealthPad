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

export default function AboutPage() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      {/* Editorial Header */}
      <section className="bg-[#0A1628] text-white py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-5">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
            Why HealthPad Exists
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-3xl">
            Medical history shouldn&apos;t disappear the moment you walk out of
            a hospital.
          </h1>
          <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            Across Nigeria and Africa, financial infrastructure moved to the
            cloud years ago—yet healthcare records are still trapped in paper
            folders. HealthPad is building the unified digital health passport
            that puts every patient&apos;s verified medical story in their own
            hands.
          </p>
        </div>
      </section>

      {/* The Core Problem */}
      <section className="max-w-5xl mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-14">
        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
              <WarningOctagon weight="fill" className="w-4 h-4" />
              The Blind Emergency Crisis
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
              Seconds decide outcomes in an emergency ward.
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Every day, accident victims and emergency patients arrive at
              hospitals unconscious or unable to speak. Doctors have no way to
              instantly confirm blood group, genotype, chronic conditions, or
              life-threatening drug allergies like Penicillin.
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Even in routine care, switching clinics means starting from
              scratch—paying repeatedly for the same lab tests and trying to
              remember drug names from months ago.
            </p>
          </div>

          <div className="md:col-span-6">
            <div className="rounded-[22px] overflow-hidden border border-[#E2E8F0] aspect-[16/10] bg-slate-100 shadow-lg">
              <img
                src="/images/emergency-room.jpg"
                alt="Emergency medical ward"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* 3 Core Pillars */}
        <div className="grid sm:grid-cols-3 gap-6 pt-2">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <ClockCountdown weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">
              Built for the golden hour
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              One QR scan surfaces critical vitals in under 3 seconds, removing
              guesswork when every minute counts.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <GlobeHemisphereWest weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">
              Continental vision, local start
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Starting with Nigerian university health centres, private clinics,
              and pharmacies—engineered to scale across all 54 African nations.
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[20px] p-6 space-y-3">
            <Buildings weight="duotone" className="w-7 h-7 text-[#006EFF]" />
            <h3 className="text-lg font-bold text-[#0A1628]">
              Zero legacy lock-in
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Clinics don&apos;t need expensive servers. Any hospital or
              pharmacy can verify passports and log records from a standard
              browser.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[#006EFF] py-14 sm:py-18">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-white/90 text-xs font-bold uppercase tracking-wider">
              <Heartbeat weight="fill" className="w-4 h-4" />
              Ready to unify your records?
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
