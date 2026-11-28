"use client";

import React, { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  LockKey,
  FirstAidKit,
  QrCode,
  ArrowRight,
  WarningOctagon,
  Hospital,
  UserCircle,
  ClockCountdown,
  GlobeHemisphereWest,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function LandingPage() {
  const [previewMode, setPreviewMode] = useState<"emergency" | "full">("emergency");

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-14 sm:pt-14 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <h1 className="text-[40px] sm:text-6xl lg:text-[66px] font-bold tracking-[-0.04em] leading-[1.05] text-[#0A1628]">
              Your Health.
              <span className="block text-[#006EFF]">Unified.</span>
            </h1>

            <p className="text-[15px] sm:text-lg text-[#475569] leading-[1.65] max-w-xl">
              In Nigeria today, you can transfer money across banks in three
              seconds—yet if you&apos;re rushed into an emergency room after an
              accident, doctors have zero access to your blood group, genotype,
              or fatal drug allergies. HealthPad ends blind emergencies with one
              portable, QR-verified digital health passport.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                href="/onboarding"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors shadow-lg shadow-[#006EFF]/20"
              >
                Create your passport
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
              <Link
                href="/provider/scan"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-[#0A1628] text-sm font-bold hover:border-[#0A1628] transition-colors"
              >
                <QrCode weight="duotone" className="w-5 h-5 text-[#006EFF]" />
                Provider terminal
              </Link>
            </div>

            {/* Compact Trust Row */}
            <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-3 gap-3 max-w-md">
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">&lt; 3s</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">Emergency scan</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">2-Tier</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">PIN privacy</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">100%</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">Patient-owned</p>
              </div>
            </div>
          </div>

          {/* Right Interactive Passport — Strictly Bounded for Mobile */}
          <div className="lg:col-span-6 w-full max-w-[480px] mx-auto lg:max-w-none">
            <div className="bg-[#0A1628] rounded-[24px] sm:rounded-[32px] p-4 sm:p-7 flex flex-col items-center gap-4 shadow-2xl shadow-[#0A1628]/20">
              {/* Toggle */}
              <div className="inline-flex p-1 rounded-full bg-white/10 border border-white/15 max-w-full">
                <button
                  onClick={() => setPreviewMode("emergency")}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    previewMode === "emergency"
                      ? "bg-[#006EFF] text-white"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  Tier 1: Emergency
                </button>
                <button
                  onClick={() => setPreviewMode("full")}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    previewMode === "full"
                      ? "bg-[#006EFF] text-white"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  Tier 2: Full History
                </button>
              </div>

              {/* Passport Card */}
              <div className="w-full max-w-[420px] bg-white rounded-[20px] p-4 sm:p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/images/logo-blue.png"
                    alt="HealthPad"
                    className="h-4 sm:h-5 w-auto object-contain"
                  />
                  <span className="text-[10px] sm:text-[11px] font-bold tracking-widest text-[#64748B] uppercase">
                    Digital Passport
                  </span>
                </div>

                <div className="h-px bg-[#E2E8F0]" />

                {/* Identity + QR (Never overflows on narrow screens) */}
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h2 className="text-lg sm:text-xl font-bold text-[#0A1628] truncate">
                      Adebayo Ogunleye
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-[#006EFF]">
                      HP · 8492 2026
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#475569] truncate">
                      DOB: 14 Aug 2001 · Lagos, NG
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-[#64748B]">
                      Sample profile · Live QR
                    </p>
                  </div>

                  <div className="p-1.5 sm:p-2 bg-white rounded-xl border border-[#E2E8F0] shrink-0">
                    <QRCodeSVG
                      value="https://healthpad.app/provider/patient/HP-8492-2026"
                      size={72}
                      level="M"
                      fgColor="#0A1628"
                      bgColor="#FFFFFF"
                    />
                  </div>
                </div>

                {/* Vitals Strip */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#F1F5F9] rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B]">
                      Blood / Geno
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#0A1628] mt-0.5">
                      O+ · AS
                    </p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-bold text-red-700">
                      Allergy
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-red-800 mt-0.5 truncate">
                      Penicillin
                    </p>
                  </div>
                  <div className="bg-[#F1F5F9] rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B]">
                      Records
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#0A1628] mt-0.5">
                      12 verified
                    </p>
                  </div>
                </div>

                {previewMode === "emergency" ? (
                  <div className="rounded-xl bg-red-50/70 border border-red-200/80 p-3 flex items-start gap-2.5">
                    <WarningOctagon
                      weight="fill"
                      className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] sm:text-xs text-[#334155] leading-relaxed">
                      <span className="font-bold text-red-800">
                        Emergency Alert:
                      </span>{" "}
                      Severe Penicillin allergy. Next of kin: +234 803 000 0000.
                      Full history stays locked until PIN entry.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs">
                      <span className="font-bold text-[#0A1628]">
                        Verified Clinical History
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-bold text-[#006EFF]">
                        PIN Unlocked
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#334155] leading-relaxed">
                      • Malaria treated (Oct 2026) — FUOYE Health Centre
                      <br />• Last BP: 118/76 mmHg · No active prescriptions
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-medium text-white/80 text-center px-2">
                <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF] shrink-0" />
                <span>Every hospital scan is logged in real time.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THE REALITY SECTION */}
      <section className="bg-[#0A1628] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 space-y-16 sm:space-y-24">
          {/* Block 1: Emergency Room (Landscape Image) */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
                The Cost of Fragmented Records
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
                A car accident shouldn&apos;t turn into a guessing game.
              </h2>
              <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed">
                Think about how many lives are lost every year in Nigeria simply
                because an unconscious patient is brought into an emergency ward
                and no one knows their blood group, genotype, chronic
                conditions, or fatal drug allergies.
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                While doctors wait for family members to arrive or run emergency
                blood work from scratch, the golden hour slips away. Your
                medical history shouldn&apos;t be locked inside a paper folder at
                a clinic three states away.
              </p>
              <div className="pt-1">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#6EADFF] hover:text-white transition-colors"
                >
                  Read the full HealthPad story
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 aspect-[16/10] bg-slate-900">
                <img
                  src="/images/emergency-room.jpg"
                  alt="Emergency medical care"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/85 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 flex items-center gap-3 bg-[#0A1628]/90 backdrop-blur-md border border-white/15 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                  <ClockCountdown weight="duotone" className="w-6 h-6 sm:w-7 sm:h-7 text-[#6EADFF] shrink-0" />
                  <p className="text-[11px] sm:text-sm text-slate-200 font-medium leading-snug">
                    One QR scan gives emergency responders life-saving vitals in
                    under 3 seconds.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Block 2: Paper Folders vs Unified Standard */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 w-full max-w-xl mx-auto lg:max-w-none">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 aspect-[4/3] bg-slate-900">
                <img
                  src="/images/paper-folders.jpg"
                  alt="Stacked paper medical folders"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 sm:space-y-5">
              <div className="flex items-center gap-2 text-[#6EADFF]">
                <GlobeHemisphereWest weight="duotone" className="w-5 h-5" />
                <span className="text-xs font-bold tracking-[0.14em] uppercase">
                  Closing Africa&apos;s Infrastructure Gap
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15]">
                Unified health records are standard in the US &amp; UK. Africa
                deserves the same.
              </h2>
              <p className="text-[15px] sm:text-base text-slate-300 leading-relaxed">
                In developed healthcare systems, unified electronic health
                records follow every citizen from primary care to specialist
                hospitals. Across Africa, records are still siloed in physical
                cabinets—forcing patients to pay repeatedly for the same lab
                tests and recite prescriptions from memory.
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                HealthPad flips the model: instead of waiting decades for every
                hospital to buy expensive legacy software, we put the unified
                record in the patient&apos;s hand—and give clinics a zero-setup
                browser terminal to read and update it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BUILT FOR BOTH SIDES OF CARE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="max-w-2xl space-y-2.5 mb-10">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            Built Around Real Care
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            One ecosystem for patients, hospitals, and pharmacies.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#006EFF] flex items-center justify-center text-white">
                <UserCircle weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                For Patients
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Carry your verified medical timeline everywhere. Digitize old
                paper prescriptions with a quick photo, control who sees your
                history with a 4-digit PIN, and get notified the second a
                facility scans your passport.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors"
            >
              Continue as a patient
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0A1628] flex items-center justify-center text-white">
                <Hospital weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                For Hospitals, Pharmacies &amp; Insurers
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                No hardware installation required. Open the HealthPad terminal
                in any browser, scan a patient&apos;s QR code for instant
                emergency triage, and log verified diagnoses or prescriptions
                that sync live.
              </p>
            </div>
            <Link
              href="/provider/scan"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-white border-2 border-[#0A1628] text-[#0A1628] text-sm font-bold hover:bg-[#0A1628] hover:text-white transition-colors"
            >
              Open provider terminal
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PRIVACY & CONSENT ARCHITECTURE (Portrait Doctor Photo Framed Cleanly) */}
      <section className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
                Privacy By Design
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628] leading-tight">
                Emergency access when seconds count. Strict consent for
                everything else.
              </h2>
              <p className="text-[15px] sm:text-base text-[#475569] leading-relaxed">
                Medical data is deeply personal. HealthPad separates
                life-saving emergency vitals from your private clinical history
                so you never have to trade privacy for safety.
              </p>

              <div className="space-y-3.5 pt-1">
                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <FirstAidKit weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      Tier 1 — Emergency Vitals (Zero Friction)
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Blood group, genotype, severe allergies, and emergency contact.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <LockKey weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      Tier 2 — Full Medical Timeline (4-Digit PIN)
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Past diagnoses, lab results, and prescriptions require explicit patient approval.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline"
                >
                  Explore our security &amp; audit log model
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Portrait-matched container so doctor-tablet.jpg never stretches or crops her head */}
            <div className="lg:col-span-6 w-full max-w-[400px] mx-auto">
              <div className="rounded-[24px] overflow-hidden border border-[#E2E8F0] shadow-xl aspect-[4/5] bg-white">
                <img
                  src="/images/doctor-tablet.jpg"
                  alt="Healthcare provider with digital medical tablet"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="bg-[#006EFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-14 sm:py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain mb-2"
            />
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Take your health story with you.
            </h2>
            <p className="text-sm sm:text-base text-white/90">
              One secure passport. Verified care across every hospital and
              pharmacy.
            </p>
          </div>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#0A1628] text-sm font-bold hover:bg-[#EFF6FF] transition-colors shrink-0 shadow-lg"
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
