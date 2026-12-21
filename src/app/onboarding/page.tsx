"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Hospital,
  ShieldCheck,
  UsersThree,
  QrCode,
  CheckCircle,
  EnvelopeSimple,
  LockSimple,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type StaffRole =
  | "facility_head"
  | "clerk"
  | "nurse"
  | "clinician"
  | "data_officer";

const STEP_VISUALS: Record<
  1 | 2 | 3,
  { svg: string; headline: string; caption: string }
> = {
  1: {
    svg: "/images/records-illustration.svg",
    headline: "One lifelong HP-XXXX-NG ID per patient.",
    caption:
      "Stop duplicate folders and misplaced cards. Link every patient to a scannable QR card before creating a new profile.",
  },
  2: {
    svg: "/images/connected-care.svg",
    headline: "Named PHCC accounts, shared-desk ready.",
    caption:
      "Attribute ANC, family planning, immunisation, and outpatient entries to real staff—with quick PIN lock on shared tablets.",
  },
  3: {
    svg: "/images/emergency-triage.svg",
    headline: "Human-verified AI & DHIS2 reconciliation.",
    caption:
      "Review digitized registers side-by-side, sync offline queues safely, and export monthly tallies with NDPA guardrails.",
  },
};

function RequiredLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-semibold text-[#0A1628]">
      {children} <span className="text-red-600">*</span>
    </label>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Step 1: Facility
  const [facilityName, setFacilityName] = useState("");
  const [facilityCode, setFacilityCode] = useState("");
  const [lgaState, setLgaState] = useState("");

  // Step 2: Role & Device (Defaults to facility_head since this creates the facility)
  const [role, setRole] = useState<StaffRole | "">("facility_head");
  const [sharedDevice, setSharedDevice] = useState(true);

  // Step 3: Named Staff Account + Guardrails
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedGuardrails, setAcceptedGuardrails] = useState(false);

  const activeVisual = STEP_VISUALS[step];

  function validateStep1(): string | null {
    if (!facilityName.trim()) return "Please enter your facility name.";
    if (!facilityCode.trim()) return "Please enter your Facility / DHIS2 code.";
    if (!lgaState.trim()) return "Please enter your LGA and State.";
    return null;
  }

  function validateStep2(): string | null {
    if (!role) return "Please select your staff role to continue.";
    return null;
  }

  function validateStep3(): string | null {
    if (!fullName.trim()) return "Please enter your full name.";
    if (!email.trim() || !email.includes("@"))
      return "Please enter a valid work email address.";
    if (!phone.trim() || phone.trim().length < 7)
      return "Please enter a valid phone number.";
    if (password.length < 6)
      return "Password must be at least 6 characters long.";
    if (!acceptedGuardrails)
      return "Please accept the NDPA & non-diagnostic acknowledgment.";
    return null;
  }

  function goToStep(target: 1 | 2 | 3) {
    setError("");
    if (target <= step) {
      setStep(target);
      return;
    }
    const err1 = validateStep1();
    if (err1) {
      setError(err1);
      return;
    }
    if (target === 3) {
      const err2 = validateStep2();
      if (err2) {
        setError(err2);
        return;
      }
    }
    setStep(target);
  }

  function handleNext() {
    setError("");
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setError(err);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const err = validateStep2();
      if (err) {
        setError(err);
        return;
      }
      setStep(3);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const err1 = validateStep1();
    if (err1) {
      setStep(1);
      setError(err1);
      return;
    }
    const err2 = validateStep2();
    if (err2) {
      setStep(2);
      setError(err2);
      return;
    }
    const err3 = validateStep3();
    if (err3) {
      setError(err3);
      return;
    }

    setLoading(true);

    // 1. Create Supabase Auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (authError || !authData.user) {
      setError(authError?.message || "Could not create staff account.");
      setLoading(false);
      return;
    }

    const normalizedCode = facilityCode.trim().toUpperCase();

    // 2. Create real facility row
    const { data: facility, error: facilityError } = await supabase
      .from("facilities")
      .insert({
        facility_code: normalizedCode,
        name: facilityName.trim(),
        lga_state: lgaState.trim(),
        shared_device: sharedDevice,
        created_by: authData.user.id,
      })
      .select("id, facility_code, name")
      .single();

    if (facilityError || !facility) {
      setError(
        facilityError?.message ||
          "Could not create facility. If this facility already exists, ask your Officer-in-Charge for a join code."
      );
      setLoading(false);
      return;
    }

    // 3. Create profile linked to the new facility_id
    const { error: profileError } = await supabase.from("profiles").upsert({
      id: authData.user.id,
      role,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      facility_id: facility.id,
      facility_code: facility.facility_code,
      facility_name: facility.name,
      membership_status: "active",
      onboarding_completed: true,
    });

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    router.push("/provider/scan");
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* LEFT PANEL: Blended SVG Showcase */}
      <aside className="bg-[#006EFF] text-white lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain"
            />
          </Link>
          <Link
            href="/login"
            className="text-xs font-bold text-[#C8E0FF] hover:text-white transition-colors"
          >
            Staff login
          </Link>
        </div>

        <div className="space-y-4 my-auto">
          <div className="hidden lg:flex w-full bg-white/95 rounded-[24px] p-5 h-48 xl:h-56 items-center justify-center shadow-xl overflow-hidden">
            <object
              key={activeVisual.svg}
              type="image/svg+xml"
              data={activeVisual.svg}
              className="h-full w-auto max-w-full pointer-events-none"
              aria-label={activeVisual.headline}
            />
          </div>

          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#C8E0FF]">
            <Hospital weight="duotone" className="w-4 h-4" />
            PHCC Facility Setup · Step {step} of 3
          </span>

          <h1 className="text-2xl xl:text-3xl font-bold tracking-tight leading-tight">
            {activeVisual.headline}
          </h1>
          <p className="text-sm text-white/90 leading-relaxed">
            {activeVisual.caption}
          </p>

          <div className="hidden sm:grid sm:grid-cols-2 gap-2.5 pt-1 text-xs text-white">
            <div className="flex items-center gap-2 bg-[#0A1628]/35 border border-white/15 rounded-xl p-2.5">
              <UsersThree
                weight="duotone"
                className="w-4 h-4 text-[#C8E0FF] shrink-0"
              />
              <span>Named staff + PIN lock</span>
            </div>
            <div className="flex items-center gap-2 bg-[#0A1628]/35 border border-white/15 rounded-xl p-2.5">
              <QrCode
                weight="duotone"
                className="w-4 h-4 text-[#C8E0FF] shrink-0"
              />
              <span>Duplicate-folder guard</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/85">
          <ShieldCheck
            weight="fill"
            className="w-4 h-4 text-[#C8E0FF] shrink-0"
          />
          <span>NDPA-aligned · Non-diagnostic PHCC records &amp; DHIS2</span>
        </div>
      </aside>

      {/* RIGHT PANEL: Unified 3-Step Form */}
      <main className="lg:col-span-7 flex items-center justify-center p-5 sm:p-8 lg:p-10 xl:p-12">
        <div className="w-full max-w-xl space-y-5">
          {/* Compact mobile SVG strip */}
          <div className="lg:hidden w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-3 h-32 flex items-center justify-center overflow-hidden">
            <object
              key={`mobile-${activeVisual.svg}`}
              type="image/svg+xml"
              data={activeVisual.svg}
              className="h-full w-auto max-w-full pointer-events-none"
              aria-label={activeVisual.headline}
            />
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
            {[
              { id: 1, label: "1. Facility" },
              { id: 2, label: "2. Role & Desk" },
              { id: 3, label: "3. Admin Account" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goToStep(item.id as 1 | 2 | 3)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
                  step === item.id
                    ? "bg-[#006EFF] text-white"
                    : item.id < step
                    ? "bg-[#EFF6FF] text-[#006EFF]"
                    : "bg-[#F1F5F9] text-[#64748B]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    Register your facility
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Fields marked with <span className="text-red-600">*</span> are required.
                    Have a join code?{" "}
                    <Link
                      href="/join"
                      className="font-bold text-[#006EFF] hover:underline"
                    >
                      Join existing facility
                    </Link>
                  </p>
                </div>

                <div className="space-y-1">
                  <RequiredLabel>Facility Name</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="e.g. Turaki A Primary Healthcare Centre"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <RequiredLabel>Facility / DHIS2 Code</RequiredLabel>
                    <input
                      type="text"
                      required
                      value={facilityCode}
                      onChange={(e) => setFacilityCode(e.target.value)}
                      placeholder="PHCC-NG-001"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                  <div className="space-y-1">
                    <RequiredLabel>LGA / State</RequiredLabel>
                    <input
                      type="text"
                      required
                      value={lgaState}
                      onChange={(e) => setLgaState(e.target.value)}
                      placeholder="e.g. Epe, Lagos"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
                  >
                    Next
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    Your staff role <span className="text-red-600">*</span>
                  </h2>
                  <p className="text-sm text-[#475569]">
                    Choose Officer-in-Charge to generate join codes for your staff.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      ["facility_head", "Officer-in-Charge", "Admin & staff invites"],
                      ["clerk", "Records Clerk", "Intake, QR & dedup"],
                      ["nurse", "CHEW / Nurse", "ANC, immunisation & vitals"],
                      ["clinician", "Clinician", "OPD & timeline review"],
                      ["data_officer", "M&E / DHIS2 Officer", "Tallies & reconciliation"],
                    ] as const
                  ).map(([value, title, sub]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRole(value)}
                      className={`text-left p-3.5 rounded-2xl border transition-colors ${
                        role === value
                          ? "border-[#006EFF] bg-[#EFF6FF]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <p className="text-sm font-bold text-[#0A1628]">{title}</p>
                      <p className="text-xs text-[#475569] mt-0.5">{sub}</p>
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#0A1628]">
                  <input
                    type="checkbox"
                    checked={sharedDevice}
                    onChange={(e) => setSharedDevice(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>
                    Shared clinic tablet/PC (enable quick PIN lock between shifts
                    instead of sharing passwords)
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(1);
                    }}
                    className="text-sm font-bold text-[#475569] hover:text-[#0A1628]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC]"
                  >
                    Next
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3.5">
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                    Create your staff login
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs text-[#475569]">
                    <CheckCircle
                      weight="fill"
                      className="w-4 h-4 text-[#006EFF] shrink-0"
                    />
                    <span>
                      {facilityName} ({facilityCode.trim().toUpperCase()}) · {role}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <RequiredLabel>Full Name</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aminat Bello"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <RequiredLabel>Work Email</RequiredLabel>
                    <div className="relative">
                      <EnvelopeSimple
                        weight="duotone"
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                      />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="staff@phcc.gov.ng"
                        className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <RequiredLabel>Phone Number</RequiredLabel>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <RequiredLabel>Password (min. 6 characters)</RequiredLabel>
                  <div className="relative">
                    <LockSimple
                      weight="duotone"
                      className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeSlash className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#CBD5E1] text-xs text-[#0A1628]">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedGuardrails}
                    onChange={(e) => setAcceptedGuardrails(e.target.checked)}
                    className="mt-0.5 rounded border-[#CBD5E1]"
                  />
                  <span>
                    <span className="text-red-600">*</span> I confirm HealthPad
                    is used for records, human-verified AI digitization, and
                    reporting—not autonomous diagnosis or prescribing—and I will
                    record patient consent per NDPA.
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(2);
                    }}
                    className="text-sm font-bold text-[#475569] hover:text-[#0A1628]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20 hover:opacity-95 disabled:opacity-60"
                  >
                    {loading ? "Creating facility..." : "Create facility account"}
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Already have a staff account?{" "}
            <Link
              href="/login"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Sign in
            </Link>
            {" · "}
            Joining an existing PHCC?{" "}
            <Link
              href="/join"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Use join code
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
