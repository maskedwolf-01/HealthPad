"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CaretLeft,
  EnvelopeSimple,
  LockSimple,
  Eye,
  EyeSlash,
  ShieldCheck,
  FirstAidKit,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole =
    searchParams.get("role") === "provider" ? "provider" : "patient";

  const supabase = createClient();

  const [role, setRole] = useState<"patient" | "provider">(initialRole);
  const [fullName, setFullName] = useState("");
  const [facilityName, setFacilityName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const healthpadId = `HP-${randomDigits}-NG`;

    const { error: profileError } = await supabase.from("profiles").insert({
      id: data.user.id,
      role,
      full_name: fullName,
      email,
      phone,
      healthpad_id: role === "patient" ? healthpadId : null,
      facility_name: role === "provider" ? facilityName : null,
    });

    if (profileError) {
      setError(profileError.message);
      setLoading(false);
      return;
    }

    if (role === "provider") {
      router.push("/provider/scan");
    } else {
      router.push("/patient/setup");
    }
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* DESKTOP LEFT PANEL */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#0A1628] text-white flex-col justify-between p-12 xl:p-16">
        <Link href="/">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <div className="max-w-md space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#006EFF]/20 border border-[#006EFF]/40 flex items-center justify-center text-[#6EADFF]">
            <FirstAidKit weight="duotone" className="w-8 h-8" />
          </div>
          <h2 className="text-4xl font-bold tracking-tight leading-[1.1]">
            One passport.
            <span className="block text-[#6EADFF]">Zero blind emergencies.</span>
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Whether you&apos;re a patient securing your emergency vitals or a
            clinic verifying medical records, setup takes under two minutes.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>Patient-owned data · Two-tier PIN consent</span>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="h-full lg:col-span-6 flex flex-col items-center justify-center px-5 py-4 lg:px-12">
        <div className="w-full max-w-[400px] h-full max-h-[740px] lg:max-h-[640px] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between shrink-0">
            <Link
              href="/onboarding"
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm hover:opacity-95 transition-opacity"
              aria-label="Back"
            >
              <CaretLeft weight="bold" className="w-5 h-5" />
            </Link>
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-5 w-auto object-contain lg:hidden"
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto py-1 space-y-4">
            <div className="space-y-0.5 shrink-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
                Create Account
              </h1>
              <p className="text-xs sm:text-sm text-[#475569]">
                Sign up to get started with HealthPad.
              </p>
            </div>

            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9] shrink-0">
              <button
                type="button"
                onClick={() => setRole("patient")}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  role === "patient"
                    ? "bg-white text-[#006EFF] shadow-xs"
                    : "text-[#64748B]"
                }`}
              >
                Patient
              </button>
              <button
                type="button"
                onClick={() => setRole("provider")}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  role === "provider"
                    ? "bg-white text-[#006EFF] shadow-xs"
                    : "text-[#64748B]"
                }`}
              >
                Healthcare Provider
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 shrink-0">
                {error}
              </div>
            )}

            <form onSubmit={handleSignup} className="space-y-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  {role === "provider" ? "Clinician / Admin Name" : "Full Name"}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    role === "provider" ? "Dr. Tunde Adeyemi" : "Adebayo Ogunleye"
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              {role === "provider" && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0A1628]">
                    Hospital / Pharmacy Name
                  </label>
                  <input
                    type="text"
                    required
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="FUOYE Health Centre"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">Email</label>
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
                    placeholder="example@gmail.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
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

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">Password</label>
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
                    {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20 hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#475569] shrink-0 pt-1">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#006EFF] hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="h-[100dvh] bg-white" />}>
      <SignupForm />
    </Suspense>
  );
}
