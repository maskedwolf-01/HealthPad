"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  CheckCircle,
  WarningCircle,
  CloudSlash,
  ShieldWarning,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { enqueueMutation } from "@/lib/offline/queue";

export type ServiceUnit =
  | "anc"
  | "family_planning"
  | "immunisation"
  | "outpatient";

export type EncounterRecord = {
  id: string;
  service_unit: ServiceUnit;
  notes: string | null;
  vitals_json?: Record<string, unknown> | null;
  sync_status?: "queued" | "synced";
  created_at: string;
  queued_offline?: boolean;
};

type Props = {
  patientId: string;
  facilityId: string | null;
  facilityCode?: string | null;
  defaultService?: ServiceUnit;
  knownAllergies?: string[];
  onCreated: (encounter: EncounterRecord) => void;
};

const SERVICE_OPTIONS: Array<{ value: ServiceUnit; label: string }> = [
  { value: "anc", label: "ANC" },
  { value: "family_planning", label: "FP" },
  { value: "immunisation", label: "IMM" },
  { value: "outpatient", label: "OPD" },
];

const SERVICE_FIELDS: Record<
  ServiceUnit,
  {
    primaryLabel: string;
    primaryPlaceholder: string;
    secondaryLabel: string;
    secondaryPlaceholder: string;
    notesPlaceholder: string;
  }
> = {
  anc: {
    primaryLabel: "Weeks Pregnant / Visit #",
    primaryPlaceholder: "e.g. 24 weeks · ANC 2",
    secondaryLabel: "BP / Check Note",
    secondaryPlaceholder: "e.g. 118/74 mmHg · Normal",
    notesPlaceholder: "Heartbeat, iron/folate given, next visit...",
  },
  family_planning: {
    primaryLabel: "Method Given",
    primaryPlaceholder: "e.g. DMPA-SC / Implant",
    secondaryLabel: "Talked Through & Reactions",
    secondaryPlaceholder: "e.g. Explained options, no complaints",
    notesPlaceholder: "Next return date, packs given...",
  },
  immunisation: {
    primaryLabel: "Vaccine / Dose",
    primaryPlaceholder: "e.g. Penta 3 / Measles 1",
    secondaryLabel: "Spot / Batch",
    secondaryPlaceholder: "e.g. Left thigh · Batch B-409",
    notesPlaceholder: "Reaction check, next vaccine date...",
  },
  outpatient: {
    primaryLabel: "Main Complaint",
    primaryPlaceholder: "e.g. Fever, 2 days",
    secondaryLabel: "Vitals / Sent Elsewhere",
    secondaryPlaceholder: "e.g. Normal oxygen · Treated here",
    notesPlaceholder: "Short notes, drugs given, return date...",
  },
};

function isNetworkFailure(message?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("offline") ||
    lower.includes("load failed")
  );
}

export default function EncounterLogger({
  patientId,
  facilityId,
  facilityCode,
  defaultService = "outpatient",
  knownAllergies = [],
  onCreated,
}: Props) {
  const supabase = useMemo(() => createClient(), []);

  const [open, setOpen] = useState(false);
  const [serviceUnit, setServiceUnit] = useState<ServiceUnit>(defaultService);
  const [primaryValue, setPrimaryValue] = useState("");
  const [secondaryValue, setSecondaryValue] = useState("");
  const [notes, setNotes] = useState("");
  const [allergyNote, setAllergyNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [auditWarning, setAuditWarning] = useState("");
  const [savedStatus, setSavedStatus] = useState<"none" | "synced" | "queued">("none");

  const meta = SERVICE_FIELDS[serviceUnit];

  const allergyConflict = useMemo(() => {
    const combined = `${primaryValue} ${secondaryValue} ${notes}`.toLowerCase();
    for (const allergy of knownAllergies) {
      const term = allergy.trim().toLowerCase();
      if (!term) continue;
      if (combined.includes(term)) return allergy;
      if (
        term.includes("penicillin") &&
        (combined.includes("amoxicillin") || combined.includes("ampicillin"))
      ) {
        return `${allergy} (beta-lactam cross-reactivity)`;
      }
    }
    return null;
  }, [knownAllergies, notes, primaryValue, secondaryValue]);

  function resetForm() {
    setPrimaryValue("");
    setSecondaryValue("");
    setNotes("");
    setAllergyNote("");
    setFollowUpDate("");
    setOpen(false);
  }

  async function resolveFacilityCode(userId: string): Promise<string | null> {
    if (facilityCode) return facilityCode;
    const { data: profile } = await supabase
      .from("profiles")
      .select("facility_code")
      .eq("id", userId)
      .maybeSingle();
    return (profile as { facility_code?: string | null } | null)?.facility_code ?? null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAuditWarning("");
    setSavedStatus("none");

    if (!facilityId) {
      setError("Clinic info is missing. Refresh the page.");
      return;
    }

    setSaving(true);

    const vitalsJson = {
      primary: primaryValue.trim() || null,
      secondary: secondaryValue.trim() || null,
      allergies_reported: allergyNote.trim() || null,
      follow_up_date: followUpDate || null,
    };

    const summaryNotes =
      notes.trim() ||
      [primaryValue.trim(), secondaryValue.trim()].filter(Boolean).join(" · ") ||
      `${serviceUnit.toUpperCase()} visit saved.`;

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    const clientMutationId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    if (isOffline) {
      const createdAt = new Date().toISOString();
      const queuedPayload = {
        facility_id: facilityId,
        facility_code: facilityCode ?? "DEFAULT",
        patient_id: patientId,
        service_unit: serviceUnit,
        notes: summaryNotes,
        vitals_json: vitalsJson,
        sync_status: "queued",
        client_mutation_id: clientMutationId,
        created_at: createdAt,
      };
      const queued = enqueueMutation("encounters", queuedPayload);

      onCreated({
        id: queued.id,
        service_unit: serviceUnit,
        notes: summaryNotes,
        vitals_json: vitalsJson,
        sync_status: "queued",
        created_at: createdAt,
        queued_offline: true,
      });

      setSaving(false);
      setSavedStatus("queued");
      resetForm();
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Your sign-in timed out. Please sign in again.");
      setSaving(false);
      return;
    }

    const resolvedCode = await resolveFacilityCode(user.id);
    if (!resolvedCode) {
      setError("Clinic code is missing on your profile. Contact your clinic head.");
      setSaving(false);
      return;
    }

    const insertPayload = {
      facility_id: facilityId,
      facility_code: resolvedCode,
      patient_id: patientId,
      service_unit: serviceUnit,
      notes: summaryNotes,
      vitals_json: vitalsJson,
      verified_by: user.id,
      verified_at: new Date().toISOString(),
      sync_status: "synced",
      client_mutation_id: clientMutationId,
    };

    const { data, error: insertError } = await supabase
      .from("encounters")
      .insert(insertPayload)
      .select("id, service_unit, notes, vitals_json, sync_status, created_at")
      .single();

    if (insertError || !data) {
      if (isNetworkFailure(insertError?.message)) {
        const createdAt = new Date().toISOString();
        const queued = enqueueMutation("encounters", {
          ...insertPayload,
          sync_status: "queued",
          created_at: createdAt,
        });
        onCreated({
          id: queued.id,
          service_unit: serviceUnit,
          notes: summaryNotes,
          vitals_json: vitalsJson,
          sync_status: "queued",
          created_at: createdAt,
          queued_offline: true,
        });
        setSaving(false);
        setSavedStatus("queued");
        resetForm();
        return;
      }

      setError(insertError?.message || "Could not save this visit.");
      setSaving(false);
      return;
    }

    const { error: auditError } = await supabase.from("audit_logs").insert({
      facility_id: facilityId,
      actor_id: user.id,
      action: "encounter.created",
      entity_type: "encounter",
      entity_id: data.id,
      metadata: { patient_id: patientId, service_unit: serviceUnit },
    });

    if (auditError) {
      console.warn("[HealthPad] audit_logs insert failed:", auditError.message);
      setAuditWarning("Visit saved, but the activity log could not be written.");
    }

    setSaving(false);
    onCreated(data as EncounterRecord);
    setSavedStatus("synced");
    resetForm();
  }

  const activeBadge =
    SERVICE_OPTIONS.find((opt) => opt.value === serviceUnit)?.label ?? "OPD";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {savedStatus === "synced" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle weight="fill" className="w-4 h-4" />
            Visit added to folder
          </span>
        ) : savedStatus === "queued" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
            <CloudSlash className="w-4 h-4" />
            No internet: saved on this device and will sync later
          </span>
        ) : (
          <span className="text-xs text-[#64748B]">
            Add an ANC, Family Planning, Immunisation, or OPD visit to this folder.
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            setSavedStatus("none");
            setError("");
            setAuditWarning("");
            setOpen((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC]"
        >
          <Plus weight="bold" className="w-3.5 h-3.5" />
          <span>{open ? "Close" : "Add Visit"}</span>
        </button>
      </div>

      {auditWarning && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
          <WarningCircle className="w-4 h-4 shrink-0" />
          <span>{auditWarning}</span>
        </div>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white border border-[#E2E8F0] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              New Visit
            </span>

            <div className="flex flex-wrap gap-1.5">
              {SERVICE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setServiceUnit(opt.value)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                    serviceUnit === opt.value
                      ? "bg-[#0A1628] text-white border-[#0A1628]"
                      : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {allergyConflict && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-xs text-red-800 flex items-start gap-2">
              <ShieldWarning weight="fill" className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>
                Prior note mentions allergy to <strong>{allergyConflict}</strong>. Confirm verbally before prescribing.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                {meta.primaryLabel}
              </label>
              <input
                type="text"
                value={primaryValue}
                onChange={(e) => setPrimaryValue(e.target.value)}
                placeholder={meta.primaryPlaceholder}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                {meta.secondaryLabel}
              </label>
              <input
                type="text"
                value={secondaryValue}
                onChange={(e) => setSecondaryValue(e.target.value)}
                placeholder={meta.secondaryPlaceholder}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={meta.notesPlaceholder}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Next Visit Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">
              Reported Allergy / Reaction (optional)
            </label>
            <input
              type="text"
              value={allergyNote}
              onChange={(e) => setAllergyNote(e.target.value)}
              placeholder="e.g. None reported today, or Penicillin"
              className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60"
            >
              {saving ? "Saving..." : `Save ${activeBadge} Visit`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
