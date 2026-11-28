"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CaretLeft, Check, ShieldCheck, X } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENOTYPES = ["AA", "AS", "SS", "AC", "SC", "Other"];
const COMMON_ALLERGIES = ["Penicillin", "Sulfa Drugs", "Peanuts", "Latex", "NSAIDs", "None"];
const COMMON_CONDITIONS = ["Asthma", "Hypertension", "Diabetes", "Sickle Cell", "None"];
const RELATIONSHIPS = [
  "Mother",
  "Father",
  "Sibling",
  "Spouse",
  "Guardian",
  "Friend",
  "Other",
];

export default function PatientSetupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(1);
  const [dob, setDob] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyRelationship, setEmergencyRelationship] = useState("Mother");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [genotype, setGenotype] = useState("");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [customAllergy, setCustomAllergy] = useState("");
  const [conditions, setConditions] = useState<string[]>([]);
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    if (item === "None") {
      setList(["None"]);
      return;
    }
    const filtered = list.filter((i) => i !== "None");
    if (filtered.includes(item)) {
      setList(filtered.filter((i) => i !== item));
    } else {
      setList([...filtered, item]);
    }
  }

  function addCustomAllergy() {
    const trimmed = customAllergy.trim();
    if (!trimmed) return;
    setAllergies((prev) => {
      const cleaned = prev.filter((i) => i !== "None");
      if (cleaned.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
        return cleaned;
      }
      return [...cleaned, trimmed];
    });
    setCustomAllergy("");
  }

  function removeAllergy(item: string) {
    setAllergies((prev) => prev.filter((i) => i !== item));
  }

  async function handleFinish() {
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError("Please enter a valid 4-digit numeric PIN.");
      return;
    }

    setError("");
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    if (dob) {
      await supabase
        .from("profiles")
        .update({ date_of_birth: dob })
        .eq("id", user.id);
    }

    const finalAllergies = allergies.filter((a) => a !== "None");
    const finalConditions = conditions.filter((c) => c !== "None");
    const formattedEmergencyName = emergencyName.trim()
      ? `${emergencyName.trim()} (${emergencyRelationship})`
      : null;

    const { error: vitalsError } = await supabase.from("patient_vitals").upsert({
      patient_id: user.id,
      blood_group: bloodGroup || "Unknown",
      genotype: genotype || "Unknown",
      allergies: finalAllergies,
      chronic_conditions: finalConditions,
      emergency_contact_name: formattedEmergencyName,
      emergency_contact_phone: emergencyPhone,
      access_pin: pin,
    });

    if (vitalsError) {
      setError(vitalsError.message);
      setSaving(false);
      return;
    }

    router.push("/patient/dashboard");
  }

  const stepLabels = [
    "Emergency contact",
    "Health information",
    "Allergies & history",
    "Privacy PIN",
  ];

  // Separate custom allergies so they render visibly as removable pills
  const customAddedAllergies = allergies.filter(
    (a) => !COMMON_ALLERGIES.includes(a)
  );

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-white text-[#0A1628] flex flex-col items-center justify-center px-5 py-4">
      <div className="w-full max-w-[400px] h-full max-h-[740px] flex flex-col justify-between gap-4">
        {/* Top Progress Header */}
        <div className="space-y-3 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : router.push("/onboarding"))}
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shrink-0"
              aria-label="Back"
            >
              <CaretLeft weight="bold" className="w-5 h-5" />
            </button>

            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0A1628]">Step {step} of 4</span>
                <span className="text-[#64748B] font-medium">{stepLabels[step - 1]}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((s) => (
                  <div
                    key={s}
                    className={`h-2 rounded-full transition-colors ${
                      s <= step ? "bg-[#1278FF]" : "bg-[#C8E0FF]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-1 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* STEP 1: DOB & Emergency Contact */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">
                  Let&apos;s set up your passport
                </h1>
                <p className="text-xs sm:text-sm text-[#475569]">
                  Add your date of birth and who doctors should call in an emergency.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="e.g. Mrs. Funke Ogunleye"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Relationship</label>
                  <select
                    value={emergencyRelationship}
                    onChange={(e) => setEmergencyRelationship(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0A1628] focus:outline-none focus:border-[#006EFF]"
                  >
                    {RELATIONSHIPS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Blood Group & Genotype */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">
                  Tell us about your health
                </h1>
                <p className="text-xs sm:text-sm text-[#475569]">
                  These vitals appear immediately during an emergency QR scan.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold">What is your blood group?</p>
                <div className="grid grid-cols-4 gap-2 p-3 rounded-xl border border-[#CBD5E1]">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bg)}
                      className={`h-10 rounded-lg text-sm font-bold transition-all ${
                        bloodGroup === bg
                          ? "bg-brand-gradient text-white shadow-sm"
                          : "bg-white border border-[#CBD5E1] text-[#0A1628] hover:border-[#006EFF]"
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Don&apos;t know your blood group? You can skip this for now.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold">What is your genotype?</p>
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl border border-[#CBD5E1]">
                  {GENOTYPES.map((gt) => (
                    <button
                      key={gt}
                      type="button"
                      onClick={() => setGenotype(gt)}
                      className={`h-10 rounded-lg text-sm font-bold transition-all ${
                        genotype === gt
                          ? "bg-brand-gradient text-white shadow-sm"
                          : "bg-white border border-[#CBD5E1] text-[#0A1628] hover:border-[#006EFF]"
                      }`}
                    >
                      {gt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Allergies & Chronic Conditions */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">
                  Allergies &amp; conditions
                </h1>
                <p className="text-xs sm:text-sm text-[#475569]">
                  Flagging drug allergies prevents fatal prescriptions in emergencies.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Known Allergies
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_ALLERGIES.map((item) => {
                    const active = allergies.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(allergies, setAllergies, item)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                          active
                            ? "bg-red-600 border-red-600 text-white"
                            : "bg-white border-[#CBD5E1] text-[#0A1628]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}

                  {/* Render custom-added allergies as removable red pills */}
                  {customAddedAllergies.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => removeAllergy(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-red-600 border border-red-600 text-white"
                    >
                      <span>{item}</span>
                      <X weight="bold" className="w-3 h-3" />
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={customAllergy}
                    onChange={(e) => setCustomAllergy(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomAllergy();
                      }
                    }}
                    placeholder="Add another allergy..."
                    className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#006EFF]"
                  />
                  <button
                    type="button"
                    onClick={addCustomAllergy}
                    className="px-4 h-10 rounded-xl bg-[#0A1628] text-white text-xs font-bold hover:bg-[#1E293B] transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Chronic Conditions
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_CONDITIONS.map((item) => {
                    const active = conditions.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(conditions, setConditions, item)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                          active
                            ? "bg-[#006EFF] border-[#006EFF] text-white"
                            : "bg-white border-[#CBD5E1] text-[#0A1628]"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: 4-Digit Consent PIN */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
                <ShieldCheck weight="duotone" className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">
                  Set your 4-digit Consent PIN
                </h1>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  Emergency vitals stay accessible via QR scan, but doctors must
                  enter this PIN to unlock your full medical history.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold">4-Digit Consent PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="w-full h-14 text-center tracking-[0.6em] text-2xl font-bold rounded-xl border-2 border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="flex items-center gap-3 shrink-0 pt-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex-1 h-12 rounded-full border border-[#CBD5E1] text-sm font-bold text-[#0A1628]"
            >
              Back
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="flex-1 h-12 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="flex-1 h-12 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Check weight="bold" className="w-4 h-4" />
              {saving ? "Generating Passport..." : "Finish Setup"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
