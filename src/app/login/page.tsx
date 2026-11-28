"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CaretLeft,
  EnvelopeSimple,
  LockSimple,
  Eye,
  EyeSlash,
  ShieldCheck,
  QrCode,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !data.user) {
      setError(authError?.message || "Invalid email or password.");
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profile?.role === "provider") {
      router.push("/provider/scan");
    } else {
      router.push("/patient/dashboard");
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
            <QrCode weight="duotone" className="w-8 h-8" />
          </div>
          <h2 className="text-4xl font-bold tracking-tight leading-[1.1]">
            Your Health.
            <span className="block text-[#6EADFF]">Unified.</span>
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Access your verified digital health passport or sign in to the
            provider terminal to verify patients in under 3 seconds.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>End-to-end Row-Level Security &amp; Real-time Audit Logging</span>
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
                Login account
              </h1>
              <p className="text-sm text-[#475569]">Welcome back to HealthPad.</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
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
                <label className="text-xs font-semibold text-[#0A1628]">Password</label>
                <div className="relative">
                  <LockSimple
                    weight="duotone"
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter Password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#CBD5E1] text-sm text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0A1628]"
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
                {loading ? "Signing in..." : "Login"}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#475569] shrink-0 pt-1">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-bold text-[#006EFF] hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
