"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  SquaresFour,
  QrCode,
  UserPlus,
  Scan,
  FolderOpen,
  ChartBar,
  UsersThree,
  Gear,
  LockSimple,
  SignOut,
  List,
  X,
  Hospital,
  ChatsCircle,
  Trash,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import CaraCopilotDrawer from "@/components/provider/CaraCopilotDrawer";
import OfflineSyncBanner from "@/components/provider/OfflineSyncBanner";
import ServiceWorkerRegistrar from "@/components/provider/ServiceWorkerRegistrar";

type StaffProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  facility_id: string | null;
  facility_code: string | null;
  facility_name: string | null;
  has_quick_pin: boolean;
};

type ProfileRow = Omit<StaffProfile, "has_quick_pin"> & {
  quick_pin_hash: string | null;
};

type FacilityMeta = {
  id: string;
  facility_code: string;
  name: string;
  lga_state: string;
  shared_device: boolean;
};

const DEVICE_ID_STORAGE_KEY = "hp_provider_device_id";

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) return existing;

  const generated =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  return generated;
}

const CORE_NAV = [
  { href: "/provider", label: "Overview", icon: SquaresFour },
  { href: "/provider/scan", label: "QR Scan & Lookup", icon: QrCode },
  { href: "/provider/patients/new", label: "Register Patient", icon: UserPlus },
  { href: "/provider/digitize", label: "AI Digitization", icon: Scan },
  { href: "/provider/records", label: "Records Library", icon: FolderOpen },
  { href: "/provider/recovery", label: "Recovery Bin", icon: Trash },
  { href: "/provider/reports", label: "DHIS2 Reports", icon: ChartBar },
];

const OPS_NAV = [
  { href: "/provider/staff", label: "Staff & Invites", icon: UsersThree, headOnly: true },
  { href: "/provider/settings", label: "Settings", icon: Gear, headOnly: false },
];

const ROUTE_TITLES: Record<string, string> = {
  "/provider": "Overview",
  "/provider/scan": "QR Scan & Lookup",
  "/provider/patients/new": "Register Patient",
  "/provider/digitize": "AI Digitization",
  "/provider/records": "Records Library",
  "/provider/recovery": "Recovery Bin",
  "/provider/reports": "DHIS2 Reports",
  "/provider/staff": "Staff & Invites",
  "/provider/settings": "Settings",
};

export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [deviceId, setDeviceId] = useState<string>("");
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [facility, setFacility] = useState<FacilityMeta | null>(null);
  const [recoveryCount, setRecoveryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [caraOpen, setCaraOpen] = useState(false);

  const [deskLocked, setDeskLocked] = useState(false);
  const [lockingDesk, setLockingDesk] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);

  useEffect(() => {
    setDeviceId(getOrCreateDeviceId());
  }, []);

  const refreshRecoveryCount = useCallback(
    async (facId: string) => {
      const [folderRes, fileRes] = await Promise.all([
        supabase
          .from("clinic_folders")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .not("deleted_at", "is", null),
        supabase
          .from("register_extractions")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facId)
          .not("deleted_at", "is", null),
      ]);
      setRecoveryCount((folderRes.count ?? 0) + (fileRes.count ?? 0));
    },
    [supabase]
  );

  // 1. Initial auth, profile, facility, and per-device lock state
  useEffect(() => {
    if (!deviceId) return;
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

      const row = prof as ProfileRow;
      setProfile({
        id: row.id,
        full_name: row.full_name,
        email: row.email,
        role: row.role,
        facility_id: row.facility_id,
        facility_code: row.facility_code,
        facility_name: row.facility_name,
        has_quick_pin: Boolean(row.quick_pin_hash),
      });

      const { data: fac } = await supabase
        .from("facilities")
        .select("id, facility_code, name, lga_state, shared_device")
        .eq("id", prof.facility_id)
        .single();

      if (!active) return;
      if (fac) {
        setFacility(fac);
        void refreshRecoveryCount(fac.id);

        if (fac.shared_device) {
          const { data: lockRow } = await supabase
            .from("device_desk_locks")
            .select("locked")
            .eq("user_id", user.id)
            .eq("device_id", deviceId)
            .maybeSingle();

          if (!active) return;
          setDeskLocked(Boolean(lockRow?.locked));
        } else {
          setDeskLocked(false);
        }
      }

      setLoading(false);
    }

    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [deviceId, refreshRecoveryCount, router, supabase]);

  // 2. Keep auth state synced across tabs, guarded against transient events
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT" && !session) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setDeskLocked(false);
          router.replace("/login");
          router.refresh();
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  // 3. Realtime updates for the signed-in staff profile
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`staff-profile-${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${profile.id}`,
        },
        (payload) => {
          const row = payload.new as ProfileRow;
          if (!row.facility_id) {
            router.replace("/onboarding");
            return;
          }
          setProfile({
            id: row.id,
            full_name: row.full_name,
            email: row.email,
            role: row.role,
            facility_id: row.facility_id,
            facility_code: row.facility_code,
            facility_name: row.facility_name,
            has_quick_pin: Boolean(row.quick_pin_hash),
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [profile?.id, router, supabase]);

  // 4. Realtime updates for THIS device's lock row only
  useEffect(() => {
    if (!profile?.id || !deviceId) return;

    const channel = supabase
      .channel(`device-lock-${profile.id}-${deviceId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "device_desk_locks",
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          const row = payload.new as { device_id?: string; locked?: boolean } | null;
          if (!row || row.device_id !== deviceId) return;
          if (facility?.shared_device) {
            setDeskLocked(Boolean(row.locked));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [deviceId, facility?.shared_device, profile?.id, supabase]);

  // 5. Realtime updates for the active facility metadata
  useEffect(() => {
    if (!facility?.id) return;

    const channel = supabase
      .channel(`facility-meta-${facility.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "facilities",
          filter: `id=eq.${facility.id}`,
        },
        (payload) => {
          const updated = payload.new as FacilityMeta;
          setFacility(updated);
          if (!updated.shared_device) {
            setDeskLocked(false);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [facility?.id, supabase]);

  // 6. Realtime + local-event badge counter for Recovery Bin
  useEffect(() => {
    if (!facility?.id) return;
    const refresh = () => void refreshRecoveryCount(facility.id);

    window.addEventListener("healthpad:recovery-changed", refresh);

    const channel = supabase
      .channel(`recovery-badge-${facility.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "clinic_folders",
          filter: `facility_id=eq.${facility.id}`,
        },
        refresh
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "register_extractions",
          filter: `facility_id=eq.${facility.id}`,
        },
        refresh
      )
      .subscribe();

    return () => {
      window.removeEventListener("healthpad:recovery-changed", refresh);
      void supabase.removeChannel(channel);
    };
  }, [facility?.id, refreshRecoveryCount, supabase]);

  async function handleLockDesk() {
    if (!profile?.facility_id || !deviceId || lockingDesk) return;
    setPinError("");
    setPinInput("");
    setLockingDesk(true);
    setDeskLocked(true);

    const { error } = await supabase.rpc("lock_device_desk", {
      p_facility_id: profile.facility_id,
      p_device_id: deviceId,
    });
    setLockingDesk(false);

    if (error) {
      await supabase.from("device_desk_locks").upsert(
        {
          user_id: profile.id,
          facility_id: profile.facility_id,
          device_id: deviceId,
          locked: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,device_id" }
      );
    }
  }

  async function handleUnlockDesk(e: React.FormEvent) {
    e.preventDefault();
    setPinError("");

    if (!/^\d{4}$/.test(pinInput)) {
      setPinError("Enter your 4-digit shift PIN.");
      return;
    }

    if (!deviceId) return;

    setVerifyingPin(true);
    const { data, error } = await supabase.rpc("unlock_device_desk_with_pin", {
      p_device_id: deviceId,
      p_pin: pinInput,
    });
    setVerifyingPin(false);

    if (error || !data) {
      setPinError("Incorrect PIN. Try again or switch account.");
      return;
    }

    setPinInput("");
    setDeskLocked(false);
  }

  async function handleSignOut() {
    if (deviceId) {
      try {
        await supabase.rpc("clear_device_desk_lock", { p_device_id: deviceId });
      } catch {
        // Non-blocking: still proceed with sign-out
      }
    }
    setDeskLocked(false);
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
          <span className="w-4 h-4 rounded-full border-2 border-[#006EFF] border-t-transparent animate-spin" />
          Syncing facility workspace...
        </div>
      </div>
    );
  }

  const isFacilityHead = profile?.role === "facility_head";
  const visibleOpsNav = OPS_NAV.filter((item) => !item.headOnly || isFacilityHead);
  const pageTitle = ROUTE_TITLES[pathname] ?? "Facility Desk";
  const initials = (profile?.full_name || "ST")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0A1628] text-white select-none">
      {/* Brand header */}
      <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between">
        <Link href="/provider" className="flex items-center">
          <img
            src="/images/logo-white.png"
            alt="HealthPad"
            className="h-5 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact facility & staff card */}
      <div className="px-3 pt-3 pb-2">
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#006EFF]/20 border border-[#006EFF]/30 text-[#6EADFF] text-[11px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <p className="text-xs font-semibold text-white leading-snug">
              {facility?.name || "PHCC Facility"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pl-9">
            <span className="text-[11px] font-mono text-slate-300">
              {facility?.facility_code || "UNASSIGNED"}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-[11px] font-mono text-[#6EADFF]">
              {profile?.role || "staff"}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
        <div className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Clinical Desk
          </p>
          {CORE_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/provider"
                ? pathname === "/provider"
                : pathname.startsWith(item.href);
            const showBadge = item.href === "/provider/recovery" && recoveryCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    weight={active ? "fill" : "regular"}
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[#6EADFF]" : "text-slate-500"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {showBadge && (
                  <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-amber-500 text-[#0A1628] text-[10px] font-bold leading-none">
                    {recoveryCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {isFacilityHead ? "Governance" : "Account"}
          </p>
          {visibleOpsNav.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                <Icon
                  weight={active ? "fill" : "regular"}
                  className={`w-4 h-4 shrink-0 ${
                    active ? "text-[#6EADFF]" : "text-slate-500"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="px-2 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Hospital className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{facility?.lga_state || "Nigeria"}</span>
          </span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
            title="Sign out"
          >
            <SignOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block sticky top-0 h-[100dvh]">
        {SidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[252px] max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </div>
          <button
            type="button"
            aria-label="Dismiss menu"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-[#0A1628]/50"
          />
        </div>
      )}

      <div className="min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2E8F0] text-[#0A1628]"
              aria-label="Open navigation"
            >
              <List className="w-4 h-4" />
            </button>
            <h1 className="text-sm font-semibold text-[#0A1628] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCaraOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#BFDBFE] bg-[#EFF6FF] text-[#006EFF] hover:bg-[#DBEAFE]"
            >
              <ChatsCircle weight="fill" className="w-3.5 h-3.5" />
              <span>Cara</span>
            </button>

            {facility?.shared_device && (
              <button
                type="button"
                disabled={lockingDesk}
                onClick={() => void handleLockDesk()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E8F0] bg-white text-[#0A1628] hover:bg-[#F8FAFC] disabled:opacity-60"
              >
                <LockSimple className="w-3.5 h-3.5 text-[#475569]" />
                <span>Lock Desk</span>
              </button>
            )}

            <Link
              href="/provider/patients/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#006EFF] text-white hover:bg-[#0058CC]"
            >
              + New Patient
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
          <ServiceWorkerRegistrar />
          <OfflineSyncBanner />
          {children}
        </main>
      </div>

      <CaraCopilotDrawer open={caraOpen} onClose={() => setCaraOpen(false)} />

      {deskLocked && (
        <div className="fixed inset-0 z-50 bg-[#0A1628]/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#006EFF] flex items-center justify-center">
                <LockSimple className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#0A1628]">
                  Shared Desk Locked
                </h2>
                <p className="text-xs text-[#64748B]">
                  {profile?.full_name} · {profile?.role}
                </p>
              </div>
            </div>

            {!profile?.has_quick_pin ? (
              <div className="space-y-3 text-xs text-[#475569]">
                <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                  No 4-digit shift PIN is configured yet. Set one in{" "}
                  <Link
                    href="/provider/settings"
                    onClick={() => setDeskLocked(false)}
                    className="font-semibold underline"
                  >
                    Settings
                  </Link>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full h-9 rounded-lg bg-[#0A1628] text-white font-medium"
                >
                  Switch staff account
                </button>
              </div>
            ) : (
              <form onSubmit={handleUnlockDesk} className="space-y-3">
                {pinError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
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
                  className="w-full h-11 rounded-lg border border-[#CBD5E1] text-center text-lg font-mono tracking-[0.5em] focus:outline-none focus:border-[#006EFF]"
                />
                <button
                  type="submit"
                  disabled={verifyingPin}
                  className="w-full h-9 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] disabled:opacity-60"
                >
                  {verifyingPin ? "Verifying..." : "Unlock desk"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full text-xs text-[#64748B] hover:text-[#0A1628]"
                >
                  Sign in with another account
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
