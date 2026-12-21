"use client";

import React from "react";
import Link from "next/link";
import {
  QrCode,
  UserPlus,
  Scan,
  ChartBar,
  UsersThree,
  ArrowRight,
  ShieldCheck,
} from "@phosphor-icons/react";

const MODULES = [
  {
    href: "/provider/scan",
    title: "QR Scan & Lookup",
    desc: "Verify an existing HP-XXXX-NG ID before creating a duplicate folder.",
    icon: QrCode,
  },
  {
    href: "/provider/patients/new",
    title: "Register Patient",
    desc: "Duplicate-aware intake with scannable patient card assignment.",
    icon: UserPlus,
  },
  {
    href: "/provider/digitize",
    title: "AI Register Digitization",
    desc: "Human-verified OCR review for ANC, immunisation, and OPD sheets.",
    icon: Scan,
  },
  {
    href: "/provider/reports",
    title: "DHIS2 Tallies & Export",
    desc: "Reconcile monthly facility indicators with full audit attribution.",
    icon: ChartBar,
  },
];

export default function ProviderOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#0A1628] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#6EADFF]">
            <ShieldCheck weight="fill" className="w-4 h-4" />
            PHCC Operations Desk
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Facility Command Center
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Every patient lookup, register digitization, and DHIS2 tally is
            attributed to a named staff account inside your facility boundary.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/provider/staff"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
          >
            <UsersThree weight="bold" className="w-4 h-4" />
            <span>Staff &amp; Invites</span>
          </Link>
          <Link
            href="/provider/scan"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 text-white text-sm font-bold hover:bg-white/15"
          >
            <span>Scan ID</span>
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="group rounded-2xl bg-white border border-[#E2E8F0] p-5 hover:border-[#006EFF] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
                  <Icon weight="duotone" className="w-6 h-6" />
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#006EFF] transition-colors" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  {mod.title}
                </h2>
                <p className="text-sm text-[#475569] mt-1">{mod.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
