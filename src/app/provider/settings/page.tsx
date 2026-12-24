"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  User,
  Key,
  LockSimple,
  Hospital,
  CheckCircle,
  WarningCircle,
  ShieldCheck,
  UsersThree,
  Database,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { NHMIS_SUBMISSION_DAY_DEADLINE } from "@/lib/nhmis/catalog";

type StaffProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  facility_id: string | null;
  has_quick_pin: boolean;
};

type FacilityMeta = {
  id: string;
  facility_code: string;
  dhis2_org_unit_uid: string | null;
  name: string;
  lga_state: string;
  ward_name?: string | null;
  facility_level?: string | null;
  nhmis_submission_day?: number | null;
  shared_device: boolean;
};

const ROLE_LABELS: Record<string, string> = {
  facility_head: "Officer-in-Charge",
  clerk: "Records Clerk",
  nurse: "CHEW / Nurse",
  clinician: "Clinician",
  data_officer: "Records & Reports Officer",
};

export default function ProviderSettingsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [facility, setFacility] = useState<FacilityMeta | null>(null);

  // Personal profile
  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Shift PIN
  const [pin, setPin] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [sendingRecovery, setSendingRecovery] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Facility details & NHMIS metadata (facility_head only)
  const [facilityName, setFacilityName] = useState("");
  const [dhis2OrgUnitUid, setDhis2OrgUnitUid] = useState("");
  const [lgaState, setLgaState] = useState("");
  const [wardName, setWardName] = useState("");
  const [facilityLevel, setFacilityLevel] = useState("Primary");
  const [submissionDay, setSubmissionDay] = useState(String(NHMIS_SUBMISSION_DAY_DEADLINE));
  const [sharedDevice, setSharedDevice] = useState(false);
  const [savingFacility, setSavingFacility] = useState(false);
  const [facilityMsg, setFacilityMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !active) {
        setLoading(false);
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, facility_id, quick_pin_hash")
        .eq("id", user.id)
        .single();

      if (!active || !prof) {
        setLoading(false);
        return;
      }

      const staffProfile: StaffProfile = {
        id: prof.id,
        full_name: prof.full_name,
        email: prof.email,
        role: prof.role,
        facility_id: prof.facility_id,
        has_quick_pin: Boolean(prof.quick_pin_hash),
      };
      setProfile(staffProfile);
      setFullName(prof.full_name || "");

      if (prof.facility_id) {
        const { data: fac } = await supabase
          .from("facilities")
          .select(
            "id, facility_code, dhis2_org_unit_uid, name, lga_state, ward_name, facility_level, nhmis_submission_day, shared_device"
          )
          .eq("id", prof.facility_id)
          .single();

        if (active && fac) {
          const meta = fac as FacilityMeta;
          setFacility(meta);
          setFacilityName(meta.name || "");
          setDhis2OrgUnitUid(meta.dhis2_org_unit_uid || "");
          setLgaState(meta.lga_state || "");
          setWardName(meta.ward_name || "");
          setFacilityLevel(meta.facility_level || "Primary");
          setSubmissionDay(
            String(meta.nhmis_submission_day ?? NHMIS_SUBMISSION_DAY_DEADLINE)
          );
          setSharedDevice(Boolean(meta.shared_device));
        }
      }

      if (active) setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setProfileMsg(null);

    const trimmed = fullName.trim();
    if (!trimmed) {
      setProfileMsg({ type: "err", text: "Enter your full name." });
      return;
    }

    setSavingProfile(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: trimmed })
      .eq("id", profile.id);
    setSavingProfile(false);

    if (error) {
      setProfileMsg({ type: "err", text: error.message });
      return;
    }

    if (profile.facility_id) {
      await supabase.from("audit_logs").insert({
        facility_id: profile.facility_id,
        actor_id: profile.id,
        action: "profile.name_updated",
        entity_type: "profile",
        entity_id: profile.id,
        metadata: { full_name: trimmed },
      });
    }

    setProfile((prev) => (prev ? { ...prev, full_name: trimmed } : prev));
    setProfileMsg({ type: "ok", text: "Name updated." });
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    setPinMsg(null);

    if (!/^\d{4}$/.test(pin)) {
      setPinMsg({ type: "err", text: "Enter exactly 4 digits." });
      return;
    }

    setSavingPin(true);
    const { error } = await supabase.rpc("set_staff_quick_pin", {
      p_pin: pin,
    });
    setSavingPin(false);

    if (error) {
      setPinMsg({ type: "err", text: error.message });
      return;
    }

    setPin("");
    setProfile((prev) => (prev ? { ...prev, has_quick_pin: true } : prev));
    setPinMsg({ type: "ok", text: "4-digit shift PIN saved." });
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);

    if (!profile?.email) {
      setPasswordMsg({
        type: "err",
        text: "No email address found for this account.",
      });
      return;
    }

    if (!currentPassword) {
      setPasswordMsg({
        type: "err",
        text: "Enter your current password to confirm this change.",
      });
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMsg({
        type: "err",
        text: "New password must be at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "err", text: "New passwords do not match." });
      return;
    }

    setSavingPassword(true);

    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password: currentPassword,
    });

    if (reauthError) {
      setSavingPassword(false);
      setPasswordMsg({
        type: "err",
        text: "Current password is incorrect.",
      });
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setSavingPassword(false);

    if (error) {
      setPasswordMsg({ type: "err", text: error.message });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMsg({ type: "ok", text: "Password updated successfully." });
  }

  async function handleSendRecoveryEmail() {
    if (!profile?.email) return;
    setPasswordMsg(null);
    setSendingRecovery(true);

    const { error } = await supabase.auth.resetPasswordForEmail(profile.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/provider/settings`,
    });
    setSendingRecovery(false);

    if (error) {
      setPasswordMsg({ type: "err", text: error.message });
      return;
    }

    setPasswordMsg({
      type: "ok",
      text: `Recovery link sent to ${profile.email}. Check your inbox.`,
    });
  }

  async function handleSaveFacility(e: React.FormEvent) {
    e.preventDefault();
    if (!facility || profile?.role !== "facility_head") return;
    setFacilityMsg(null);

    const trimmedName = facilityName.trim();
    const trimmedLocation = lgaState.trim();
    const trimmedWard = wardName.trim() || null;
    const trimmedOrgUnitUid = dhis2OrgUnitUid.trim() || null;
    const parsedDay = Math.min(28, Math.max(1, Number(submissionDay) || NHMIS_SUBMISSION_DAY_DEADLINE));

    if (!trimmedName) {
      setFacilityMsg({ type: "err", text: "Clinic name cannot be empty." });
      return;
    }

    setSavingFacility(true);
    const { error } = await supabase
      .from("facilities")
      .update({
        name: trimmedName,
        dhis2_org_unit_uid: trimmedOrgUnitUid,
        lga_state: trimmedLocation,
        ward_name: trimmedWard,
        facility_level: facilityLevel,
        nhmis_submission_day: parsedDay,
        shared_device: sharedDevice,
      })
      .eq("id", facility.id);
    setSavingFacility(false);

    if (error) {
      setFacilityMsg({ type: "err", text: error.message });
      return;
    }

    if (profile?.id) {
      await supabase.from("audit_logs").insert({
        facility_id: facility.id,
        actor_id: profile.id,
        action: "facility.metadata_updated",
        entity_type: "facility",
        entity_id: facility.id,
        metadata: {
          name: trimmedName,
          dhis2_org_unit_uid: trimmedOrgUnitUid,
          ward_name: trimmedWard,
          facility_level: facilityLevel,
          nhmis_submission_day: parsedDay,
          shared_device: sharedDevice,
        },
      });
    }

    setFacility((prev) =>
      prev
        ? {
            ...prev,
            name: trimmedName,
            dhis2_org_unit_uid: trimmedOrgUnitUid,
            lga_state: trimmedLocation,
            ward_name: trimmedWard,
            facility_level: facilityLevel,
            nhmis_submission_day: parsedDay,
            shared_device: sharedDevice,
          }
        : prev
    );
    setDhis2OrgUnitUid(trimmedOrgUnitUid || "");
    setSubmissionDay(String(parsedDay));
    setFacilityMsg({ type: "ok", text: "Clinic details & NHMIS metadata saved." });
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-[#64748B]">
        Loading settings...
      </div>
    );
  }

  const isHead = profile?.role === "facility_head";
  const effectiveOrgUnit = dhis2OrgUnitUid.trim() || facility?.facility_code || "PHCC-NG";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0A1628]">
          Settings
        </h1>
        <p className="text-sm text-[#475569]">
          Manage your account, password, shift PIN
          {isHead ? ", and clinic NHMIS metadata." : "."}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Account & Name */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <User weight="duotone" className="w-5 h-5 text-[#006EFF]" />
            <h2 className="text-base font-bold text-[#0A1628]">My Account</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0A1628]">
                  Role
                </label>
                <input
                  type="text"
                  readOnly
                  value={ROLE_LABELS[profile?.role || ""] ?? profile?.role ?? ""}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#475569]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Email Address
              </label>
              <input
                type="email"
                readOnly
                value={profile?.email || ""}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#475569]"
              />
            </div>

            {profileMsg && (
              <p
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  profileMsg.type === "ok" ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {profileMsg.type === "ok" ? (
                  <CheckCircle weight="fill" className="w-4 h-4" />
                ) : (
                  <WarningCircle weight="fill" className="w-4 h-4" />
                )}
                <span>{profileMsg.text}</span>
              </p>
            )}

            <div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-full bg-[#006EFF] text-white text-xs font-bold hover:bg-[#0058CC] disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Name"}
              </button>
            </div>
          </form>
        </section>

        {/* Quick Shift PIN */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <LockSimple weight="duotone" className="w-5 h-5 text-[#006EFF]" />
              <h2 className="text-base font-bold text-[#0A1628]">Shift PIN</h2>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                profile?.has_quick_pin
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {profile?.has_quick_pin ? "Set" : "Not set"}
            </span>
          </div>

          <p className="text-xs text-[#475569] leading-relaxed">
            Set a 4-digit PIN to quickly unlock shared clinic tablets without
            entering your full password.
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

            {pinMsg && (
              <p
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  pinMsg.type === "ok" ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {pinMsg.type === "ok" ? (
                  <CheckCircle weight="fill" className="w-4 h-4" />
                ) : (
                  <WarningCircle weight="fill" className="w-4 h-4" />
                )}
                <span>{pinMsg.text}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={savingPin}
              className="w-full h-10 rounded-full bg-[#0A1628] text-white text-xs font-bold hover:bg-[#1E293B] disabled:opacity-60"
            >
              {savingPin ? "Saving..." : profile?.has_quick_pin ? "Update PIN" : "Save PIN"}
            </button>
          </form>
        </section>
      </div>

      {/* Password Change */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Key weight="duotone" className="w-5 h-5 text-[#006EFF]" />
          <h2 className="text-base font-bold text-[#0A1628]">Change Password</h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0A1628]">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Verify your current password"
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
              />
            </div>
          </div>

          {passwordMsg && (
            <p
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                passwordMsg.type === "ok" ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {passwordMsg.type === "ok" ? (
                <CheckCircle weight="fill" className="w-4 h-4" />
              ) : (
                <WarningCircle weight="fill" className="w-4 h-4" />
              )}
              <span>{passwordMsg.text}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 rounded-full bg-[#006EFF] text-white text-xs font-bold hover:bg-[#0058CC] disabled:opacity-60"
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>

            <button
              type="button"
              disabled={sendingRecovery}
              onClick={() => void handleSendRecoveryEmail()}
              className="px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0A1628] hover:border-[#006EFF] disabled:opacity-60"
            >
              {sendingRecovery ? "Sending email..." : "Send recovery email instead"}
            </button>
          </div>
        </form>
      </section>

      {/* Clinic Details & NHMIS Metadata (editable by facility_head only) */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Hospital weight="duotone" className="w-5 h-5 text-[#006EFF]" />
            <h2 className="text-base font-bold text-[#0A1628]">
              Clinic Details &amp; NHMIS Metadata
            </h2>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
            <ShieldCheck className="w-4 h-4 text-[#006EFF]" />
            {isHead ? "Editable by Officer-in-Charge" : "Read-only for staff"}
          </span>
        </div>

        <form onSubmit={handleSaveFacility} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#0A1628]">
                Clinic Name
              </label>
              <input
                type="text"
                readOnly={!isHead}
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  isHead
                    ? "border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Facility Code
              </label>
              <input
                type="text"
                readOnly
                value={facility?.facility_code || ""}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm font-mono text-[#475569]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                LGA / State
              </label>
              <input
                type="text"
                readOnly={!isHead}
                value={lgaState}
                onChange={(e) => setLgaState(e.target.value)}
                placeholder="e.g. Kaduna North, Kaduna"
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  isHead
                    ? "border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Ward
              </label>
              <input
                type="text"
                readOnly={!isHead}
                value={wardName}
                onChange={(e) => setWardName(e.target.value)}
                placeholder="e.g. Turaki A"
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  isHead
                    ? "border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Care Level
              </label>
              <select
                disabled={!isHead}
                value={facilityLevel}
                onChange={(e) => setFacilityLevel(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#CBD5E1] text-sm bg-white disabled:bg-[#F8FAFC]"
              >
                <option value="Primary">Primary (PHCC)</option>
                <option value="Secondary">Secondary (General)</option>
                <option value="Tertiary">Tertiary</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A1628]">
                Monthly Deadline Day
              </label>
              <input
                type="number"
                min={1}
                max={28}
                readOnly={!isHead}
                value={submissionDay}
                onChange={(e) => setSubmissionDay(e.target.value)}
                className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono ${
                  isHead
                    ? "border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                }`}
              />
            </div>
          </div>

          <div className="space-y-1 max-w-xl">
            <label className="text-xs font-semibold text-[#0A1628]">
              DHIS2 OrgUnit UID (optional)
            </label>
            <input
              type="text"
              readOnly={!isHead}
              value={dhis2OrgUnitUid}
              onChange={(e) => setDhis2OrgUnitUid(e.target.value)}
              placeholder="e.g. DiszpKrYNg8 (defaults to Facility Code)"
              className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono ${
                isHead
                  ? "border-[#CBD5E1] focus:outline-none focus:border-[#006EFF]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              }`}
            />
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] pt-0.5">
              <Database className="w-3.5 h-3.5 text-[#006EFF]" />
              <span>
                Active export orgUnit:{" "}
                <strong className="font-mono text-[#0A1628]">
                  {effectiveOrgUnit}
                </strong>
              </span>
            </p>
          </div>

          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border ${
              isHead
                ? "border-[#E2E8F0] bg-[#F8FAFC] cursor-pointer"
                : "border-[#E2E8F0] bg-[#F8FAFC] opacity-75"
            }`}
          >
            <input
              type="checkbox"
              disabled={!isHead}
              checked={sharedDevice}
              onChange={(e) => setSharedDevice(e.target.checked)}
              className="mt-0.5 rounded border-[#CBD5E1] text-[#006EFF] focus:ring-[#006EFF]"
            />
            <div className="text-xs">
              <p className="font-semibold text-[#0A1628]">
                Shared clinic tablet mode
              </p>
              <p className="text-[#64748B]">
                Shows the <strong>Lock Desk</strong> button in the header so
                staff can switch shifts using their 4-digit PIN.
              </p>
            </div>
          </label>

          {facilityMsg && (
            <p
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                facilityMsg.type === "ok" ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {facilityMsg.type === "ok" ? (
                <CheckCircle weight="fill" className="w-4 h-4" />
              ) : (
                <WarningCircle weight="fill" className="w-4 h-4" />
              )}
              <span>{facilityMsg.text}</span>
            </p>
          )}

          {isHead ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingFacility}
                className="px-5 py-2.5 rounded-full bg-[#006EFF] text-white text-xs font-bold hover:bg-[#0058CC] disabled:opacity-60"
              >
                {savingFacility ? "Saving..." : "Save Clinic Details"}
              </button>

              <Link
                href="/provider/staff"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white text-xs font-bold text-[#0A1628] hover:border-[#006EFF]"
              >
                <UsersThree className="w-4 h-4 text-[#006EFF]" />
                <span>Manage Staff &amp; Invites</span>
              </Link>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">
              Ask your Officer-in-Charge if the clinic name, location, DHIS2
              OrgUnit UID, or shared device mode needs updating.
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
