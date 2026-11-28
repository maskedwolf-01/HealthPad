"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Html5Qrcode } from "html5-qrcode";
import {
  QrCode,
  MagnifyingGlass,
  Camera,
  CameraSlash,
  SignOut,
  Hospital,
  ArrowRight,
  ClockCounterClockwise,
  ShieldCheck,
  LockSimple,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type RecentLog = {
  id: string;
  access_level: string;
  scanned_at: string;
};

export default function ProviderScanPage() {
  const router = useRouter();
  const supabase = createClient();

  const [facilityName, setFacilityName] = useState("Provider Terminal");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [manualId, setManualId] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([]);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    async function loadProvider() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setIsAuthenticated(false);
        setRecentLogs([]);
        return;
      }

      setIsAuthenticated(true);

      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_name")
        .eq("id", user.id)
        .single();

      if (profile?.facility_name) {
        setFacilityName(profile.facility_name);
      }

      // Strictly scoped to THIS provider's own scans only
      const { data: logs } = await supabase
        .from("access_logs")
        .select("id, access_level, scanned_at")
        .eq("provider_id", user.id)
        .order("scanned_at", { ascending: false })
        .limit(5);

      setRecentLogs(logs || []);
    }

    loadProvider();

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [supabase]);

  function extractHealthpadId(decodedText: string) {
    const match = decodedText.match(/HP-[A-Z0-9-]+/i);
    if (match) return match[0].toUpperCase();
    const parts = decodedText.split("/").filter(Boolean);
    return (
      parts[parts.length - 1]?.toUpperCase() || decodedText.trim().toUpperCase()
    );
  }

  async function startCamera() {
    setCameraError("");
    try {
      const html5QrCode = new Html5Qrcode("qr-reader");
      scannerRef.current = html5QrCode;
      setScanning(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          const id = extractHealthpadId(decodedText);
          await html5QrCode.stop().catch(() => {});
          setScanning(false);
          router.push(`/provider/patient/${encodeURIComponent(id)}`);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setCameraError(
        "Camera access denied or unavailable. Use the manual HealthPad ID lookup below."
      );
    }
  }

  async function stopCamera() {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop().catch(() => {});
    }
    setScanning(false);
  }

  function handleManualLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = manualId.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/provider/patient/${encodeURIComponent(cleaned)}`);
  }

  async function handleLogout() {
    await stopCamera();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#F8FAFC] text-[#0A1628] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0A1628] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/">
              <img
                src="/images/logo-white.png"
                alt="HealthPad"
                className="h-5 w-auto object-contain shrink-0"
              />
            </Link>
            <span className="hidden sm:inline-block h-4 w-px bg-white/20" />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 truncate">
              <Hospital
                weight="duotone"
                className="w-4 h-4 text-[#6EADFF] shrink-0"
              />
              {facilityName}
            </span>
          </div>

          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors shrink-0"
            >
              <SignOut weight="bold" className="w-4 h-4" />
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-full bg-[#006EFF] text-white text-xs font-bold hover:bg-[#0058CC] transition-colors shrink-0"
            >
              Provider Login
            </Link>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Scanner & Manual Lookup */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#006EFF]">
              <QrCode weight="duotone" className="w-4 h-4" />
              Provider Verification Terminal
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1628]">
              Scan Patient HealthPad
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Scan a patient&apos;s QR code for instant Tier 1 emergency triage
              or look up their HealthPad ID manually.
            </p>
          </div>

          {/* Camera Viewport */}
          <div className="bg-white border border-[#E2E8F0] rounded-[24px] p-4 sm:p-5 shadow-sm space-y-4">
            <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] rounded-2xl overflow-hidden bg-[#0A1628] flex items-center justify-center">
              <div id="qr-reader" className="w-full h-full" />
              {!scanning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
                    <Camera
                      weight="duotone"
                      className="w-8 h-8 text-[#6EADFF]"
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xs">
                    Point your camera at the patient&apos;s HealthPad QR card.
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-6 py-3 rounded-full bg-[#006EFF] text-white text-xs sm:text-sm font-bold hover:bg-[#0058CC] transition-colors"
                  >
                    Start Camera Scanner
                  </button>
                </div>
              )}
            </div>

            {scanning && (
              <button
                type="button"
                onClick={stopCamera}
                className="w-full h-11 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                <CameraSlash weight="bold" className="w-4 h-4" />
                Stop Camera
              </button>
            )}

            {cameraError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                {cameraError}
              </div>
            )}
          </div>

          {/* Manual ID Lookup */}
          <div className="bg-white border border-[#E2E8F0] rounded-[24px] p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
              <MagnifyingGlass
                weight="bold"
                className="w-4 h-4 text-[#006EFF]"
              />
              Manual HealthPad ID Lookup
            </div>

            <form onSubmit={handleManualLookup} className="flex gap-2">
              <input
                type="text"
                required
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="e.g. HP-8492-NG"
                className="flex-1 h-12 px-4 rounded-xl border border-[#CBD5E1] text-sm font-semibold uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#94A3B8] focus:outline-none focus:border-[#006EFF]"
              />
              <button
                type="submit"
                className="px-5 h-12 rounded-xl bg-[#0A1628] text-white text-sm font-bold hover:bg-[#1E293B] transition-colors inline-flex items-center gap-1.5 shrink-0"
              >
                Verify
                <ArrowRight weight="bold" className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right: Scoped Facility Status & Activity */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0A1628] text-white rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6EADFF]">
                Facility Node
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                <ShieldCheck weight="fill" className="w-3.5 h-3.5" />
                {isAuthenticated ? "Verified Session" : "Emergency Mode"}
              </span>
            </div>

            <div>
              <p className="text-lg font-bold">{facilityName}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                All scans and clinical entries are timestamped and logged to the
                patient&apos;s audit trail.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-white/10 rounded-xl p-3">
                <p className="text-[11px] text-slate-300">Your Recent Scans</p>
                <p className="text-2xl font-bold mt-0.5">{recentLogs.length}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <p className="text-[11px] text-slate-300">Allergy Guard</p>
                <p className="text-sm font-bold text-emerald-300 mt-1.5">
                  Active
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[24px] p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
              <ClockCounterClockwise
                weight="duotone"
                className="w-4 h-4 text-[#006EFF]"
              />
              Your Facility&apos;s Recent Scans
            </div>

            {!isAuthenticated ? (
              <div className="py-5 text-center space-y-2">
                <LockSimple
                  weight="duotone"
                  className="w-7 h-7 text-[#94A3B8] mx-auto"
                />
                <p className="text-xs text-[#64748B]">
                  Sign in with a verified provider account to view your
                  facility&apos;s scan history.
                </p>
              </div>
            ) : recentLogs.length === 0 ? (
              <p className="text-xs text-[#64748B] py-5 text-center">
                No patient verifications logged by your facility yet.
              </p>
            ) : (
              <div className="space-y-2">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A1628]">
                        Patient Passport Verified
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {new Date(log.scanned_at).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        log.access_level === "full"
                          ? "bg-[#EFF6FF] text-[#006EFF]"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {log.access_level}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
