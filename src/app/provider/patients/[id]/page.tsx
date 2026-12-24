"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  WarningCircle,
  CalendarBlank,
  QrCode,
  Printer,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import EncounterLogger, {
  type EncounterRecord,
  type ServiceUnit,
} from "@/components/provider/EncounterLogger";

type PatientRecord = {
  id: string;
  facility_id: string | null;
  facility_code: string | null;
  hp_id: string;
  full_name: string;
  phone_normalized: string | null;
  sex: string | null;
  date_of_birth: string | null;
  allergies: string[];
  consent_given: boolean;
  created_at: string;
};

const SERVICE_META: Record<
  ServiceUnit,
  { label: string; badgeClass: string }
> = {
  outpatient: {
    label: "OPD",
    badgeClass: "bg-[#EFF6FF] text-[#006EFF] border-blue-200",
  },
  anc: {
    label: "ANC",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
  },
  delivery_pnc: {
    label: "DEL / PNC",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  immunisation: {
    label: "IMM",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  child_health: {
    label: "IMCI",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  family_planning: {
    label: "FP",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  malaria: {
    label: "Malaria",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  hiv_tb: {
    label: "HIV / TB",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  ncd_hepatitis: {
    label: "NCD",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  sti: {
    label: "STI",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
  },
  ntd_special: {
    label: "NTD",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  laboratory: {
    label: "Lab",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  pharmacy: {
    label: "Pharmacy",
    badgeClass: "bg-lime-50 text-lime-800 border-lime-200",
  },
  referrals: {
    label: "Referral",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  mortality: {
    label: "Mortality",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
};

const FILTER_TABS: Array<{ key: "ALL" | ServiceUnit; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "outpatient", label: "OPD" },
  { key: "anc", label: "ANC" },
  { key: "delivery_pnc", label: "DEL/PNC" },
  { key: "immunisation", label: "IMM" },
  { key: "child_health", label: "IMCI" },
  { key: "family_planning", label: "FP" },
  { key: "malaria", label: "Malaria" },
  { key: "hiv_tb", label: "HIV/TB" },
];

export default function PatientChartPage() {
  const params = useParams<{ id: string }>();
  const patientId = params?.id;
  const supabase = useMemo(() => createClient(), []);

  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [encounters, setEncounters] = useState<EncounterRecord[]>([]);
  const [serviceFilter, setServiceFilter] = useState<"ALL" | ServiceUnit>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadChart() {
      if (!patientId) return;
      setLoading(true);
      setError("");

      const { data: pat, error: patErr } = await supabase
        .from("patients")
        .select(
          "id, facility_id, facility_code, hp_id, full_name, phone_normalized, sex, date_of_birth, allergies, consent_given, created_at"
        )
        .eq("id", patientId)
        .maybeSingle();

      if (!active) return;

      if (patErr || !pat) {
        setError(patErr?.message || "Could not find this folder in your clinic.");
        setLoading(false);
        return;
      }

      setPatient(pat as PatientRecord);

      const { data: visits } = await supabase
        .from("encounters")
        .select(
          "id, service_unit, notes, vitals_json, nhmis_data, sync_status, created_at"
        )
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false });

      if (!active) return;
      setEncounters((visits as EncounterRecord[]) ?? []);
      setLoading(false);
    }

    void loadChart();
    return () => {
      active = false;
    };
  }, [patientId, supabase]);

  // Realtime sync: live patient folder updates + encounter INSERT/UPDATE/DELETE
  useEffect(() => {
    if (!patientId) return;

    const channel = supabase
      .channel(`patient-folder-${patientId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "patients",
          filter: `id=eq.${patientId}`,
        },
        (payload) => {
          const updated = payload.new as Partial<PatientRecord>;
          setPatient((prev) => (prev ? { ...prev, ...updated } : prev));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "encounters",
          filter: `patient_id=eq.${patientId}`,
        },
        (payload) => {
          const incoming = payload.new as EncounterRecord;
          setEncounters((prev) => {
            if (prev.some((e) => e.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "encounters",
          filter: `patient_id=eq.${patientId}`,
        },
        (payload) => {
          const updated = payload.new as EncounterRecord;
          setEncounters((prev) =>
            prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e))
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "encounters",
          filter: `patient_id=eq.${patientId}`,
        },
        (payload) => {
          const removedId = (payload.old as { id?: string } | null)?.id;
          if (!removedId) return;
          setEncounters((prev) => prev.filter((e) => e.id !== removedId));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [patientId, supabase]);

  const filteredEncounters =
    serviceFilter === "ALL"
      ? encounters
      : encounters.filter((e) => e.service_unit === serviceFilter);

  if (loading) {
    return (
      <div className="text-xs text-[#64748B] py-12 text-center">
        Opening patient folder...
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 space-y-3">
        <div className="flex items-center gap-2 text-red-700 text-sm font-semibold">
          <WarningCircle className="w-4 h-4" />
          <span>{error || "Folder not available"}</span>
        </div>
        <Link
          href="/provider/scan"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006EFF] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Find Patient</span>
        </Link>
      </div>
    );
  }

  const qrPayload = encodeURIComponent(`HEALTHPAD:${patient.hp_id || patient.id}`);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=132x132&data=${qrPayload}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/provider/scan"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0A1628]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Search</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F8FAFC]"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Card</span>
        </button>
      </div>

      {/* Identity + QR Summary */}
      <div className="grid lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-[#EFF6FF] text-[#006EFF]">
                {patient.hp_id || "HP-PENDING-NG"}
              </span>
              <h2 className="text-xl font-semibold text-[#0A1628] mt-2">
                {patient.full_name || "Unnamed Patient"}
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                patient.consent_given
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {patient.consent_given ? "Permission Saved" : "Permission Needed"}
            </span>
          </div>

          <dl className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
            <div>
              <dt className="text-[#64748B]">Phone</dt>
              <dd className="font-mono font-medium text-[#0A1628] mt-0.5">
                {patient.phone_normalized || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Sex / Birth Date</dt>
              <dd className="font-medium text-[#0A1628] mt-0.5">
                {patient.sex || "—"} · {patient.date_of_birth || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Known Allergies</dt>
              <dd className="font-medium text-[#0A1628] mt-0.5">
                {patient.allergies && patient.allergies.length > 0
                  ? patient.allergies.join(", ")
                  : "None noted"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-4 rounded-xl bg-white border border-[#E2E8F0] p-5 flex items-center gap-4">
          <img
            src={qrUrl}
            alt={`QR for ${patient.hp_id || patient.id}`}
            className="w-24 h-24 rounded-lg border border-[#E2E8F0] object-contain shrink-0"
          />
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628]">
              <QrCode className="w-4 h-4 text-[#006EFF]" />
              <span>Patient Card QR</span>
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Scan this code on the next visit to bring up past visits fast.
            </p>
          </div>
        </section>
      </div>

      {/* Visit Logger */}
      <EncounterLogger
        patientId={patient.id}
        facilityId={patient.facility_id}
        facilityCode={patient.facility_code}
        patientSex={patient.sex}
        patientDob={patient.date_of_birth}
        knownAllergies={patient.allergies ?? []}
        onCreated={(enc) =>
          setEncounters((prev) => {
            if (prev.some((e) => e.id === enc.id)) return prev;
            return [enc, ...prev];
          })
        }
      />

      {/* Visit History */}
      <section className="rounded-xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Past Visits ({filteredEncounters.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setServiceFilter(tab.key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                  serviceFilter === tab.key
                    ? "bg-[#0A1628] text-white border-[#0A1628]"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredEncounters.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#64748B]">
            No visits in this group yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredEncounters.map((enc) => {
              const meta = SERVICE_META[enc.service_unit] ?? SERVICE_META.outpatient;
              const data = enc.vitals_json ?? {};
              const primary = typeof data.primary === "string" ? data.primary : null;
              const secondary =
                typeof data.secondary === "string" ? data.secondary : null;
              const followUp =
                typeof data.follow_up_date === "string"
                  ? data.follow_up_date
                  : null;
              const nhmis = enc.nhmis_data;
              const isQueued = enc.queued_offline || enc.sync_status === "queued";

              return (
                <div
                  key={enc.id}
                  className="p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      {nhmis?.visit_type && (
                        <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#006EFF] text-[10px] font-semibold uppercase">
                          {nhmis.visit_type}
                        </span>
                      )}
                      {nhmis?.indicators?.map((code) => (
                        <span
                          key={code}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-mono"
                        >
                          {code}
                        </span>
                      ))}
                      {isQueued && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                          Waiting to sync
                        </span>
                      )}
                      {primary && (
                        <span className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-medium text-[#0A1628]">
                          {primary}
                        </span>
                      )}
                      {secondary && (
                        <span className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#475569]">
                          {secondary}
                        </span>
                      )}
                      {followUp && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-800">
                          Return: {followUp}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#0A1628]">
                      {enc.notes || "Visit saved."}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#64748B] shrink-0">
                    <CalendarBlank className="w-3.5 h-3.5" />
                    {new Date(enc.created_at).toLocaleDateString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
