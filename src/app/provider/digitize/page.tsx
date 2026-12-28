"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Scan,
  CheckCircle,
  FileText,
  WarningCircle,
  Sparkle,
  FolderOpen,
  MagnifyingGlass,
  X,
  Plus,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { NHMIS_INDICATORS, NHMIS_SECTIONS } from "@/lib/nhmis/catalog";
import type { ServiceUnit } from "@/components/provider/EncounterLogger";

type RegisterType =
  | "ANC"
  | "DEL_PNC"
  | "IMM"
  | "IMCI"
  | "OPD"
  | "FP"
  | "MAL"
  | "HIV_TB"
  | "NCD"
  | "STI"
  | "NTD"
  | "LAB"
  | "RX"
  | "REF"
  | "MORT";

const REGISTER_TO_SERVICE_UNIT: Record<RegisterType, ServiceUnit> = {
  ANC: "anc",
  DEL_PNC: "delivery_pnc",
  IMM: "immunisation",
  IMCI: "child_health",
  OPD: "outpatient",
  FP: "family_planning",
  MAL: "malaria",
  HIV_TB: "hiv_tb",
  NCD: "ncd_hepatitis",
  STI: "sti",
  NTD: "ntd_special",
  LAB: "laboratory",
  RX: "pharmacy",
  REF: "referrals",
  MORT: "mortality",
};

const INDICATOR_OPTIONS = Object.values(NHMIS_INDICATORS);

type ExtractedRow = {
  patient_name: string;
  healthpad_id?: string;
  summary: string;
  visit_type?: "new" | "revisit";
  nhmis_section?: number;
  nhmis_indicators?: string[];
  confidence: number;
  needs_review: boolean;
  review_reason?: string;
};

type ExtractionRecord = {
  id: string;
  register_type: RegisterType;
  source_file_name: string;
  extracted_rows: ExtractedRow[];
  flagged_count: number;
  status: "pending_review" | "verified" | "rejected";
  patient_id?: string | null;
};

type LinkedPatient = {
  id: string;
  full_name: string;
  hp_id: string;
  phone_normalized: string | null;
};

export default function ProviderDigitizePage() {
  const supabase = useMemo(() => createClient(), []);

  const [registerType, setRegisterType] = useState<RegisterType>("ANC");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [logEncountersOnApprove, setLogEncountersOnApprove] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [auditWarning, setAuditWarning] = useState("");
  const [extraction, setExtraction] = useState<ExtractionRecord | null>(null);

  // Optional patient link state
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<LinkedPatient[]>([]);
  const [searchingPatient, setSearchingPatient] = useState(false);
  const [linkedPatient, setLinkedPatient] = useState<LinkedPatient | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Realtime sync: if another staff member approves/updates this sheet, reflect it live
  useEffect(() => {
    if (!extraction?.id) return;

    const channel = supabase
      .channel(`extraction-live-${extraction.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "register_extractions",
          filter: `id=eq.${extraction.id}`,
        },
        (payload) => {
          const updated = payload.new as Partial<ExtractionRecord>;
          setExtraction((prev) => {
            if (!prev || prev.id !== updated.id) return prev;
            return {
              ...prev,
              ...updated,
              extracted_rows: Array.isArray(updated.extracted_rows)
                ? updated.extracted_rows
                : prev.extracted_rows,
            };
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [extraction?.id, supabase]);

  async function handleSearchPatient() {
    const q = patientQuery.trim();
    if (!q) return;
    setSearchingPatient(true);
    setPatientResults([]);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: profile } = user
      ? await supabase
          .from("profiles")
          .select("facility_id")
          .eq("id", user.id)
          .maybeSingle()
      : { data: null };

    let query = supabase
      .from("patients")
      .select("id, full_name, hp_id, phone_normalized")
      .or(
        `full_name.ilike.%${q}%,hp_id.ilike.%${q}%,phone_normalized.ilike.%${q}%`
      )
      .limit(5);

    if (profile?.facility_id) {
      query = query.eq("facility_id", profile.facility_id);
    }

    const { data } = await query;
    setPatientResults((data as LinkedPatient[]) ?? []);
    setSearchingPatient(false);
  }

  async function handleExtract() {
    if (!file) return;
    setError("");
    setNotice("");
    setAuditWarning("");
    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("registerType", registerType);

      const res = await fetch("/api/provider/digitize", {
        method: "POST",
        body: formData,
      });

      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Could not read this photo.");
        return;
      }

      setExtraction(payload.extraction as ExtractionRecord);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network problem while reading the photo. Try again."
      );
    } finally {
      setExtracting(false);
    }
  }

  function updateRow(index: number, patch: Partial<ExtractedRow>) {
    if (!extraction) return;
    const nextRows = extraction.extracted_rows.map((row, idx) =>
      idx === index ? { ...row, ...patch } : row
    );
    const flaggedCount = nextRows.filter(
      (r) => r.needs_review || r.confidence < 0.8
    ).length;

    setExtraction({
      ...extraction,
      extracted_rows: nextRows,
      flagged_count: flaggedCount,
    });
  }

  function removeIndicator(rowIndex: number, code: string) {
    if (!extraction) return;
    const row = extraction.extracted_rows[rowIndex];
    const next = (row.nhmis_indicators ?? []).filter((k) => k !== code);
    updateRow(rowIndex, { nhmis_indicators: next });
  }

  function addIndicator(rowIndex: number, code: string) {
    if (!extraction || !code) return;
    const row = extraction.extracted_rows[rowIndex];
    const existing = row.nhmis_indicators ?? [];
    if (existing.includes(code)) return;
    const section = NHMIS_INDICATORS[code]?.section ?? row.nhmis_section;
    updateRow(rowIndex, {
      nhmis_indicators: [...existing, code],
      nhmis_section: section,
    });
  }

  async function handleApprove() {
    if (!extraction) return;
    setError("");
    setNotice("");
    setAuditWarning("");
    setApproving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: profile } = user
      ? await supabase
          .from("profiles")
          .select("facility_id")
          .eq("id", user.id)
          .maybeSingle()
      : { data: null };

    const facilityId = profile?.facility_id ?? null;

    const { error: updateError } = await supabase
      .from("register_extractions")
      .update({
        extracted_rows: extraction.extracted_rows,
        flagged_count: extraction.flagged_count,
        status: "verified",
        patient_id: linkedPatient?.id ?? null,
        verified_by: user?.id ?? null,
        verified_at: new Date().toISOString(),
      })
      .eq("id", extraction.id);

    if (updateError) {
      setApproving(false);
      setError(updateError.message);
      return;
    }

    // Bridge verified rows -> structured encounters (when linked to a patient)
    let loggedCount = 0;
    if (logEncountersOnApprove && linkedPatient && facilityId && user) {
      const serviceUnit =
        REGISTER_TO_SERVICE_UNIT[extraction.register_type] ?? "outpatient";

      // Check already-logged rows from this extraction to avoid double-counting
      const { data: existingEncs } = await supabase
        .from("encounters")
        .select("vitals_json")
        .eq("patient_id", linkedPatient.id)
        .eq("facility_id", facilityId);

      const alreadyLoggedKeys = new Set<string>();
      for (const e of existingEncs ?? []) {
        const vj = (e as { vitals_json?: { source_ref?: string } | null })
          .vitals_json;
        if (vj?.source_ref) alreadyLoggedKeys.add(vj.source_ref);
      }

      const toInsert = extraction.extracted_rows
        .map((row, idx) => {
          const sourceRef = `${extraction.id}:${idx}`;
          if (alreadyLoggedKeys.has(sourceRef)) return null;

          const indicators = row.nhmis_indicators ?? [];
          const sectionNum =
            row.nhmis_section ??
            (indicators[0] ? NHMIS_INDICATORS[indicators[0]]?.section : undefined);

          return {
            patient_id: linkedPatient.id,
            facility_id: facilityId,
            recorded_by: user.id,
            service_unit: serviceUnit,
            notes: row.summary || `Digitized from ${extraction.source_file_name}`,
            sync_status: "synced",
            vitals_json: {
              source: "digitized_register",
              source_ref: sourceRef,
              register_type: extraction.register_type,
              primary:
                indicators.length > 0
                  ? `${indicators.length} NHMIS indicator(s)`
                  : extraction.register_type,
            },
            nhmis_data: {
              visit_type: row.visit_type ?? "new",
              section_number: sectionNum ?? null,
              indicators,
              source: "digitized_register",
            },
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (toInsert.length > 0) {
        const { error: encErr } = await supabase
          .from("encounters")
          .insert(toInsert);
        if (encErr) {
          setAuditWarning(
            `Sheet approved, but encounters could not be logged: ${encErr.message}`
          );
        } else {
          loggedCount = toInsert.length;
        }
      }
    }

    if (user && facilityId) {
      const { error: auditError } = await supabase.from("audit_logs").insert({
        facility_id: facilityId,
        actor_id: user.id,
        action: "register.ocr_verified",
        entity_type: "register_extraction",
        entity_id: extraction.id,
        metadata: {
          register_type: extraction.register_type,
          rows_count: extraction.extracted_rows.length,
          linked_patient_id: linkedPatient?.id ?? null,
          encounters_logged: loggedCount,
        },
      });

      if (auditError) {
        console.warn("[HealthPad] audit_logs insert failed:", auditError.message);
        setAuditWarning(
          "Sheet approved, but the activity log could not be written."
        );
      }
    }

    setApproving(false);
    setExtraction({
      ...extraction,
      status: "verified",
      patient_id: linkedPatient?.id ?? null,
    });
    setNotice(
      loggedCount > 0
        ? `Sheet approved and ${loggedCount} visit(s) added to ${linkedPatient?.full_name}'s folder & DHIS2 counts.`
        : "Sheet approved and saved to Records Library."
    );
  }

  const isImage = file?.type.startsWith("image/");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Photo Register Check
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Snap any NHMIS register page, verify the AI-tagged rows side-by-side, and log them straight into patient folders and monthly DHIS2 counts.
          </p>
        </div>

        <Link
          href="/provider/records"
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628] hover:border-[#006EFF] hover:text-[#006EFF] transition-colors"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Records Library</span>
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
          <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle weight="fill" className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {auditWarning && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
          <WarningCircle className="w-4 h-4 shrink-0" />
          <span>{auditWarning}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-4">
        {/* Left: Paper Photo & Preview */}
        <section className="lg:col-span-5 rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Paper Page
            </span>
            <select
              value={registerType}
              onChange={(e) => setRegisterType(e.target.value as RegisterType)}
              className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] text-xs bg-white"
            >
              <option value="OPD">Outpatient (OPD)</option>
              <option value="ANC">ANC Book</option>
              <option value="DEL_PNC">Delivery &amp; PNC</option>
              <option value="IMM">Immunisation Tally</option>
              <option value="IMCI">Child Health / IMCI</option>
              <option value="FP">Family Planning</option>
              <option value="MAL">Malaria Register</option>
              <option value="HIV_TB">HIV / TB</option>
              <option value="NCD">NCD &amp; Hepatitis</option>
              <option value="STI">STI</option>
              <option value="NTD">NTD / Special</option>
              <option value="LAB">Laboratory</option>
              <option value="RX">Pharmacy</option>
              <option value="REF">Referrals</option>
              <option value="MORT">Mortality</option>
            </select>
          </div>

          <label className="flex flex-col items-center justify-center min-h-48 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#006EFF] cursor-pointer p-4 text-center transition-colors overflow-hidden">
            {previewUrl && isImage ? (
              <img
                src={previewUrl}
                alt="Register preview"
                className="max-h-56 w-auto rounded-lg object-contain"
              />
            ) : (
              <>
                <Scan className="w-7 h-7 text-[#006EFF] mb-2" />
                <p className="text-xs font-semibold text-[#0A1628]">
                  {file ? file.name : "Tap here to pick a photo or PDF"}
                </p>
                <p className="text-[11px] text-[#64748B] mt-1">
                  PNG, JPG, or PDF · You check every row before saving
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const selected = e.target.files?.[0] ?? null;
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setFile(selected);
                setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
                setExtraction(null);
                setError("");
                setNotice("");
                setAuditWarning("");
              }}
            />
          </label>

          <button
            type="button"
            disabled={!file || extracting}
            onClick={handleExtract}
            className="w-full h-10 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Sparkle className="w-4 h-4" />
            <span>{extracting ? "Reading photo..." : "Read Photo Rows"}</span>
          </button>
        </section>

        {/* Right: Check Rows Side-by-Side */}
        <section className="lg:col-span-7 rounded-xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#006EFF]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Check Photo Rows
                </span>
              </div>
              {extraction && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    extraction.status === "verified"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {extraction.status === "verified"
                    ? "Checked & Saved"
                    : `${extraction.flagged_count} To Check`}
                </span>
              )}
            </div>

            {!extraction ? (
              <div className="rounded-lg border border-[#E2E8F0] p-8 text-center text-xs text-[#64748B]">
                Add a photo of the register page and tap &quot;Read Photo Rows&quot; to check it here.
              </div>
            ) : extraction.extracted_rows.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] p-6 text-center text-xs text-[#64748B]">
                No rows were found. Try a brighter, clearer photo.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {extraction.extracted_rows.map((row, idx) => {
                  const indicators = row.nhmis_indicators ?? [];
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3.5 space-y-2 ${
                        row.needs_review || row.confidence < 0.8
                          ? "border-amber-300 bg-amber-50/40"
                          : "border-[#E2E8F0] bg-[#F8FAFC]/50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={row.patient_name}
                          onChange={(e) =>
                            updateRow(idx, { patient_name: e.target.value })
                          }
                          placeholder="Patient name"
                          className="h-8 px-2.5 rounded border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628] flex-1 min-w-[160px]"
                        />
                        <select
                          value={row.visit_type ?? "new"}
                          onChange={(e) =>
                            updateRow(idx, {
                              visit_type: e.target.value as "new" | "revisit",
                            })
                          }
                          className="h-8 px-2 rounded border border-[#CBD5E1] bg-white text-[11px] font-semibold text-[#0A1628]"
                        >
                          <option value="new">New</option>
                          <option value="revisit">Revisit</option>
                        </select>
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569]">
                          <input
                            type="checkbox"
                            checked={!row.needs_review && row.confidence >= 0.8}
                            onChange={(e) =>
                              updateRow(idx, {
                                needs_review: !e.target.checked,
                                ...(e.target.checked
                                  ? { confidence: Math.max(row.confidence, 0.85) }
                                  : {}),
                              })
                            }
                          />
                          <span>Row OK</span>
                        </label>
                      </div>

                      <input
                        type="text"
                        value={row.summary}
                        onChange={(e) =>
                          updateRow(idx, { summary: e.target.value })
                        }
                        placeholder="Visit, vaccine, or note"
                        className="w-full h-8 px-2.5 rounded border border-[#CBD5E1] bg-white text-xs text-[#0A1628]"
                      />

                      {/* NHMIS Indicator Tags */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.nhmis_section && (
                          <span className="px-2 py-0.5 rounded bg-[#0A1628] text-white text-[10px] font-mono">
                            S{row.nhmis_section}
                          </span>
                        )}
                        {indicators.map((code) => (
                          <span
                            key={code}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#006EFF] text-[10px] font-mono"
                          >
                            {code}
                            <button
                              type="button"
                              onClick={() => removeIndicator(idx, code)}
                              className="hover:text-red-600"
                              aria-label={`Remove ${code}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                        <div className="inline-flex items-center gap-1">
                          <Plus className="w-3 h-3 text-[#64748B]" />
                          <select
                            value=""
                            onChange={(e) => addIndicator(idx, e.target.value)}
                            className="h-6 px-1.5 rounded border border-[#CBD5E1] bg-white text-[10px] text-[#475569]"
                          >
                            <option value="">Add tag...</option>
                            {INDICATOR_OPTIONS.map((ind) => (
                              <option key={ind.key} value={ind.key}>
                                S{ind.section}: {ind.key} —{" "}
                                {NHMIS_SECTIONS[ind.section].shortTitle}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {row.review_reason && (
                        <p className="text-[11px] text-amber-800">
                          Check: {row.review_reason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Optional: Link entire upload to a single patient */}
            {extraction && (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                <p className="text-xs font-semibold text-[#0A1628]">
                  Link to a patient (optional)
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Pick a patient to attach this sheet to their folder and auto-log verified rows as visits in DHIS2 counts.
                </p>

                {linkedPatient ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs">
                      <div>
                        <span className="font-semibold text-[#0A1628]">
                          {linkedPatient.full_name}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#006EFF]">
                          {linkedPatient.hp_id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLinkedPatient(null)}
                        className="text-[#64748B] hover:text-red-600"
                        aria-label="Remove linked patient"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-2 text-[11px] text-[#475569]">
                      <input
                        type="checkbox"
                        checked={logEncountersOnApprove}
                        onChange={(e) =>
                          setLogEncountersOnApprove(e.target.checked)
                        }
                      />
                      <span>
                        Also log verified rows as encounters (deduplicated against this sheet)
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <MagnifyingGlass className="w-4 h-4 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={patientQuery}
                          onChange={(e) => setPatientQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleSearchPatient();
                            }
                          }}
                          placeholder="Search name, phone, or HP-XXXX-NG"
                          className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#CBD5E1] text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSearchPatient()}
                        disabled={searchingPatient}
                        className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A1628] hover:border-[#006EFF]"
                      >
                        {searchingPatient ? "..." : "Find"}
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[11px] text-[#64748B]">
                        Patient not registered yet?
                      </span>
                      <Link
                        href={`/provider/patients/new${
                          patientQuery.trim()
                            ? `?q=${encodeURIComponent(patientQuery.trim())}`
                            : ""
                        }`}
                        className="text-[11px] font-semibold text-[#006EFF] hover:underline"
                      >
                        + Create New Patient ID
                      </Link>
                    </div>

                    {patientResults.length > 0 && (
                      <div className="rounded-lg border border-[#E2E8F0] divide-y divide-[#E2E8F0] bg-[#F8FAFC]">
                        {patientResults.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setLinkedPatient(p);
                              setPatientResults([]);
                              setPatientQuery("");
                            }}
                            className="w-full px-3 py-2 text-left text-xs hover:bg-[#EFF6FF] flex items-center justify-between"
                          >
                            <span className="font-medium text-[#0A1628]">
                              {p.full_name}
                            </span>
                            <span className="font-mono text-[11px] text-[#006EFF]">
                              {p.hp_id}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={
              !extraction ||
              approving ||
              extraction.status === "verified" ||
              extraction.flagged_count > 0
            }
            onClick={() => void handleApprove()}
            className="w-full h-10 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>
              {extraction?.status === "verified"
                ? "Approved & Saved"
                : extraction && extraction.flagged_count > 0
                  ? `Tick ${extraction.flagged_count} Row(s) First`
                  : approving
                    ? "Saving..."
                    : linkedPatient && logEncountersOnApprove
                      ? "Approve & Log Visits"
                      : "Approve & Save Sheet"}
            </span>
          </button>
        </section>
      </div>
    </div>
  );
}
