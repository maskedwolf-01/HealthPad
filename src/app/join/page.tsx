"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CaretLeft,
  EnvelopeSimple,
  Key,
  LockSimple,
  Eye,
  EyeSlash,
  ShieldCheck,
  UsersThree,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

function RequiredLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-semibold text-[#0A1628]">
      {children} <span className="text-red-600">*</span>
    </label>
  );
}

function JoinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [code, setCode] = useState(
    (searchParams.get("code") || "").toUpperCase()
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedGuardrails, setAcceptedGuardrails] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 6) {
      setError("Please enter the 8-character code from your Officer-in-Charge.");
      return;
    }
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!acceptedGuardrails) {
      setError("Please tick the clinic rules box to continue.");
      return;
    }

    setLoading(true);

    // 1. Create Supabase Auth account for the employee
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (authError || !authData.user) {
      setError(authError?.message || "Could not create your staff account.");
      setLoading(false);
      return;
    }

    // 2. Redeem join code atomically via /api/facility/join
    const res = await fetch("/api/facility/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: cleanCode,
        full_name: fullName.trim(),
        phone: phone.trim(),
      }),
    });

    const payload = (await res.json().catch(() => ({}))) as { error?: string };

    if (!res.ok) {
      setError(
        payload.error ||
          "That code didn't work. Check that it's typed correctly and hasn't expired."
      );
      setLoading(false);
      return;
    }

    router.push("/provider/scan");
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
      {/* LEFT PANEL */}
      <aside className="hidden lg:flex lg:col-span-5 bg-[#0A1628] text-white flex-col justify-between p-10 xl:p-14">
        <Link href="/">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <div className="max-w-md space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#006EFF]/20 border border-[#006EFF]/40 flex items-center justify-center text-[#6EADFF]">
            <UsersThree weight="duotone" className="w-7 h-7" />
          </div>
          <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.1]">
            Join your clinic.
            <span className="block text-[#6EADFF]">One team workspace.</span>
          </h2>
          <p className="text-sm xl:text-base text-slate-300 leading-relaxed">
            Enter the one-time code from your Officer-in-Charge to set up your
            own staff login for this clinic.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>Your own login · No shared passwords</span>
        </div>
      </aside>

      {/* RIGHT FORM PANEL */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px] space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/onboarding"
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm hover:opacity-95 transition-opacity"
              aria-label="Back to setup"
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
              Join with clinic code
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Fields marked with <span className="text-red-600">*</span> are required.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleJoin} className="space-y-3" noValidate>
            <div className="space-y-1">
              <RequiredLabel>Clinic Join Code</RequiredLabel>
              <div className="relative">
                <Key
                  weight="duotone"
                  className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. 9A4F2C10"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono tracking-wider uppercase focus:outline-none focus:border-[#006EFF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <RequiredLabel>Full Name</RequiredLabel>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Musa Ibrahim"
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
              <RequiredLabel>Password (at least 6 characters)</RequiredLabel>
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
                  placeholder="Create a password"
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
                <span className="text-red-600">*</span> I agree to use HealthPad
                for clinic records and monthly reports—not to diagnose or
                prescribe—and to get patient permission before saving records.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-full bg-brand-gradient text-white text-sm font-bold shadow-md shadow-[#006EFF]/20 hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {loading ? "Joining clinic..." : "Join clinic"}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </button>
          </form>

          <p className="text-center text-xs text-[#475569] pt-1">
            Setting up a new clinic?{" "}
            <Link
              href="/onboarding"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Register clinic
            </Link>
            {" · "}
            <Link
              href="/login"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <JoinForm />
    </Suspense>
  );
}
