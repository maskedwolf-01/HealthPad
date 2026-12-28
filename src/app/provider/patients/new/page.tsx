"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  UserPlus,
  CheckCircle,
  WarningCircle,
  ArrowRight,
  ShieldWarning,
  Copy,
  Check,
  Camera,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import {
  scoreDuplicateCandidates,
  type DuplicateHit,
  type PatientCandidate,
} from "@/lib/patients/duplicateCheck";

type EnrichedDuplicateHit = DuplicateHit & {
  aiFlagged?: boolean;
  aiReason?: string;
};

function generateHpId() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `HP-${num}-NG`;
}

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("234") && digits.length >= 13) {
    return `+${digits}`;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return `+234${digits.slice(1)}`;
  }
  return digits;
}

function normalizeNameTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 || /^[a-z]$/.test(t));
}

function scoreNameOrderAndReordering(
  inputName: string,
  candidateName: string
): { bonus: number; reason?: string } {
  const aTokens = normalizeNameTokens(inputName);
  const bTokens = normalizeNameTokens(candidateName);
  if (aTokens.length < 2 || bTokens.length < 2) return { bonus: 0 };

  const aSorted = [...aTokens].sort().join(" ");
  const bSorted = [...bTokens].sort().join(" ");
  if (aSorted === bSorted && aTokens.join(" ") !== bTokens.join(" ")) {
    return { bonus: 35, reason: "Name order swapped (e.g. surname first)" };
  }

  const aSet = new Set(aTokens.filter((t) => t.length > 1));
  const bSet = new Set(bTokens.filter((t) => t.length > 1));
  const overlap = [...aSet].filter((t) => bSet.has(t)).length;
  if (overlap >= 2) {
    return { bonus: 25, reason: "Matching name parts in different order" };
  }

  // Initial + surname check (e.g. "F. Adeyemi" vs "Folake Adeyemi")
  const aLast = aTokens[aTokens.length - 1];
  const bLast = bTokens[bTokens.length - 1];
  const aFirstInit = aTokens[0]?.[0];
  const bFirstInit = bTokens[0]?.[0];
  if (aLast && bLast && aLast === bLast && aFirstInit === bFirstInit) {
    return { bonus: 20, reason: "Initial + surname match" };
  }

  return { bonus: 0 };
}

type OcrIntakeResponse = {
  full_name?: string;
  phone?: string;
  sex?: "F" | "M";
  date_of_birth?: string;
  allergies?: string[];
  ward_address?: string;
  low_confidence_fields?: string[];
  error?: string;
};

function NewPatientForm() {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [facilityCode, setFacilityCode] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState(searchParams.get("q") || "");
  const [sex, setSex] = useState<"F" | "M">("F");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [allergiesInput, setAllergiesInput] = useState("");
  const [wardAddress, setWardAddress] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);

  // OCR-assisted intake state
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [extractingOcr, setExtractingOcr] = useState(false);
  const [ocrUsed, setOcrUsed] = useState(false);
  const [ocrConfirmed, setOcrConfirmed] = useState(false);
  const [lowConfidenceFields, setLowConfidenceFields] = useState<string[]>([]);
  const [ocrNotice, setOcrNotice] = useState("");

  const [duplicates, setDuplicates] = useState<EnrichedDuplicateHit[]>([]);
  const [overrideConfirmed, setOverrideConfirmed] = useState(false);
  const [checkingDupes, setCheckingDupes] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [codeWarning, setCodeWarning] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [createdFolder, setCreatedFolder] = useState<{
    id: string;
    hpId: string;
    activationCode?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_id, facility_code")
        .eq("id", user.id)
        .maybeSingle();
      if (!active || !profile?.facility_id) return;
      setFacilityId(profile.facility_id);
      setFacilityCode(profile.facility_code ?? null);
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  function clearOcrFile() {
    if (ocrPreviewUrl) {
      URL.revokeObjectURL(ocrPreviewUrl);
    }
    setOcrFile(null);
    setOcrPreviewUrl(null);
    setOcrNotice("");
  }

  function handleOcrFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (ocrPreviewUrl) {
      URL.revokeObjectURL(ocrPreviewUrl);
    }
    setOcrNotice("");
    setError("");
    if (!file) {
      setOcrFile(null);
      setOcrPreviewUrl(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, or WebP) of the cover sheet.");
      setOcrFile(null);
      setOcrPreviewUrl(null);
      return;
    }
    setOcrFile(file);
    setOcrPreviewUrl(URL.createObjectURL(file));
  }

  async function runAiDuplicateAssist(
    input: { fullName: string; phone?: string; dateOfBirth?: string },
    candidates: PatientCandidate[],
    baseHits: EnrichedDuplicateHit[]
  ): Promise<EnrichedDuplicateHit[]> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return baseHits;
    }
    if (!input.fullName.trim() || candidates.length === 0) {
      return baseHits;
    }

    try {
      const res = await fetch("/api/provider/patients/duplicate-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incoming: input,
          candidates: candidates.slice(0, 25),
        }),
      });
      if (!res.ok) return baseHits;

      const payload = (await res.json().catch(() => ({}))) as {
        matches?: Array<{
          candidate_id: string;
          is_likely_duplicate: boolean;
          reason?: string;
        }>;
      };
      if (!Array.isArray(payload.matches) || payload.matches.length === 0) {
        return baseHits;
      }

      const aiMap = new Map(
        payload.matches
          .filter((m) => m.is_likely_duplicate)
          .map((m) => [m.candidate_id, m.reason || "AI flagged possible match"])
      );

      const hitById = new Map(baseHits.map((h) => [h.patient.id, { ...h }]));
      for (const candidate of candidates) {
        const aiReason = aiMap.get(candidate.id);
        if (!aiReason) continue;
        const existing = hitById.get(candidate.id);
        if (existing) {
          existing.aiFlagged = true;
          existing.aiReason = aiReason;
          existing.score = Math.max(existing.score, 75);
        } else {
          hitById.set(candidate.id, {
            patient: candidate,
            score: 72,
            reasons: [aiReason],
            aiFlagged: true,
            aiReason,
          });
        }
      }

      return [...hitById.values()].sort((a, b) => b.score - a.score).slice(0, 6);
    } catch {
      return baseHits;
    }
  }

  async function findDuplicates(
    targetFacilityId: string,
    overrideValues?: { fullName?: string; phone?: string; dateOfBirth?: string },
    options?: { useAi?: boolean; silent?: boolean }
  ): Promise<EnrichedDuplicateHit[]> {
    const targetName = (overrideValues?.fullName ?? fullName).trim();
    const targetPhone = (overrideValues?.phone ?? phone).trim();
    const targetDob = overrideValues?.dateOfBirth ?? dateOfBirth;

    const normalizedTargetPhone = normalizePhone(targetPhone) ?? targetPhone;
    if (targetName.length < 2 && !normalizedTargetPhone) {
      if (!options?.silent) setDuplicates([]);
      return [];
    }

    setCheckingDupes(true);
    const { data } = await supabase
      .from("patients")
      .select("id, hp_id, full_name, phone_normalized, sex, date_of_birth")
      .eq("facility_id", targetFacilityId)
      .limit(200);
    setCheckingDupes(false);

    const candidates: PatientCandidate[] = (
      (data ?? []) as Array<{
        id: string;
        hp_id?: string | null;
        full_name?: string | null;
        phone_normalized?: string | null;
        sex?: string | null;
        date_of_birth?: string | null;
      }>
    ).map((row) => ({
      id: row.id,
      healthpad_id: row.hp_id ?? undefined,
      full_name: row.full_name ?? undefined,
      phone: row.phone_normalized ?? undefined,
      sex: row.sex ?? undefined,
      date_of_birth: row.date_of_birth ?? undefined,
    }));

    const baseHits = scoreDuplicateCandidates(
      {
        fullName: targetName,
        phone: normalizedTargetPhone || undefined,
        dateOfBirth: targetDob || undefined,
      },
      candidates
    );

    const hitById = new Map<string, EnrichedDuplicateHit>(
      baseHits.map((h) => [h.patient.id, { ...h }])
    );

    // Order-insensitive Nigerian name check (catches "Surname Firstname" flips)
    for (const candidate of candidates) {
      if (!candidate.full_name || !targetName) continue;
      const { bonus, reason } = scoreNameOrderAndReordering(
        targetName,
        candidate.full_name
      );
      if (bonus > 0 && reason) {
        const existing = hitById.get(candidate.id);
        if (existing) {
          existing.score = Math.min(99, Math.max(existing.score, 60 + bonus));
          if (!existing.reasons.includes(reason)) {
            existing.reasons = [...existing.reasons, reason];
          }
        } else {
          hitById.set(candidate.id, {
            patient: candidate,
            score: Math.min(95, 45 + bonus),
            reasons: [reason],
          });
        }
      }
    }

    let mergedHits = [...hitById.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    if (options?.useAi) {
      mergedHits = await runAiDuplicateAssist(
        {
          fullName: targetName,
          phone: normalizedTargetPhone || undefined,
          dateOfBirth: targetDob || undefined,
        },
        candidates,
        mergedHits
      );
    }

    setDuplicates(mergedHits);
    return mergedHits;
  }

  // Early duplicate check as staff types name, phone, or DOB (debounced)
  useEffect(() => {
    if (!facilityId) return;
    const trimmedName = fullName.trim();
    const digitsPhone = phone.replace(/\D/g, "");
    if (trimmedName.length < 3 && digitsPhone.length < 7) {
      setDuplicates([]);
      return;
    }

    const timer = window.setTimeout(() => {
      void findDuplicates(
        facilityId,
        { fullName: trimmedName, phone, dateOfBirth },
        { useAi: false, silent: true }
      );
    }, 350);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilityId, fullName, phone, dateOfBirth]);

  async function handleExtractCoverSheet() {
    if (!ocrFile) return;
    setError("");
    setOcrNotice("");
    setOverrideConfirmed(false);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError(
        "You appear to be offline. Enter patient details manually for now, or wait for connectivity to run OCR extraction."
      );
      return;
    }

    setExtractingOcr(true);
    try {
      const formData = new FormData();
      formData.append("file", ocrFile);

      const res = await fetch("/api/provider/patients/ocr-intake", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json().catch(() => ({}))) as OcrIntakeResponse;

      if (!res.ok) {
        setError(payload.error || "Could not read the cover sheet.");
        return;
      }

      const nextName = payload.full_name ?? fullName;
      const nextPhone = payload.phone ?? phone;
      const nextDob = payload.date_of_birth ?? dateOfBirth;

      if (payload.full_name) setFullName(payload.full_name);
      if (payload.phone) setPhone(payload.phone);
      if (payload.sex === "F" || payload.sex === "M") setSex(payload.sex);
      if (payload.date_of_birth) setDateOfBirth(payload.date_of_birth);
      if (payload.allergies?.length) {
        setAllergiesInput(payload.allergies.join(", "));
      }
      if (payload.ward_address) setWardAddress(payload.ward_address);

      setLowConfidenceFields(payload.low_confidence_fields ?? []);
      setOcrUsed(true);
      setOcrConfirmed(false);
      setOcrNotice(
        "Fields extracted from the cover sheet. Please double-check every field against the physical card before saving."
      );

      if (facilityId && (nextName.trim() || nextPhone.trim())) {
        await findDuplicates(
          facilityId,
          { fullName: nextName, phone: nextPhone, dateOfBirth: nextDob },
          { useAi: true }
        );
      }
    } catch {
      setError(
        "Network error while extracting details. You can still enter the patient details manually."
      );
    } finally {
      setExtractingOcr(false);
    }
  }

  async function issueActivationCode(patientId: string): Promise<string | undefined> {
    try {
      const res = await fetch("/api/provider/patients/activation-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patientId }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        activation_code?: string;
        error?: string;
      };
      if (!res.ok || !payload.activation_code) {
        setCodeWarning(
          payload.error ||
            "Folder saved, but the one-time portal code could not be issued yet."
        );
        return undefined;
      }
      return payload.activation_code;
    } catch {
      setCodeWarning(
        "Folder saved, but the one-time portal code could not be issued right now."
      );
      return undefined;
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard may be blocked on non-HTTPS or mobile webviews
    }
  }

  function fieldBorderClass(fieldKey: string) {
    return lowConfidenceFields.includes(fieldKey)
      ? "border-amber-400 bg-amber-50/40 focus:border-amber-500"
      : "border-[#CBD5E1] focus:border-[#006EFF]";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCodeWarning("");
    setCopiedCode(false);
    setCreatedFolder(null);

    if (!fullName.trim()) {
      setError("Please enter the patient's full name.");
      return;
    }
    if (ocrUsed && !ocrConfirmed) {
      setError(
        "Please tick the OCR verification box confirming you checked the extracted details against the physical card."
      );
      return;
    }
    if (!consentGiven) {
      setError("Please tick the permission box before saving this folder.");
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Your sign-in timed out. Please sign in again.");
      setSubmitting(false);
      return;
    }

    const activeFacilityId = facilityId;
    const activeFacilityCode = facilityCode;
    if (!activeFacilityId) {
      setError("Your account is not linked to a clinic yet.");
      setSubmitting(false);
      return;
    }

    if (!overrideConfirmed) {
      const hits = await findDuplicates(activeFacilityId, undefined, {
        useAi: true,
      });
      if (hits.length > 0) {
        setSubmitting(false);
        setError(
          "We found possible old folders for this person. Open one above, or tick the box below to make a new ID."
        );
        return;
      }
    }

    const hpId = generateHpId();
    const normalizedPhone = normalizePhone(phone);
    const allergies = allergiesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { data: created, error: insertError } = await supabase
      .from("patients")
      .insert({
        facility_id: activeFacilityId,
        facility_code: activeFacilityCode ?? null,
        hp_id: hpId,
        full_name: fullName.trim(),
        phone_normalized: normalizedPhone,
        sex,
        date_of_birth: dateOfBirth || null,
        allergies,
        ward_address: wardAddress.trim() || null,
        consent_given: true,
        created_by: user.id,
      })
      .select("id, hp_id")
      .single();

    if (insertError || !created) {
      setSubmitting(false);
      setError(insertError?.message || "Could not save the patient folder.");
      return;
    }

    const resolvedHpId = created.hp_id || hpId;

    if (ocrUsed) {
      const { error: auditErr } = await supabase.from("audit_logs").insert({
        facility_id: activeFacilityId,
        actor_id: user.id,
        action: "patient.ocr_prefill_created",
        entity_type: "patient",
        entity_id: created.id,
        metadata: {
          hp_id: resolvedHpId,
          low_confidence_fields: lowConfidenceFields,
          source_file_name: ocrFile?.name ?? null,
          duplicate_override: overrideConfirmed,
        },
      });
      if (auditErr) {
        console.warn("[HealthPad] patient OCR audit_logs insert failed:", auditErr.message);
      }
    }

    const activationCode = await issueActivationCode(created.id);

    setSubmitting(false);
    setCreatedFolder({
      id: created.id,
      hpId: resolvedHpId,
      activationCode,
    });
    setFullName("");
    setPhone("");
    setDateOfBirth("");
    setAllergiesInput("");
    setWardAddress("");
    setConsentGiven(false);
    setOcrUsed(false);
    setOcrConfirmed(false);
    setLowConfidenceFields([]);
    clearOcrFile();
    setDuplicates([]);
    setOverrideConfirmed(false);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
          Add New Patient
        </h2>
        <p className="text-sm text-[#64748B] mt-0.5">
          Give a lifelong HealthPad ID after checking for existing clinic folders.
        </p>
      </div>

      {/* Optional OCR Cover-Sheet Prefill Card */}
      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0A1628]">
              <Sparkle className="w-4 h-4 text-[#006EFF]" />
              <span>Optional: Scan cover sheet to prefill</span>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Snap a patient card or legacy folder cover. AI extracts the fields for you to verify before creating an ID.
            </p>
          </div>
          {ocrFile && (
            <button
              type="button"
              onClick={clearOcrFile}
              className="p-1 rounded-md text-[#64748B] hover:text-[#0A1628] hover:bg-white"
              aria-label="Remove scanned image"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0A1628] hover:bg-slate-50 cursor-pointer">
            <Camera className="w-4 h-4 text-[#006EFF]" />
            <span>{ocrFile ? "Change Photo" : "Snap / Upload Photo"}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleOcrFileChange}
              className="hidden"
            />
          </label>

          {ocrFile && (
            <button
              type="button"
              onClick={() => void handleExtractCoverSheet()}
              disabled={extractingOcr}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60"
            >
              <Sparkle className="w-3.5 h-3.5" />
              <span>{extractingOcr ? "Extracting..." : "Extract Details"}</span>
            </button>
          )}
        </div>

        {ocrPreviewUrl && (
          <div className="pt-1 flex items-center gap-3">
            <img
              src={ocrPreviewUrl}
              alt="Scanned patient cover sheet preview"
              className="h-16 w-16 rounded-lg object-cover border border-[#CBD5E1] bg-white"
            />
            <div className="text-[11px] text-[#64748B] min-w-0">
              <p className="font-medium text-[#0A1628] truncate">{ocrFile?.name}</p>
              <p>Keep the physical sheet beside you while confirming extracted values.</p>
            </div>
          </div>
        )}

        {ocrNotice && (
          <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
            {ocrNotice}
            {lowConfidenceFields.length > 0 && (
              <span className="block mt-1 font-semibold text-amber-900">
                Please pay extra attention to highlighted fields:{" "}
                {lowConfidenceFields.join(", ")}.
              </span>
            )}
          </div>
        )}
      </div>

      {createdFolder && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-emerald-950">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle
                weight="fill"
                className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
              />
              <div className="text-sm space-y-1">
                <p className="font-semibold">Folder ready</p>
                <p className="font-mono text-xs">
                  Patient ID: {createdFolder.hpId}
                </p>
                {createdFolder.activationCode && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-emerald-900">
                      One-time setup code:
                    </span>
                    <code className="px-2 py-0.5 rounded bg-white border border-emerald-300 font-mono text-xs font-bold text-[#0A1628]">
                      {createdFolder.activationCode}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyCode(createdFolder.activationCode!)
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <Link
              href={`/provider/patients/${createdFolder.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              <span>Open Folder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {createdFolder.activationCode && (
            <p className="text-[11px] text-emerald-900/90 pl-8">
              Give this code to the patient so they can set their own password on
              first login. It is shown once and expires after use.
            </p>
          )}

          {codeWarning && (
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {codeWarning}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
          <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-900">
            <div className="flex items-center gap-2">
              <ShieldWarning className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Possible Existing Folders ({duplicates.length})</span>
            </div>
            {checkingDupes && (
              <span className="text-[11px] font-normal text-amber-800">
                Checking...
              </span>
            )}
          </div>

          <div className="divide-y divide-amber-200/80 rounded-lg bg-white border border-amber-200 overflow-hidden">
            {duplicates.map(({ patient, score, reasons, aiFlagged }) => (
              <Link
                key={patient.id}
                href={`/provider/patients/${patient.id}`}
                className="p-3 flex items-center justify-between gap-3 hover:bg-amber-50/40"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0A1628] truncate">
                    {patient.full_name || "Unnamed Patient"} ·{" "}
                    <span className="font-mono text-[#006EFF]">
                      {patient.healthpad_id || patient.id}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {reasons.join(" · ")} · {patient.phone || "No phone"}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold shrink-0">
                  {aiFlagged ? `AI ${score}%` : `${score}% match`}
                </span>
              </Link>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-amber-950">
            <input
              type="checkbox"
              checked={overrideConfirmed}
              onChange={(e) => setOverrideConfirmed(e.target.checked)}
              className="rounded border-amber-400"
            />
            <span>
              This is a different person. Create a separate HealthPad ID anyway.
            </span>
          </label>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#0A1628]">
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setOverrideConfirmed(false);
            }}
            placeholder="e.g. Folake Adeyemi"
            className={`w-full h-11 px-3.5 rounded-lg border text-sm focus:outline-none ${fieldBorderClass("full_name")}`}
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setOverrideConfirmed(false);
              }}
              placeholder="0803 000 0000"
              className={`w-full h-11 px-3.5 rounded-lg border text-sm focus:outline-none ${fieldBorderClass("phone")}`}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">Sex</label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as "F" | "M")}
              className={`w-full h-11 px-3 rounded-lg border text-sm bg-white focus:outline-none ${fieldBorderClass("sex")}`}
            >
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">
              Date of Birth
            </label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => {
                setDateOfBirth(e.target.value);
                setOverrideConfirmed(false);
              }}
              className={`w-full h-11 px-3 rounded-lg border text-sm focus:outline-none ${fieldBorderClass("date_of_birth")}`}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">
              Known Allergies (comma-separated)
            </label>
            <input
              type="text"
              value={allergiesInput}
              onChange={(e) => setAllergiesInput(e.target.value)}
              placeholder="e.g. Penicillin, Sulfa"
              className={`w-full h-11 px-3.5 rounded-lg border text-sm focus:outline-none ${fieldBorderClass("allergies")}`}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">
              Ward / Street Address
            </label>
            <input
              type="text"
              value={wardAddress}
              onChange={(e) => setWardAddress(e.target.value)}
              placeholder="e.g. Turaki A Ward, Kaduna"
              className={`w-full h-11 px-3.5 rounded-lg border text-sm focus:outline-none ${fieldBorderClass("ward_address")}`}
            />
          </div>
        </div>

        {ocrUsed && (
          <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <input
              type="checkbox"
              checked={ocrConfirmed}
              onChange={(e) => setOcrConfirmed(e.target.checked)}
              className="mt-0.5 rounded border-amber-400"
            />
            <span>
              <span className="text-red-600">*</span> I verified these
              OCR-extracted details against the physical patient card or cover
              sheet.
            </span>
          </label>
        )}

        <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#0A1628]">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 rounded border-[#CBD5E1]"
          />
          <span>
            <span className="text-red-600">*</span> Patient agreed to keep
            their records in this clinic and share monthly totals.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || checkingDupes || extractingOcr}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-60"
        >
          <UserPlus className="w-4 h-4" />
          <span>
            {checkingDupes
              ? "Checking for old folders..."
              : submitting
                ? "Saving..."
                : "Create ID & Folder"}
          </span>
        </button>
      </form>
    </div>
  );
}

export default function ProviderNewPatientPage() {
  return (
    <Suspense fallback={<div className="text-xs text-[#64748B]">Loading...</div>}>
      <NewPatientForm />
    </Suspense>
  );
}
