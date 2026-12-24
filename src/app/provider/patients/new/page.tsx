"use client";

import React, { useMemo, useState, Suspense } from "react";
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
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import {
  scoreDuplicateCandidates,
  type DuplicateHit,
  type PatientCandidate,
} from "@/lib/patients/duplicateCheck";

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

function NewPatientForm() {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState(searchParams.get("q") || "");
  const [sex, setSex] = useState<"F" | "M">("F");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [allergiesInput, setAllergiesInput] = useState("");
  const [wardAddress, setWardAddress] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);

  const [duplicates, setDuplicates] = useState<DuplicateHit[]>([]);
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

  async function findDuplicates(facilityId: string) {
    setCheckingDupes(true);
    const { data } = await supabase
      .from("patients")
      .select("id, hp_id, full_name, phone_normalized, sex, date_of_birth")
      .eq("facility_id", facilityId)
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

    const hits = scoreDuplicateCandidates(
      {
        fullName: fullName.trim(),
        phone: normalizePhone(phone) ?? phone.trim(),
        dateOfBirth: dateOfBirth || undefined,
      },
      candidates
    );
    setDuplicates(hits);
    return hits;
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("facility_id, facility_code")
      .eq("id", user.id)
      .single();

    if (!profile?.facility_id) {
      setError("Your account is not linked to a clinic yet.");
      setSubmitting(false);
      return;
    }

    if (!overrideConfirmed) {
      const hits = await findDuplicates(profile.facility_id);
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
        facility_id: profile.facility_id,
        facility_code: profile.facility_code ?? null,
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
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <ShieldWarning className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Possible Existing Folders ({duplicates.length})</span>
          </div>

          <div className="divide-y divide-amber-200/80 rounded-lg bg-white border border-amber-200 overflow-hidden">
            {duplicates.map(({ patient, score, reasons }) => (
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
                  {score}% match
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
            className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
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
              className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">Sex</label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as "F" | "M")}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white"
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
              className="w-full h-11 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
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
              className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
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
              className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
            />
          </div>
        </div>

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
          disabled={submitting || checkingDupes}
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
