"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CaretLeft,
  EnvelopeSimple,
  LockSimple,
  Eye,
  EyeSlash,
  ShieldCheck,
  Hospital,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type StaffRole =
  | "clerk"
  | "nurse"
  | "clinician"
  | "data_officer"
  | "facility_head";

const ROLE_LABELS: Record<StaffRole, string> = {
  clerk: "Records Clerk",
  nurse: "CHEW / Nurse",
  clinician: "Clinician",
  data_officer: "M&E / DHIS2 Officer",
  facility_head: "Officer-in-Charge",
};

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const paramRole = searchParams.get("facilityRole") as StaffRole | null;
  const initialRole: StaffRole =
    paramRole && paramRole in ROLE_LABELS ? paramRole : "clerk";

  const [role, setRole] = useState<StaffRole>(initialRole);
  const [fullName, setFullName] = useState("");
  const [facilityName, setFacilityName] = useState("");
  const [facilityCode, setFacilityCode] = useState("PHCC-NG-001");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("healthpad_facility_onboarding");
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        facilityName?: string;
        facilityCode?: string;
        role?: StaffRole;
      };
      if (draft.facilityName) setFacilityName(draft.facilityName);
      if (draft.facilityCode) setFacilityCode(draft.facilityCode);
      if (draft.role && draft.role in ROLE_LABELS) setRole(draft.role);
    } catch {
      // Ignore storage read errors
    }
  }, []);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError || !data.user) {
      setError(authError?.message || "Could not create account.");
      setLoading(false);
      return;
    }

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: data.user.id,
      role,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      facility_name: facilityName.trim() || "Primary Healthcare Centre",
      facility_code: facilityCode.trim() || "PHCC-NG-001",
      onboarding_completed: true,
    });

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    try {
      sessionStorage.removeItem("healthpad_facility_onboarding");
    } catch {
      // Ignore storage errors
    }

    router.push("/provider/scan");
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* DESKTOP LEFT PANEL */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-[#0A1628] text-white flex-col justify-between p-10 xl:p-14">
        <Link href="/">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <div className="max-w-md space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#006EFF]/20 border border-[#006EFF]/40 flex items-center justify-center text-[#6EADFF]">
            <Hospital weight="duotone" className="w-7 h-7" />
          </div>
          <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.1]">
            Named staff accounts.
            <span className="block text-[#6EADFF]">Full audit trails.</span>
          </h2>
          <p className="text-sm xl:text-base text-slate-300 leading-relaxed">
            Every clerk, nurse, clinician, and M&amp;E officer signs in with
            their own credentials—keeping NDPA consent logs and DHIS2 tallies
            accountable.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>NDPA-aligned · Non-diagnostic PHCC workspace</span>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="lg:col-span-7 xl:col-span-7 flex flex-col items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px] space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/onboarding"
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm hover:opacity-95 transition-opacity"
              aria-label="Back to facility setup"
            >
              <CaretLeft weight="bold" className="w-5 h-5" />
            </Link>
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-5 w-auto object-contain lg:hidden"
            />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
              Create staff account
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Link your named login to your PHCC workspace.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Staff Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0A1628] focus:outline-none focus:border-[#006EFF]"
              >
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aminat Bello"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Facility Name
                </label>
                <input
                  type="text"
                  required
                  value={facilityName}
                  onChange={(e) => setFacilityName(e.target.value)}
                  placeholder="Turaki A PHCC"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Facility Code
                </label>
                <input
                  type="text"
                  required
                  value={facilityCode}
                  onChange={(e) => setFacilityCode(e.target.value)}
                  placeholder="PHCC-NG-001"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Work Email
                </label>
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
                    className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Password
              </label>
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
                  className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20 hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {loading ? "Creating staff account..." : "Create staff account"}
            </button>
          </form>

          <p className="text-center text-xs text-[#475569] pt-1">
            Already have a staff account?{" "}
            <Link href="/login" className="font-bold text-[#006EFF] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SignupForm />
    </Suspense>
  );
}
