"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  QrCode,
  MagnifyingGlass,
  UserPlus,
  ShieldCheck,
  WarningCircle,
  ArrowRight,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type PatientMatch = {
  id: string;
  healthpad_id?: string | null;
  full_name?: string | null;
  phone?: string | null;
  sex?: string | null;
  date_of_birth?: string | null;
};

export default function ProviderScanPage() {
  const supabase = useMemo(() => createClient(), []);

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<PatientMatch[]>([]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const cleaned = query.trim();

    if (!cleaned) {
      setError("Enter an HP-XXXX-NG ID, phone number, or patient name.");
      return;
    }

    setSearching(true);
    setSearched(true);

    const { data, error: dbError } = await supabase
      .from("patients")
      .select("id, healthpad_id, full_name, phone, sex, date_of_birth")
      .or(
        `healthpad_id.ilike.%${cleaned}%,phone.ilike.%${cleaned}%,full_name.ilike.%${cleaned}%`
      )
      .limit(10);

    setSearching(false);

    if (dbError) {
      setError(
        dbError.message.includes("does not exist")
          ? "Patients table is not migrated yet. You can still proceed to duplicate-guarded intake."
          : dbError.message
      );
      setMatches([]);
      return;
    }

    setMatches(data ?? []);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            QR Scan &amp; Lookup
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Verify an existing lifelong HP-XXXX-NG ID before opening a new clinic folder.
          </p>
        </div>
        <Link
          href="/provider/patients/new"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:bg-[#F8FAFC] self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4 text-[#006EFF]" />
          <span>New Patient</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleLookup}
          className="lg:col-span-8 rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Registry Lookup
            </span>
            <span className="text-[11px] text-[#64748B]">
              Pre-intake duplicate guard
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <MagnifyingGlass className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="HP-2049-NG, 080..., or patient name"
                className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-11 px-5 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-60 shrink-0"
            >
              {searching ? "Checking..." : "Verify ID"}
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
                      No matching patient folder found
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Safe to register a new HP-XXXX-NG profile.
                    </p>
                  </div>
                  <Link
                    href={`/provider/patients/new?q=${encodeURIComponent(query.trim())}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold"
                  >
                    <span>Register patient</span>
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
                          {m.healthpad_id || m.id} · {m.phone || "No phone"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
                          Existing Folder
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#006EFF]" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>

        <div className="lg:col-span-4 rounded-xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-[#0A1628]">
              Camera QR Scanner
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Ready for camera/BarcodeDetector integration on clinic tablets so
              front-desk clerks can scan printed HP cards in one tap.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] pt-3 border-t border-[#E2E8F0]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Every lookup is facility-scoped</span>
          </div>
        </div>
      </div>
    </div>
  );
}
