"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  QrCode,
  MagnifyingGlass,
  UserPlus,
  ShieldCheck,
  WarningCircle,
  ArrowRight,
  Camera,
  Stop,
  ClockCounterClockwise,
} from "@phosphor-icons/react";
import { Html5Qrcode } from "html5-qrcode";
import { createClient } from "@/lib/supabase/client";

type PatientMatch = {
  id: string;
  hp_id: string | null;
  full_name: string | null;
  phone_normalized: string | null;
  sex: string | null;
  date_of_birth: string | null;
};

const SCANNER_ELEMENT_ID = "healthpad-qr-reader";

function normalizeScannedValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.toUpperCase().startsWith("HEALTHPAD:")) {
    return trimmed.slice("HEALTHPAD:".length).trim();
  }
  return trimmed;
}

function buildPhoneVariants(raw: string): string[] {
  const digits = raw.replace(/\D/g, "");
  const variants = new Set<string>();
  if (raw.trim()) variants.add(raw.trim());
  if (digits) {
    variants.add(digits);
    if (digits.startsWith("0") && digits.length === 11) {
      variants.add(`+234${digits.slice(1)}`);
      variants.add(`234${digits.slice(1)}`);
    } else if (digits.startsWith("234") && digits.length >= 13) {
      variants.add(`+${digits}`);
      variants.add(`0${digits.slice(3)}`);
    }
  }
  return Array.from(variants);
}

export default function ProviderScanPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [query, setQuery] = useState("");
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [recentPatients, setRecentPatients] = useState<PatientMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<PatientMatch[]>([]);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handlingScanRef = useRef(false);

  const loadRecentPatients = useCallback(
    async (facId: string) => {
      const { data } = await supabase
        .from("patients")
        .select("id, hp_id, full_name, phone_normalized, sex, date_of_birth")
        .eq("facility_id", facId)
        .order("created_at", { ascending: false })
        .limit(6);
      setRecentPatients((data as PatientMatch[]) ?? []);
    },
    [supabase]
  );

  const runLookup = useCallback(
    async (rawQuery: string, autoOpenSingle = false) => {
      setError("");
      const cleaned = rawQuery.trim();

      if (!cleaned) {
        setError("Type a HealthPad ID, phone number, or patient name.");
        return;
      }

      setSearching(true);
      setSearched(true);

      const phoneVariants = buildPhoneVariants(cleaned);
      const clauses: string[] = [
        `hp_id.ilike.%${cleaned}%`,
        `full_name.ilike.%${cleaned}%`,
      ];

      if (/^[0-9a-f-]{36}$/i.test(cleaned)) {
        clauses.unshift(`id.eq.${cleaned}`);
      }

      for (const pv of phoneVariants) {
        clauses.push(`phone_normalized.ilike.%${pv}%`);
      }

      let qBuilder = supabase
        .from("patients")
        .select("id, hp_id, full_name, phone_normalized, sex, date_of_birth")
        .or(clauses.join(","));

      if (facilityId) {
        qBuilder = qBuilder.eq("facility_id", facilityId);
      }

      const { data, error: dbError } = await qBuilder.limit(10);

      setSearching(false);

      if (dbError) {
        setError(
          dbError.message.includes("does not exist")
            ? "Patient records are not set up yet. You can still add a new patient."
            : dbError.message
        );
        setMatches([]);
        return;
      }

      const rows = (data as PatientMatch[]) ?? [];
      setMatches(rows);

      if (autoOpenSingle && rows.length === 1) {
        router.push(`/provider/patients/${rows[0].id}`);
      }
    },
    [facilityId, router, supabase]
  );

  // Load facility_id + recent folders once
  useEffect(() => {
    let active = true;

    async function loadFacility() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("facility_id")
        .eq("id", user.id)
        .maybeSingle();

      const facId =
        (profile as { facility_id?: string | null } | null)?.facility_id ?? null;
      if (!active) return;
      setFacilityId(facId);
      if (facId) {
        await loadRecentPatients(facId);
      }
    }

    void loadFacility();
    return () => {
      active = false;
    };
  }, [loadRecentPatients, supabase]);

  // Realtime sync: refresh recent folders & active lookup results
  useEffect(() => {
    if (!facilityId) return;

    const channel = supabase
      .channel(`scan-patients-${facilityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "patients",
          filter: `facility_id=eq.${facilityId}`,
        },
        () => {
          void loadRecentPatients(facilityId);
          if (searched && query.trim()) {
            void runLookup(query, false);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facilityId, loadRecentPatients, query, runLookup, searched, supabase]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    await runLookup(query, false);
  }

  async function stopScanner() {
    const instance = scannerRef.current;
    scannerRef.current = null;
    handlingScanRef.current = false;
    setScanning(false);

    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {
      // Ignore teardown errors if the camera already closed
    }
  }

  async function startScanner() {
    setScanError("");
    if (scanning) return;

    try {
      const instance = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = instance;
      handlingScanRef.current = false;
      setScanning(true);

      await instance.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 210, height: 210 } },
        async (decodedText) => {
          if (handlingScanRef.current) return;
          handlingScanRef.current = true;

          const normalized = normalizeScannedValue(decodedText);
          setQuery(normalized);
          await stopScanner();
          await runLookup(normalized, true);
        },
        () => {}
      );
    } catch (err) {
      await stopScanner();
      setScanError(
        err instanceof Error
          ? err.message
          : "Could not open camera. Check browser permission or search by name."
      );
    }
  }

  useEffect(() => {
    return () => {
      void stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            Find or Scan Patient
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Check if the patient already has a folder before creating a new one.
          </p>
        </div>
        <Link
          href="/provider/patients/new"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F8FAFC] self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4 text-[#006EFF]" />
          <span>Add Patient</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleLookup}
          className="lg:col-span-8 rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Search Folders
            </span>
            <span className="text-[11px] text-[#64748B]">
              Stops repeat files
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <MagnifyingGlass className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="HP-204910-NG, 080..., or patient name"
                className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-11 px-5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-60 shrink-0"
            >
              {searching ? "Searching..." : "Find Folder"}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
              <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {searched && !error && (
            <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
              {matches.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0A1628]">
                      No folder found
                    </p>
                    <p className="text-xs text-[#64748B]">
                      You can add a new patient with a HealthPad ID.
                    </p>
                  </div>
                  <Link
                    href={`/provider/patients/new?q=${encodeURIComponent(query.trim())}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold"
                  >
                    <span>Add patient</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] overflow-hidden">
                  {matches.map((m) => (
                    <Link
                      key={m.id}
                      href={`/provider/patients/${m.id}`}
                      className="p-3.5 flex items-center justify-between gap-3 bg-white hover:bg-[#F8FAFC] transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0A1628] group-hover:text-[#006EFF] transition-colors truncate">
                          {m.full_name || "Unnamed Patient"}
                        </p>
                        <p className="text-xs font-mono text-[#64748B] truncate">
                          {m.hp_id || m.id} · {m.phone_normalized || "No phone"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
                          Folder Found
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#006EFF]" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {!searched && recentPatients.length > 0 && (
            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <ClockCounterClockwise className="w-3.5 h-3.5" />
                <span>Recent Clinic Folders</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {recentPatients.map((p) => (
                  <Link
                    key={p.id}
                    href={`/provider/patients/${p.id}`}
                    className="p-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#BFDBFE] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0A1628] truncate">
                        {p.full_name || "Unnamed Patient"}
                      </p>
                      <p className="text-[10px] font-mono text-[#64748B] truncate">
                        {p.hp_id || p.id}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="lg:col-span-4 rounded-xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0A1628]">
                    Scan Card QR
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Reads HealthPad cards
                  </p>
                </div>
              </div>

              {!scanning ? (
                <button
                  type="button"
                  onClick={startScanner}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Open Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopScanner}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                >
                  <Stop weight="fill" className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              )}
            </div>

            <div
              className={`rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden ${
                scanning ? "min-h-[220px]" : "p-3 text-xs text-[#64748B] leading-relaxed"
              }`}
            >
              <div id={SCANNER_ELEMENT_ID} className={scanning ? "w-full" : "hidden"} />
              {!scanning && (
                <span>
                  Point your phone or tablet camera at a printed HealthPad card to
                  open the patient&apos;s folder.
                </span>
              )}
            </div>

            {scanError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700 flex items-start gap-1.5">
                <WarningCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] pt-3 border-t border-[#E2E8F0]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Stays inside your clinic only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
