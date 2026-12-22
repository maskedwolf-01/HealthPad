"use client";

import React, { useMemo, useState } from "react";
import { Plus, CheckCircle, WarningCircle, CloudSlash } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { enqueueMutation } from "@/lib/offline/queue";

export type ServiceType = "ANC" | "FP" | "IMM" | "OPD";

export type EncounterRecord = {
  id: string;
  service_type: ServiceType;
  notes: string | null;
  structured_data?: Record<string, unknown> | null;
  recorded_at: string;
  queued_offline?: boolean;
};

type Props = {
  patientId: string;
  facilityId: string | null;
  defaultService?: ServiceType;
  onCreated: (encounter: EncounterRecord) => void;
};

const SERVICE_FIELDS: Record<
  ServiceType,
  {
    primaryLabel: string;
    primaryPlaceholder: string;
    secondaryLabel: string;
    secondaryPlaceholder: string;
    notesPlaceholder: string;
  }
> = {
  ANC: {
    primaryLabel: "Gestational Age / Visit #",
    primaryPlaceholder: "e.g. 24 weeks · ANC 2",
    secondaryLabel: "BP / Risk Flag",
    secondaryPlaceholder: "e.g. 118/74 mmHg · Low risk",
    notesPlaceholder: "Fetal heart rate, iron/folate issued, return date...",
  },
  FP: {
    primaryLabel: "Method / Regimen",
    primaryPlaceholder: "e.g. DMPA-SC / Implant",
    secondaryLabel: "Counselling & Side Effects",
    secondaryPlaceholder: "e.g. Informed consent logged, no complaints",
    notesPlaceholder: "Next appointment date, supply quantity...",
  },
  IMM: {
    primaryLabel: "Vaccine / Dose",
    primaryPlaceholder: "e.g. Penta 3 / Measles 1",
    secondaryLabel: "Batch / Site",
    secondaryPlaceholder: "e.g. Left thigh · Batch B-409",
    notesPlaceholder: "AEFI check, next schedule milestone...",
  },
  OPD: {
    primaryLabel: "Presenting Complaint / Triage",
    primaryPlaceholder: "e.g. Fever 38.1°C, 2 days",
    secondaryLabel: "Vitals / Referral",
    secondaryPlaceholder: "e.g. SpO2 98% · Treated at PHCC",
    notesPlaceholder: "Summary notes, medication dispensed, follow-up...",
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
  defaultService = "OPD",
  onCreated,
}: Props) {
  const supabase = useMemo(() => createClient(), []);

  const [open, setOpen] = useState(false);
  const [serviceType, setServiceType] = useState<ServiceType>(defaultService);
  const [primaryValue, setPrimaryValue] = useState("");
  const [secondaryValue, setSecondaryValue] = useState("");
  const [notes, setNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [auditWarning, setAuditWarning] = useState("");
  const [savedStatus, setSavedStatus] = useState<"none" | "synced" | "queued">("none");

  const meta = SERVICE_FIELDS[serviceType];

  function resetForm() {
    setPrimaryValue("");
    setSecondaryValue("");
    setNotes("");
    setFollowUpDate("");
    setOpen(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAuditWarning("");
    setSavedStatus("none");

    if (!facilityId) {
      setError("Facility context is missing. Reload the workspace.");
      return;
    }

    setSaving(true);

    const structuredData = {
      primary: primaryValue.trim() || null,
      secondary: secondaryValue.trim() || null,
      follow_up_date: followUpDate || null,
    };

    const summaryNotes =
      notes.trim() ||
      [primaryValue.trim(), secondaryValue.trim()].filter(Boolean).join(" · ") ||
      `${serviceType} encounter recorded.`;

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    if (isOffline) {
      const recordedAt = new Date().toISOString();
      const queuedPayload = {
        facility_id: facilityId,
        patient_id: patientId,
        service_type: serviceType,
        notes: summaryNotes,
        structured_data: structuredData,
        recorded_at: recordedAt,
      };
      const queued = enqueueMutation("encounters", queuedPayload);

      onCreated({
        id: queued.id,
        service_type: serviceType,
        notes: summaryNotes,
        structured_data: structuredData,
        recorded_at: recordedAt,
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
      setError("Session expired. Sign in again.");
      setSaving(false);
      return;
    }

    const insertPayload = {
      facility_id: facilityId,
      patient_id: patientId,
      service_type: serviceType,
      notes: summaryNotes,
      structured_data: structuredData,
      recorded_by: user.id,
    };

    const { data, error: insertError } = await supabase
      .from("encounters")
      .insert(insertPayload)
      .select("id, service_type, notes, structured_data, recorded_at")
      .single();

    if (insertError || !data) {
      if (isNetworkFailure(insertError?.message)) {
        const recordedAt = new Date().toISOString();
        const queued = enqueueMutation("encounters", {
          ...insertPayload,
          recorded_at: recordedAt,
        });
        onCreated({
          id: queued.id,
          service_type: serviceType,
          notes: summaryNotes,
          structured_data: structuredData,
          recorded_at: recordedAt,
          queued_offline: true,
        });
        setSaving(false);
        setSavedStatus("queued");
        resetForm();
        return;
      }

      setError(insertError?.message || "Could not save encounter.");
      setSaving(false);
      return;
    }

    const { error: auditError } = await supabase.from("audit_logs").insert({
      facility_id: facilityId,
      actor_id: user.id,
      action: "encounter.created",
      entity_type: "encounter",
      entity_id: data.id,
      metadata: { patient_id: patientId, service_type: serviceType },
    });

    if (auditError) {
      console.warn("[HealthPad] audit_logs insert failed:", auditError.message);
      setAuditWarning("Visit saved, but NDPA audit log write was rejected.");
    }

    setSaving(false);
    onCreated(data as EncounterRecord);
    setSavedStatus("synced");
    resetForm();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {savedStatus === "synced" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle weight="fill" className="w-4 h-4" />
            Visit added to unified timeline
          </span>
        ) : savedStatus === "queued" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
            <CloudSlash className="w-4 h-4" />
            Offline: visit queued locally and will sync on reconnect
          </span>
        ) : (
          <span className="text-xs text-[#64748B]">
            Log ANC, Family Planning, Immunisation, or OPD visits directly to this chart.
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
          <span>{open ? "Close Form" : "Log Visit"}</span>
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
              New Clinical Encounter
            </span>

            <div className="flex flex-wrap gap-1.5">
              {(["ANC", "FP", "IMM", "OPD"] as ServiceType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setServiceType(type)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                    serviceType === type
                      ? "bg-[#0A1628] text-white border-[#0A1628]"
                      : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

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
                Encounter Notes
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
                Follow-Up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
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
              {saving ? "Saving..." : `Save ${serviceType} Visit`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
