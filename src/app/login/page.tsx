"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

const STAFF_ROLES = new Set([
  "provider",
  "clerk",
  "nurse",
  "clinician",
  "data_officer",
  "facility_head",
]);

function getSafeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError || !data.user) {
        setError(authError?.message || "Invalid email or password.");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, facility_id")
        .eq("id", data.user.id)
        .maybeSingle();

      const nextPath = getSafeNextPath(searchParams.get("next"));
      let target = "/patient/dashboard";

      if (nextPath) {
        target = nextPath;
      } else if (profile?.role && STAFF_ROLES.has(profile.role)) {
        target = profile.facility_id ? "/provider" : "/onboarding";
      }

      // Full navigation ensures fresh Supabase auth cookies are committed before /provider/* renders
      window.location.assign(target);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not complete sign in.";
      setError(message);
    } finally {
      setLoading(false);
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
            <Hospital weight="duotone" className="w-8 h-8" />
          </div>
          <h2 className="text-4xl font-bold tracking-tight leading-[1.1]">
            PHCC Records.
            <span className="block text-[#6EADFF]">DHIS2 Ready.</span>
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Sign in to register patients with HP-XXXX-NG IDs, prevent duplicate
            folders, verify AI-scanned registers, and export monthly tallies.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>Role-based RLS, NDPA consent &amp; auditable scan logs</span>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="h-full lg:col-span-6 flex flex-col items-center justify-center px-5 py-4 lg:px-12">
        <div className="w-full max-w-[400px] h-full max-h-[700px] lg:max-h-[580px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between shrink-0">
            <Link
              href="/"
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm hover:opacity-95 transition-opacity"
              aria-label="Back to home"
            >
              <CaretLeft weight="bold" className="w-5 h-5" />
            </Link>
            <img
              src="/images/logo-blue.png"
              alt="HealthPad"
              className="h-5 w-auto object-contain lg:hidden"
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto space-y-5">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
                Sign in to HealthPad
              </h1>
              <p className="text-sm text-[#475569]">
                PHCC staff &amp; authorized facility access.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Email
                </label>
                <div className="relative">
                  <EnvelopeSimple
                    weight="duotone"
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="clerk@phcc.gov.ng"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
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
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0A1628]"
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
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#475569] shrink-0 pt-1">
            Patient with a clinic ID?{" "}
            <Link
              href="/login/patient"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Patient login
            </Link>{" "}
            ·{" "}
            <Link
              href="/onboarding"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Create staff account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginForm />
    </Suspense>
  );
}
