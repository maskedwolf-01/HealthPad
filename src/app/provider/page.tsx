"use client";

import React from "react";
import Link from "next/link";
import {
  QrCode,
  UserPlus,
  Scan,
  ChartBar,
  UsersThree,
  ArrowUpRight,
} from "@phosphor-icons/react";

const METRICS = [
  { label: "ACTIVE HP-XXXX-NG IDS", value: "0", meta: "Facility registry" },
  { label: "DUPLICATE GUARDS", value: "100%", meta: "Pre-intake QR check" },
  { label: "PENDING OCR REVIEWS", value: "0", meta: "Human verification queue" },
];

const WORKFLOWS = [
  {
    href: "/provider/scan",
    title: "QR Scan & Lookup",
    desc: "Verify an existing lifelong ID before opening a new folder.",
    badge: "Intake",
    icon: QrCode,
  },
  {
    href: "/provider/patients/new",
    title: "Register Patient",
    desc: "Create a duplicate-checked patient profile and assign a card.",
    badge: "Registry",
    icon: UserPlus,
  },
  {
    href: "/provider/digitize",
    title: "AI Register Digitization",
    desc: "Review ANC, immunisation, and OPD sheets side-by-side.",
    badge: "OCR",
    icon: Scan,
  },
  {
    href: "/provider/reports",
    title: "DHIS2 Tallies & Export",
    desc: "Reconcile monthly indicators with staff attribution.",
    badge: "Reporting",
    icon: ChartBar,
  },
];

export default function ProviderOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Facility Overview
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Monitor record integrity, human-verified digitization, and DHIS2 readiness.
          </p>
        </div>
        <Link
          href="/provider/staff"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F8FAFC] self-start sm:self-auto"
        >
          <UsersThree className="w-4 h-4 text-[#006EFF]" />
          <span>Invite Staff</span>
        </Link>
      </div>

      {/* Hairline KPI strip (inspired by Payefy's calm ledger cards) */}
      <div className="grid sm:grid-cols-3 gap-4">
        {METRICS.map((m) => (
          <div
            key={m.label}
            className="rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-2"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {m.label}
            </p>
            <p className="text-2xl font-semibold tabular-nums text-[#0A1628]">
              {m.value}
            </p>
            <p className="text-xs text-[#64748B]">{m.meta}</p>
          </div>
        ))}
      </div>

      {/* Clinical modules */}
      <div className="rounded-xl bg-white border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
        {WORKFLOWS.map((w) => {
          const Icon = w.icon;
          return (
            <Link
              key={w.href}
              href={w.href}
              className="group flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#0A1628] flex items-center justify-center shrink-0 group-hover:bg-[#EFF6FF] group-hover:text-[#006EFF] transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#0A1628] truncate">
                      {w.title}
                    </p>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]">
                      {w.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">
                    {w.desc}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#006EFF] shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
