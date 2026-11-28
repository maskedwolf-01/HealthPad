"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CaretLeft,
  WarningOctagon,
  PhoneCall,
  LockKey,
  LockKeyOpen,
  CheckCircle,
  Plus,
  X,
  FirstAidKit,
  ShieldWarning,
  Hospital,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type PatientProfile = {
  id: string;
  full_name: string;
  healthpad_id: string;
  date_of_birth: string | null;
  phone: string | null;
};

type PatientVitals = {
  blood_group: string;
  genotype: string;
  allergies: string[];
  chronic_conditions: string[];
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  access_pin: string;
};

type MedicalRecord = {
  id: string;
  facility_name: string;
  record_type: string;
  title: string;
  notes: string | null;
  verified: boolean;
  created_at: string;
};

export default function ProviderPatientView() {
  const params = useParams();
  const healthpadId = decodeURIComponent(String(params.healthpadId || "")).toUpperCase();
  const supabase = createClient();

  const [providerName, setProviderName] = useState("Emergency Responder");
  const [providerId, setProviderId] = useState<string | null>(null);
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [vitals, setVitals] = useState<PatientVitals | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Tier 2 PIN State
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  // Add Verified Record Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [recordType, setRecordType] = useState<"diagnosis" | "prescription" | "lab">(
    "prescription"
  );
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadPatient() {
      let currentFacility = "Emergency Responder (Public Scan)";
      let currentProviderId: string | null = null;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        currentProviderId = user.id;
        setProviderId(user.id);
        const { data: prov } = await supabase
          .from("profiles")
          .select("facility_name, full_name")
          .eq("id", user.id)
          .single();

        if (prov?.facility_name) {
          currentFacility = prov.facility_name;
          setProviderName(prov.facility_name);
        }
      }

      const { data: pat } = await supabase
        .from("profiles")
        .select("*")
        .ilike("healthpad_id", healthpadId)
        .single();

      if (!pat) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: vit } = await supabase
        .from("patient_vitals")
        .select("*")
        .eq("patient_id", pat.id)
        .single();

      setPatient(pat);
      setVitals(vit);
      setLoading(false);

      // Automatically log Tier 1 Emergency Scan to patient's Audit Log
      await supabase.from("access_logs").insert({
        patient_id: pat.id,
        provider_id: currentProviderId,
        facility_name: currentFacility,
        access_level: "emergency",
      });
    }

    if (healthpadId) loadPatient();
  }, [healthpadId, supabase]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!patient || !vitals) return;
    setPinError("");

    if (pinInput !== vitals.access_pin) {
      setPinError("Incorrect 4-digit Consent PIN. Ask the patient to confirm.");
      return;
    }

    const { data: recs } = await supabase
      .from("medical_records")
      .select("*")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false });

    setRecords(recs || []);
    setUnlocked(true);

    // Log Tier 2 Full Access to patient's Audit Log
    await supabase.from("access_logs").insert({
      patient_id: patient.id,
      provider_id: providerId,
      facility_name: providerName,
      access_level: "full",
    });
  }

  // Live Allergy-Drug Conflict Detection
  const allergyConflict = React.useMemo(() => {
    if (!vitals?.allergies?.length) return null;
    const combined = `${title} ${notes}`.toLowerCase();
    for (const allergy of vitals.allergies) {
      const term = allergy.toLowerCase();
      if (term && combined.includes(term)) return allergy;
      // Common clinical cross-reactivity for demo impact
      if (
        term.includes("penicillin") &&
        (combined.includes("amoxicillin") || combined.includes("ampicillin"))
      ) {
        return `${allergy} (Beta-lactam cross-reactivity)`;
      }
    }
    return null;
  }, [title, notes, vitals]);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!patient) return;
    setSubmitting(true);

    const { data, error } = await supabase
      .from("medical_records")
      .insert({
        patient_id: patient.id,
        provider_id: providerId,
        facility_name: providerName,
        record_type: recordType,
        title,
        notes,
        verified: true,
      })
      .select()
      .single();

    if (!error && data) {
      setRecords((prev) => [data, ...prev]);
      setTitle("");
      setNotes("");
      setModalOpen(false);
    }
    setSubmitting(false);
  }

  if (loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-[#F8FAFC] text-sm font-semibold text-[#64748B]">
        Verifying HealthPad ID {healthpadId}...
      </div>
    );
  }

  if (notFound || !patient) {
    return (
      <div className="h-[100dvh] flex flex-col items-center justify-center bg-[#F8FAFC] px-5 text-center space-y-4">
        <WarningOctagon weight="duotone" className="w-12 h-12 text-red-600" />
        <h1 className="text-xl font-bold text-[#0A1628]">
          HealthPad ID Not Found
        </h1>
        <p className="text-sm text-[#475569] max-w-sm">
          No patient record matches <span className="font-bold">{healthpadId}</span>.
          Check the ID and try scanning again.
        </p>
        <Link
          href="/provider/scan"
          className="px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold"
        >
          Back to Scanner
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#F8FAFC] text-[#0A1628] pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0A1628] text-white border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <Link
            href="/provider/scan"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            <CaretLeft weight="bold" className="w-4 h-4" />
            Scanner
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6EADFF] truncate">
            <Hospital weight="duotone" className="w-4 h-4 shrink-0" />
            {providerName}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* TIER 1: INSTANT EMERGENCY TRIAGE CARD */}
        <section className="bg-white border border-[#E2E8F0] rounded-[24px] p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
                <FirstAidKit weight="fill" className="w-3.5 h-3.5" />
                Tier 1 · Instant Emergency Triage
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A1628] mt-0.5">
                {patient.full_name}
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#475569]">
                {patient.healthpad_id}
                {patient.date_of_birth ? ` · DOB: ${patient.date_of_birth}` : ""}
              </p>
            </div>

            {vitals?.emergency_contact_phone && (
              <a
                href={`tel:${vitals.emergency_contact_phone}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-red-600 text-white text-xs sm:text-sm font-bold hover:bg-red-700 transition-colors shrink-0"
              >
                <PhoneCall weight="fill" className="w-4 h-4" />
                Call Emergency Contact
              </a>
            )}
          </div>

          {/* Vitals Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#EFF6FF] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">Blood Group</p>
              <p className="text-2xl font-bold text-[#0A1628] mt-0.5">
                {vitals?.blood_group || "Unknown"}
              </p>
            </div>
            <div className="bg-[#EFF6FF] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">Genotype</p>
              <p className="text-2xl font-bold text-[#0A1628] mt-0.5">
                {vitals?.genotype || "Unknown"}
              </p>
            </div>
            <div className="col-span-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">
                Chronic Conditions
              </p>
              <p className="text-sm font-bold text-[#0A1628] mt-1">
                {vitals?.chronic_conditions?.length
                  ? vitals.chronic_conditions.join(", ")
                  : "None reported"}
              </p>
            </div>
          </div>

          {/* High-Contrast Allergy Banner */}
          {vitals?.allergies && vitals.allergies.length > 0 ? (
            <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-4 flex items-start gap-3">
              <WarningOctagon
                weight="fill"
                className="w-6 h-6 text-red-600 shrink-0 mt-0.5"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-800">
                  Critical Allergy Warning
                </p>
                <p className="text-base font-bold text-red-700 mt-0.5">
                  {vitals.allergies.join(" · ")}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-800">
              No known severe drug or food allergies listed.
            </div>
          )}
        </section>

        {/* TIER 2: PIN-PROTECTED CLINICAL HISTORY */}
        {!unlocked ? (
          <section className="bg-[#0A1628] text-white rounded-[24px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-md">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6EADFF]">
                <LockKey weight="fill" className="w-4 h-4" />
                Tier 2 · Patient Consent Required
              </div>
              <h2 className="text-xl font-bold">
                Unlock Full Medical History
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Ask the patient for their 4-digit Consent PIN to view past
                diagnoses, prescriptions, and log new verified records.
              </p>
              {pinError && (
                <p className="text-xs font-bold text-red-400 pt-1">{pinError}</p>
              )}
            </div>

            <form
              onSubmit={handleUnlock}
              className="flex items-center gap-2.5 w-full sm:w-auto"
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="4-digit PIN"
                className="w-36 h-12 px-4 text-center tracking-[0.35em] font-bold rounded-xl bg-white text-[#0A1628] text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="h-12 px-6 rounded-xl bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors shrink-0"
              >
                Unlock
              </button>
            </form>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <LockKeyOpen weight="fill" className="w-4 h-4" />
                  Full Clinical Access Unlocked
                </span>
                <h2 className="text-xl font-bold text-[#0A1628]">
                  Verified Medical Timeline
                </h2>
              </div>

              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#006EFF] text-white text-xs sm:text-sm font-bold hover:bg-[#0058CC] transition-colors shadow-sm"
              >
                <Plus weight="bold" className="w-4 h-4" />
                Add Verified Record
              </button>
            </div>

            {records.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-[#64748B]">
                No clinical records logged yet for this patient.
              </div>
            ) : (
              <div className="grid gap-3">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
                        {rec.record_type.replace("_", " ")}
                      </span>
                      {rec.verified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                          <CheckCircle weight="fill" className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0A1628]">{rec.title}</h3>
                    {rec.notes && (
                      <p className="text-sm text-[#475569] leading-relaxed">{rec.notes}</p>
                    )}
                    <div className="pt-1 flex items-center justify-between text-xs text-[#64748B]">
                      <span className="font-semibold">{rec.facility_name}</span>
                      <span>{new Date(rec.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ADD VERIFIED RECORD MODAL WITH LIVE ALLERGY CONFLICT CHECK */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1628]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[460px] bg-white rounded-[24px] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0A1628]">
                Log Verified Clinical Record
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {allergyConflict && (
              <div className="p-3.5 rounded-xl bg-red-50 border-2 border-red-300 flex items-start gap-2.5">
                <ShieldWarning
                  weight="fill"
                  className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                />
                <div className="text-xs">
                  <p className="font-bold text-red-800">
                    Allergy-Drug Conflict Detected!
                  </p>
                  <p className="text-red-700">
                    Patient is severely allergic to{" "}
                    <span className="font-bold">{allergyConflict}</span>. Review
                    before prescribing.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleAddRecord} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2">
                {(["prescription", "diagnosis", "lab"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setRecordType(t)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border transition-all ${
                      recordType === t
                        ? "bg-[#006EFF] border-[#006EFF] text-white"
                        : "bg-white border-[#CBD5E1] text-[#0A1628]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Title / Medication</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Artemether-Lumefantrine 80/480mg"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Clinical Notes / Dosage</label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Take twice daily for 3 days after meals."
                  className="w-full p-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-brand-gradient text-white text-sm font-bold disabled:opacity-60"
              >
                {submitting ? "Syncing to Patient Passport..." : "Save & Sync Record"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
