"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CaretLeft,
  IdentificationCard,
  LockSimple,
  Key,
  Eye,
  EyeSlash,
  ShieldCheck,
} from "@phosphor-icons/react";

export default function PatientLoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "activate">("login");
  const [hpId, setHpId] = useState("");
  const [password, setPassword] = useState("");
  const [activationCode, setActivationCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/patient/login" : "/api/patient/activate";

      const payloadBody =
        mode === "login"
          ? { hp_id: hpId.trim().toUpperCase(), password }
          : {
              hp_id: hpId.trim().toUpperCase(),
              activation_code: activationCode.trim(),
              new_password: password,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        requires_activation?: boolean;
      };

      if (!res.ok) {
        if (payload.requires_activation) {
          setMode("activate");
        }
        setError(
          payload.error || "Check your details and try again."
        );
        return;
      }

      router.refresh();
      router.replace("/patient/dashboard");
    } catch {
      setError("Network issue while signing in. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-white text-[#0A1628] lg:grid lg:grid-cols-12">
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
            <IdentificationCard weight="duotone" className="w-8 h-8" />
          </div>
          <h2 className="text-4xl font-bold tracking-tight leading-[1.1]">
            Your Health Card.
            <span className="block text-[#6EADFF]">Always With You.</span>
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Use the HealthPad ID and one-time setup code issued by your clinic to
            create your password, or sign in to view your card and records.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
          <span>Clinic-issued credentials · NDPA-safe password setup</span>
        </div>
      </div>

      <div className="h-full lg:col-span-6 flex flex-col items-center justify-center px-5 py-4 lg:px-12">
        <div className="w-full max-w-[400px] h-full max-h-[700px] lg:max-h-[600px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between shrink-0">
            <Link
              href="/login"
              className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm hover:opacity-95 transition-opacity"
              aria-label="Back to staff login"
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
                {mode === "login" ? "Patient login" : "Set your password"}
              </h1>
              <p className="text-sm text-[#475569]">
                {mode === "login"
                  ? "Sign in with your HealthPad ID and password."
                  : "Enter your HealthPad ID and 6-digit clinic setup code."}
              </p>
            </div>

            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === "login"
                    ? "bg-white text-[#0A1628] shadow-xs"
                    : "text-[#64748B]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("activate");
                  setError("");
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === "activate"
                    ? "bg-white text-[#0A1628] shadow-xs"
                    : "text-[#64748B]"
                }`}
              >
                First time setup
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  HealthPad ID
                </label>
                <div className="relative">
                  <IdentificationCard
                    weight="duotone"
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="text"
                    required
                    value={hpId}
                    onChange={(e) => setHpId(e.target.value)}
                    placeholder="HP-8492-NG"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono uppercase text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                  />
                </div>
              </div>

              {mode === "activate" && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0A1628]">
                    6-Digit Setup Code
                  </label>
                  <div className="relative">
                    <Key
                      weight="duotone"
                      className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={activationCode}
                      onChange={(e) =>
                        setActivationCode(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="123456"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono tracking-widest text-[#0A1628] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  {mode === "login" ? "Password" : "Choose a new password (8+ chars)"}
                </label>
                <div className="relative">
                  <LockSimple
                    weight="duotone"
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "activate" ? 8 : undefined}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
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
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Open my HealthPad"
                    : "Save password & sign in"}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[#475569] shrink-0 pt-1">
            Clinic staff member?{" "}
            <Link
              href="/login"
              className="font-bold text-[#006EFF] hover:underline"
            >
              Staff login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
