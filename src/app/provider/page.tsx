"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  QrCode,
  UserPlus,
  Scan,
  ChartBar,
  UsersThree,
  ArrowUpRight,
  Trash,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type OverviewStats = {
  patientCount: number | null;
  pendingOcr: number | null;
  monthVisits: number | null;
  recoveryCount: number;
};

const WORKFLOWS = [
  {
    href: "/provider/scan",
    title: "Find or Scan Patient",
    desc: "Check a patient card or name before opening a new folder.",
    badge: "Check-in",
    icon: QrCode,
  },
  {
    href: "/provider/patients/new",
    title: "Add New Patient",
    desc: "Check for old folders first, then give a HealthPad ID and card.",
    badge: "New File",
    icon: UserPlus,
  },
  {
    href: "/provider/digitize",
    title: "Photo Register Check",
    desc: "Snap ANC, immunisation, FP, or OPD pages and check the text.",
    badge: "Photos",
    icon: Scan,
  },
  {
    href: "/provider/reports",
    title: "Monthly DHIS2 Report",
    desc: "Match visit counts with paper tallies and download the sheet.",
    badge: "Reports",
    icon: ChartBar,
  },
  {
    href: "/provider/recovery",
    title: "Recovery Bin",
    desc: "Restore deleted folders or files before they are wiped after 7 days.",
    badge: "7-Day Hold",
    icon: Trash,
  },
];

export default function ProviderOverviewPage() {
  const supabase = useMemo(() => createClient(), []);
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [stats, setStats] = useState<OverviewStats>({
    patientCount: null,
    pendingOcr: null,
    monthVisits: null,
    recoveryCount: 0,
  });

  const loadStats = useCallback(
    async (facId: string) => {
      const now = new Date();
      const monthStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
      ).toISOString();
      const nextMonthStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
      ).toISOString();

      const [
        patientsRes,
        ocrRes,
        visitsRes,
        deletedFoldersRes,
        deletedFilesRes,
      ] = await Promise.all([
        supabase
          .from("patients")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId),
        supabase
          .from("register_extractions")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .eq("status", "pending_review")
          .is("deleted_at", null),
        supabase
          .from("encounters")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .gte("created_at", monthStart)
          .lt("created_at", nextMonthStart),
        supabase
          .from("clinic_folders")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .not("deleted_at", "is", null),
        supabase
          .from("register_extractions")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .not("deleted_at", "is", null),
      ]);

      setStats({
        patientCount: patientsRes.count ?? 0,
        pendingOcr: ocrRes.count ?? 0,
        monthVisits: visitsRes.count ?? 0,
        recoveryCount:
          (deletedFoldersRes.count ?? 0) + (deletedFilesRes.count ?? 0),
      });
    },
    [supabase]
  );

  // Initial facility lookup + first load
  useEffect(() => {
    let active = true;

    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_id")
        .eq("id", user.id)
        .maybeSingle();

      const facId =
        (profile as { facility_id?: string | null } | null)?.facility_id ?? null;
      if (!facId || !active) return;

      setFacilityId(facId);
      await loadStats(facId);
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadStats, supabase]);

  // Realtime subscription: keep all clinic counters fresh automatically
  useEffect(() => {
    if (!facilityId) return;

    const refresh = () => {
      void loadStats(facilityId);
    };

    const channel = supabase
      .channel(`clinic-overview-${facilityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "encounters",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "patients",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "register_extractions",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "clinic_folders",
          filter: `facility_id=eq.${facilityId}`,
        },
        refresh
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadStats, supabase]);

  const metrics = [
    {
      label: "PATIENTS IN CLINIC",
      value: stats.patientCount === null ? "—" : String(stats.patientCount),
      meta: "Saved folders with IDs",
    },
    {
      label: "VISITS THIS MONTH",
      value: stats.monthVisits === null ? "—" : String(stats.monthVisits),
      meta: "ANC, FP, IMM, and OPD",
    },
    {
      label: "PHOTOS TO CHECK",
      value: stats.pendingOcr === null ? "—" : String(stats.pendingOcr),
      meta: "Waiting for staff sign-off",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Clinic Desk
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Find folders, log visits, check photo sheets, and prepare monthly counts.
          </p>
        </div>
        <Link
          href="/provider/staff"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F8FAFC] self-start sm:self-auto"
        >
          <UsersThree className="w-4 h-4 text-[#006EFF]" />
          <span>Add Staff</span>
        </Link>
      </div>

      {/* Live clinic summary cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {metrics.map((m) => (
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

      {/* Daily clinic tasks */}
      <div className="rounded-xl bg-white border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
        {WORKFLOWS.map((w) => {
          const Icon = w.icon;
          const isRecovery = w.href === "/provider/recovery";
          const hasRecovery = isRecovery && stats.recoveryCount > 0;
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
                    {hasRecovery && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-[#0A1628]">
                        {stats.recoveryCount}
                      </span>
                    )}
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
