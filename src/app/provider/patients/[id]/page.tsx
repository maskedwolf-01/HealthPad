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
  type ServiceType,
} from "@/components/provider/EncounterLogger";

type PatientRecord = {
  id: string;
  facility_id: string | null;
  healthpad_id: string | null;
  full_name: string | null;
  phone: string | null;
  sex: string | null;
  date_of_birth: string | null;
  allergies: string[] | null;
  consent_recorded: boolean | null;
  created_at: string;
};

const SERVICE_BADGES: Record<ServiceType, string> = {
  ANC: "bg-pink-50 text-pink-700 border-pink-200",
  FP: "bg-purple-50 text-purple-700 border-purple-200",
  IMM: "bg-emerald-50 text-emerald-700 border-emerald-200",
  OPD: "bg-[#EFF6FF] text-[#006EFF] border-blue-200",
};

export default function PatientChartPage() {
  const params = useParams<{ id: string }>();
  const patientId = params?.id;
  const supabase = useMemo(() => createClient(), []);

  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [encounters, setEncounters] = useState<EncounterRecord[]>([]);
  const [serviceFilter, setServiceFilter] = useState<string>("ALL");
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
          "id, facility_id, healthpad_id, full_name, phone, sex, date_of_birth, allergies, consent_recorded, created_at"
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
        .select("id, service_type, notes, structured_data, recorded_at")
        .eq("patient_id", patientId)
        .order("recorded_at", { ascending: false });

      if (!active) return;
      setEncounters((visits as EncounterRecord[]) ?? []);
      setLoading(false);
    }

    void loadChart();
    return () => {
      active = false;
    };
  }, [patientId, supabase]);

  const filteredEncounters =
    serviceFilter === "ALL"
      ? encounters
      : encounters.filter((e) => e.service_type === serviceFilter);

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

  const qrPayload = encodeURIComponent(
    `HEALTHPAD:${patient.healthpad_id || patient.id}`
  );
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
                {patient.healthpad_id || "HP-PENDING-NG"}
              </span>
              <h2 className="text-xl font-semibold text-[#0A1628] mt-2">
                {patient.full_name || "Unnamed Patient"}
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                patient.consent_recorded
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {patient.consent_recorded ? "Permission Saved" : "Permission Needed"}
            </span>
          </div>

          <dl className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
            <div>
              <dt className="text-[#64748B]">Phone</dt>
              <dd className="font-mono font-medium text-[#0A1628] mt-0.5">
                {patient.phone || "—"}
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
            alt={`QR for ${patient.healthpad_id || patient.id}`}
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
        onCreated={(enc) => setEncounters((prev) => [enc, ...prev])}
      />

      {/* Visit History */}
      <section className="rounded-xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Past Visits ({filteredEncounters.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "ANC", "FP", "IMM", "OPD"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setServiceFilter(tab)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                  serviceFilter === tab
                    ? "bg-[#0A1628] text-white border-[#0A1628]"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                {tab === "ALL" ? "All" : tab}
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
              const data = enc.structured_data ?? {};
              const primary = typeof data.primary === "string" ? data.primary : null;
              const secondary =
                typeof data.secondary === "string" ? data.secondary : null;
              const followUp =
                typeof data.follow_up_date === "string"
                  ? data.follow_up_date
                  : null;

              return (
                <div
                  key={enc.id}
                  className="p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                          SERVICE_BADGES[enc.service_type]
                        }`}
                      >
                        {enc.service_type}
                      </span>
                      {enc.queued_offline && (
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
                    {new Date(enc.recorded_at).toLocaleDateString()}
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
