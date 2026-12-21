"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  SquaresFour,
  QrCode,
  UserPlus,
  Scan,
  ChartBar,
  UsersThree,
  LockSimple,
  SignOut,
  List,
  X,
  ShieldCheck,
  Hospital,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type StaffProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  facility_id: string | null;
  facility_code: string | null;
  facility_name: string | null;
  quick_pin_hash: string | null;
};

type FacilityMeta = {
  id: string;
  facility_code: string;
  name: string;
  lga_state: string;
  shared_device: boolean;
};

const NAV_ITEMS = [
  { href: "/provider", label: "Overview", icon: SquaresFour },
  { href: "/provider/scan", label: "QR Scan & Lookup", icon: QrCode },
  { href: "/provider/patients/new", label: "Register Patient", icon: UserPlus },
  { href: "/provider/digitize", label: "AI Digitization", icon: Scan },
  { href: "/provider/reports", label: "DHIS2 Reports", icon: ChartBar },
  { href: "/provider/staff", label: "Staff & Invites", icon: UsersThree },
];

export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [facility, setFacility] = useState<FacilityMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Shared-device shift lock state
  const [deskLocked, setDeskLocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadWorkspace() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, facility_id, facility_code, facility_name, quick_pin_hash"
        )
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (!prof?.facility_id) {
        router.replace("/onboarding");
        return;
      }

      setProfile(prof);

      const { data: fac } = await supabase
        .from("facilities")
        .select("id, facility_code, name, lga_state, shared_device")
        .eq("id", prof.facility_id)
        .single();

      if (!active) return;
      if (fac) setFacility(fac);

      setLoading(false);
    }

    loadWorkspace();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function handleUnlockDesk(e: React.FormEvent) {
    e.preventDefault();
    setPinError("");

    if (!/^\d{4}$/.test(pinInput)) {
      setPinError("Enter your 4-digit shift PIN.");
      return;
    }

    setVerifyingPin(true);
    const { data, error } = await supabase.rpc("verify_staff_quick_pin", {
      p_pin: pinInput,
    });
    setVerifyingPin(false);

    if (error || !data) {
      setPinError("Incorrect PIN. Try again or switch staff account.");
      return;
    }

    setPinInput("");
    setDeskLocked(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#0A1628]">
          <span className="w-5 h-5 rounded-full border-2 border-[#006EFF] border-t-transparent animate-spin" />
          Loading PHCC workspace...
        </div>
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0A1628] text-white">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Link href="/provider" className="flex items-center gap-2.5">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-6 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden text-slate-300 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {facility && (
        <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6EADFF]">
            <Hospital weight="duotone" className="w-4 h-4 shrink-0" />
            <span>{facility.facility_code}</span>
          </div>
          <p className="text-sm font-bold text-white leading-snug line-clamp-2">
            {facility.name}
          </p>
          <p className="text-xs text-slate-400">{facility.lga_state}</p>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/provider"
              ? pathname === "/provider"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-[#006EFF] text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon
                weight={isActive ? "fill" : "duotone"}
                className="w-5 h-5 shrink-0"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">
              {profile?.full_name || "Staff Member"}
            </p>
            <p className="text-[11px] font-mono text-[#6EADFF] truncate">
              {profile?.role || "staff"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            title="Sign out"
          >
            <SignOut className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck weight="fill" className="w-3.5 h-3.5 text-[#6EADFF]" />
          <span>NDPA Audit Attribution Active</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-[100dvh]">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[272px] max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </div>
          <button
            type="button"
            aria-label="Dismiss menu"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-[#0A1628]/60 backdrop-blur-[1px]"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-[#0A1628]"
              aria-label="Open navigation"
            >
              <List className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#64748B] truncate">
                {facility ? `${facility.name} · ${facility.facility_code}` : "PHCC Workspace"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {facility?.shared_device && (
              <button
                type="button"
                onClick={() => {
                  setPinError("");
                  setPinInput("");
                  setDeskLocked(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#006EFF] hover:text-[#006EFF] transition-colors"
              >
                <LockSimple weight="bold" className="w-3.5 h-3.5" />
                <span>Lock Desk</span>
              </button>
            )}
            <Link
              href="/provider/patients/new"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#006EFF] text-white hover:bg-[#0058CC] transition-colors"
            >
              + New Patient
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Shared-Device Shift PIN Lock Modal */}
      {deskLocked && (
        <div className="fixed inset-0 z-50 bg-[#0A1628]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
                <LockSimple weight="duotone" className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Shared Desk Locked
                </h2>
                <p className="text-xs text-[#64748B]">
                  {profile?.full_name} ({profile?.role})
                </p>
              </div>
            </div>

            {!profile?.quick_pin_hash ? (
              <div className="space-y-3 text-xs text-[#475569]">
                <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                  No 4-digit quick PIN is set for your account yet. Set one in{" "}
                  <Link
                    href="/provider/staff"
                    onClick={() => setDeskLocked(false)}
                    className="font-bold underline"
                  >
                    Staff &amp; Invites
                  </Link>{" "}
                  to use instant shift unlock.
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full h-10 rounded-full bg-[#0A1628] text-white font-bold"
                >
                  Switch staff account
                </button>
              </div>
            ) : (
              <form onSubmit={handleUnlockDesk} className="space-y-3">
                {pinError && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
                    {pinError}
                  </p>
                )}
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pinInput}
                  onChange={(e) =>
                    setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="••••"
                  className="w-full h-12 rounded-xl border border-[#CBD5E1] text-center text-xl font-mono tracking-[0.5em] focus:outline-none focus:border-[#006EFF]"
                />
                <button
                  type="submit"
                  disabled={verifyingPin}
                  className="w-full h-10 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] disabled:opacity-60"
                >
                  {verifyingPin ? "Verifying..." : "Unlock desk"}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full text-xs font-semibold text-[#64748B] hover:text-[#0A1628] pt-1"
                >
                  Different staff member? Sign in with another account
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
