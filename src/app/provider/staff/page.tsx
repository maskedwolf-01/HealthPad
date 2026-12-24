"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  UsersThree,
  Key,
  Copy,
  Check,
  LockSimple,
  ShieldCheck,
  Prohibit,
  Pause,
  ArrowCounterClockwise,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type StaffMember = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  membership_status: string;
  has_pin: boolean;
};

type StaffRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  membership_status: string;
  quick_pin_hash: string | null;
};

const ROLE_LABELS: Record<string, string> = {
  facility_head: "Officer-in-Charge",
  clerk: "Records Clerk",
  nurse: "CHEW / Nurse",
  clinician: "Clinician",
  data_officer: "Records & Reports Officer",
};

const STATUS_BADGE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  suspended: "bg-amber-50 text-amber-800",
  revoked: "bg-red-50 text-red-700",
};

function sanitizeMembers(rows: StaffRow[]): StaffMember[] {
  return rows.map(({ quick_pin_hash, ...rest }) => ({
    ...rest,
    has_pin: Boolean(quick_pin_hash),
  }));
}

export default function ProviderStaffPage() {
  const supabase = useMemo(() => createClient(), []);

  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [currentRole, setCurrentRole] = useState<string>("");
  const [facilityId, setFacilityId] = useState<string>("");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite generator
  const [inviteRole, setInviteRole] = useState("clerk");
  const [expiresHours, setExpiresHours] = useState(48);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [generatedExpiresAt, setGeneratedExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [inviteError, setInviteError] = useState("");

  // Quick PIN setup
  const [pin, setPin] = useState("");
  const [pinStatus, setPinStatus] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  // Access management
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string>("");

  const loadRoster = useCallback(
    async (facId: string, userId?: string) => {
      const { data: members } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, membership_status, quick_pin_hash")
        .eq("facility_id", facId)
        .order("full_name", { ascending: true });

      if (members) {
        const rows = members as StaffRow[];
        setStaff(sanitizeMembers(rows));
        if (userId) {
          const me = rows.find((r) => r.id === userId);
          if (me?.role) setCurrentRole(me.role);
        }
      }
    },
    [supabase]
  );

  // Initial load
  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) {
        setLoading(false);
        return;
      }
      setCurrentUserId(user.id);

      const { data: me } = await supabase
        .from("profiles")
        .select("role, facility_id")
        .eq("id", user.id)
        .single();

      if (!me?.facility_id || !active) {
        setLoading(false);
        return;
      }
      setCurrentRole(me.role);
      setFacilityId(me.facility_id);

      await loadRoster(me.facility_id, user.id);
      if (active) setLoading(false);
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadRoster, supabase]);

  // Realtime subscription: keep clinic team roster & current role live
  useEffect(() => {
    if (!facilityId) return;

    const channel = supabase
      .channel(`facility-staff-${facilityId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `facility_id=eq.${facilityId}`,
        },
        () => {
          void loadRoster(facilityId, currentUserId || undefined);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, facilityId, loadRoster, supabase]);

  async function handleGenerateInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError("");
    setCopied(false);
    setCreatingInvite(true);

    const res = await fetch("/api/facility/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        default_role: inviteRole,
        expires_in_hours: expiresHours,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      code?: string;
      expires_at?: string;
      error?: string;
    };

    setCreatingInvite(false);

    if (!res.ok || !data.code) {
      setInviteError(data.error || "Could not create a join code.");
      return;
    }

    setGeneratedCode(data.code);
    setGeneratedExpiresAt(data.expires_at ?? null);
  }

  function handleCopyInvite() {
    if (!generatedCode) return;
    const shareUrl = `${window.location.origin}/join?code=${generatedCode}`;
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    setPinStatus("");
    if (!/^\d{4}$/.test(pin)) {
      setPinStatus("Enter 4 numbers only.");
      return;
    }

    setSavingPin(true);
    const { error } = await supabase.rpc("set_staff_quick_pin", {
      p_pin: pin,
    });
    setSavingPin(false);

    if (error) {
      setPinStatus(error.message);
      return;
    }

    if (facilityId && currentUserId) {
      await supabase.from("audit_logs").insert({
        facility_id: facilityId,
        actor_id: currentUserId,
        action: "staff.quick_pin_updated",
        entity_type: "profile",
        entity_id: currentUserId,
      });
    }

    setPin("");
    setPinStatus("Shift PIN saved.");
    setStaff((prev) =>
      prev.map((m) => (m.id === currentUserId ? { ...m, has_pin: true } : m))
    );
    if (facilityId) {
      void loadRoster(facilityId, currentUserId || undefined);
    }
  }

  async function handleAccessChange(
    member: StaffMember,
    nextStatus: "active" | "suspended" | "revoked"
  ) {
    setActionMessage("");
    const verb =
      nextStatus === "revoked"
        ? "revoke clinic access for"
        : nextStatus === "suspended"
          ? "suspend"
          : "reinstate";

    if (
      nextStatus === "revoked" &&
      !window.confirm(
        `Revoke ${member.full_name || member.email || "this staff member"}'s access to this clinic? Their past visit notes and audit logs stay intact.`
      )
    ) {
      return;
    }

    setBusyMemberId(member.id);
    const res = await fetch("/api/facility/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        member_id: member.id,
        membership_status: nextStatus,
        reason: `Officer-in-Charge chose to ${verb} access`,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusyMemberId(null);

    if (!res.ok) {
      setActionMessage(data.error || "Could not update staff access.");
      return;
    }

    setActionMessage(
      nextStatus === "revoked"
        ? `Revoked access for ${member.full_name || member.email}.`
        : nextStatus === "suspended"
          ? `Suspended ${member.full_name || member.email}.`
          : `Reinstated ${member.full_name || member.email}.`
    );

    if (nextStatus === "revoked") {
      setStaff((prev) => prev.filter((m) => m.id !== member.id));
    } else {
      setStaff((prev) =>
        prev.map((m) =>
          m.id === member.id
            ? { ...m, membership_status: nextStatus, has_pin: false }
            : m
        )
      );
    }
  }

  const isHead = currentRole === "facility_head";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0A1628]">
            Clinic Team &amp; Invites
          </h1>
          <p className="text-sm text-[#475569]">
            Add staff with a one-time code, set a shift PIN for shared tablets,
            and manage clinic access.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Invite Generator (facility_head only) */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Key weight="duotone" className="w-5 h-5 text-[#006EFF]" />
            <h2 className="text-base font-bold text-[#0A1628]">
              Invite a Staff Member
            </h2>
          </div>

          {!isHead ? (
            <p className="text-sm text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
              Only the Officer-in-Charge can create join codes for this clinic.
            </p>
          ) : (
            <form onSubmit={handleGenerateInvite} className="space-y-4">
              {inviteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {inviteError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0A1628]">
                    Role
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white"
                  >
                    <option value="clerk">Records Clerk</option>
                    <option value="nurse">CHEW / Nurse</option>
                    <option value="clinician">Clinician</option>
                    <option value="data_officer">Records &amp; Reports Officer</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#0A1628]">
                    Valid For
                  </label>
                  <select
                    value={expiresHours}
                    onChange={(e) => setExpiresHours(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white"
                  >
                    <option value={12}>12 hours</option>
                    <option value={24}>24 hours</option>
                    <option value={48}>48 hours</option>
                    <option value={168}>7 days</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingInvite || !facilityId}
                className="px-5 py-2.5 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] disabled:opacity-60"
              >
                {creatingInvite ? "Creating code..." : "Create join code"}
              </button>

              {generatedCode && (
                <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
                      One-time code (works once)
                    </p>
                    <p className="text-2xl font-mono font-bold tracking-widest text-[#0A1628]">
                      {generatedCode}
                    </p>
                    {generatedExpiresAt && (
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        Expires {new Date(generatedExpiresAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#CBD5E1] text-xs font-bold text-[#0A1628] hover:border-[#006EFF]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Link copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy join link</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          )}
        </section>

        {/* Quick Shift PIN Setup */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <LockSimple weight="duotone" className="w-5 h-5 text-[#006EFF]" />
            <h2 className="text-base font-bold text-[#0A1628]">Shift PIN</h2>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            Unlock shared clinic tablets between shifts without typing your full
            password.
          </p>

          <form onSubmit={handleSavePin} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="4-digit PIN"
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm font-mono tracking-widest focus:outline-none focus:border-[#006EFF]"
            />
            {pinStatus && (
              <p className="text-xs font-semibold text-[#006EFF]">{pinStatus}</p>
            )}
            <button
              type="submit"
              disabled={savingPin}
              className="w-full h-10 rounded-full bg-[#0A1628] text-white text-sm font-bold hover:bg-[#1E293B] disabled:opacity-60"
            >
              {savingPin ? "Saving..." : "Save PIN"}
            </button>
          </form>
        </section>
      </div>

      {/* Facility Staff Roster */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UsersThree weight="duotone" className="w-5 h-5 text-[#006EFF]" />
            <h2 className="text-base font-bold text-[#0A1628]">
              Team List ({staff.length})
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
            <ShieldCheck className="w-4 h-4 text-[#006EFF]" />
            This clinic only
          </span>
        </div>

        {actionMessage && (
          <div className="px-5 py-2.5 bg-[#EFF6FF] border-b border-[#BFDBFE] text-xs font-medium text-[#0A1628]">
            {actionMessage}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs uppercase tracking-wider text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">PIN</th>
                <th className="px-5 py-3">Status</th>
                {isHead && <th className="px-5 py-3 text-right">Access</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading && staff.length === 0 ? (
                <tr>
                  <td
                    colSpan={isHead ? 5 : 4}
                    className="px-5 py-6 text-center text-xs text-[#64748B]"
                  >
                    Loading team list...
                  </td>
                </tr>
              ) : (
                staff.map((m) => {
                  const isSelf = m.id === currentUserId;
                  const busy = busyMemberId === m.id;
                  return (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#0A1628]">
                          {m.full_name || "Unnamed Staff"}
                        </p>
                        <p className="text-xs text-[#64748B]">{m.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-[#0A1628]">
                        {ROLE_LABELS[m.role] ?? m.role}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {m.has_pin ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                            PIN Set
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                            Not set
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span
                          className={`px-2.5 py-1 rounded-full font-semibold capitalize ${
                            STATUS_BADGE[m.membership_status] ??
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {m.membership_status}
                        </span>
                      </td>
                      {isHead && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                          {isSelf ? (
                            <span className="text-[11px] text-[#94A3B8]">You</span>
                          ) : (
                            <>
                              {m.membership_status === "suspended" ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleAccessChange(m, "active")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <ArrowCounterClockwise className="w-3.5 h-3.5" />
                                  <span>Reinstate</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleAccessChange(m, "suspended")
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Suspend</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleAccessChange(m, "revoked")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                <Prohibit className="w-3.5 h-3.5" />
                                <span>Revoke</span>
                              </button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
