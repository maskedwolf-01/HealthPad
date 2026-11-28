"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  QrCode,
  ClipboardText,
  ClockCounterClockwise,
  SignOut,
  WarningOctagon,
  ShieldCheck,
  CheckCircle,
  Camera,
  X,
  Eye,
  EyeSlash,
  FirstAidKit,
  PhoneCall,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  full_name: string;
  healthpad_id: string;
  date_of_birth: string | null;
};

type Vitals = {
  blood_group: string;
  genotype: string;
  allergies: string[];
  chronic_conditions: string[];
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  access_pin: string;
};

type MedicalRecord = {
  id: string;
  facility_name: string;
  record_type: string;
  title: string;
  notes: string | null;
  verified: boolean;
  created_at: string;
};

type AccessLog = {
  id: string;
  facility_name: string;
  access_level: string;
  scanned_at: string;
};

export default function PatientDashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [tab, setTab] = useState<"passport" | "timeline" | "audit">("passport");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  // Paper Digitizer Modal State
  const [digitizeOpen, setDigitizeOpen] = useState(false);
  const [paperTitle, setPaperTitle] = useState("");
  const [paperFacility, setPaperFacility] = useState("");
  const [paperNotes, setPaperNotes] = useState("");
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const [profRes, vitalsRes, recRes, logRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("patient_vitals").select("*").eq("patient_id", user.id).single(),
        supabase
          .from("medical_records")
          .select("*")
          .eq("patient_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("access_logs")
          .select("*")
          .eq("patient_id", user.id)
          .order("scanned_at", { ascending: false }),
      ]);

      if (!vitalsRes.data) {
        router.push("/patient/setup");
        return;
      }

      setProfile(profRes.data);
      setVitals(vitalsRes.data);
      setRecords(recRes.data || []);
      setLogs(logRes.data || []);
      setLoading(false);

      // Subscribe to live Provider writes & QR scans
      channel = supabase
        .channel("patient-live-updates")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "medical_records",
            filter: `patient_id=eq.${user.id}`,
          },
          (payload) => {
            const newRec = payload.new as MedicalRecord;
            setRecords((prev) => [newRec, ...prev]);
            setLiveToast(`New verified record added by ${newRec.facility_name}`);
            setTimeout(() => setLiveToast(null), 5000);
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "access_logs",
            filter: `patient_id=eq.${user.id}`,
          },
          (payload) => {
            const newLog = payload.new as AccessLog;
            setLogs((prev) => [newLog, ...prev]);
            setLiveToast(`Passport scanned by ${newLog.facility_name} (${newLog.access_level})`);
            setTimeout(() => setLiveToast(null), 5000);
          }
        )
        .subscribe();
    }

    loadData();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [router, supabase]);

  async function handleDigitizeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setExtracting(true);

    const { data, error } = await supabase
      .from("medical_records")
      .insert({
        patient_id: profile.id,
        facility_name: paperFacility || "Uploaded Paper Record",
        record_type: "paper_upload",
        title: paperTitle,
        notes: paperNotes,
        verified: false,
      })
      .select()
      .single();

    if (!error && data) {
      setRecords((prev) => [data, ...prev]);
      setPaperTitle("");
      setPaperFacility("");
      setPaperNotes("");
      setDigitizeOpen(false);
    }
    setExtracting(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (loading || !profile || !vitals) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-white text-sm font-semibold text-[#64748B]">
        Loading your HealthPad...
      </div>
    );
  }

  const qrUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/provider/patient/${profile.healthpad_id}`
      : `https://healthpad.app/provider/patient/${profile.healthpad_id}`;

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0A1628] pb-24">
      {/* Live Realtime Toast */}
      {liveToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-[400px] bg-[#0A1628] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle weight="fill" className="w-5 h-5 text-[#6EADFF] shrink-0" />
          <span>{liveToast}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[460px] mx-auto px-4 h-14 flex items-center justify-between">
          <img
            src="/images/logo-blue.png"
            alt="HealthPad"
            className="h-5 w-auto object-contain"
          />
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#0A1628]"
          >
            <SignOut weight="bold" className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[460px] mx-auto px-4 pt-5 space-y-5">
        {/* TAB 1: PASSPORT */}
        {tab === "passport" && (
          <div className="space-y-4">
            <div className="bg-[#0A1628] rounded-[26px] p-4 shadow-xl space-y-4">
              <div className="bg-white rounded-[20px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <img
                    src="/images/logo-blue.png"
                    alt="HealthPad"
                    className="h-4 w-auto object-contain"
                  />
                  <span className="text-[10px] font-bold tracking-widest uppercase text-[#64748B]">
                    Digital Passport
                  </span>
                </div>

                <div className="h-px bg-[#E2E8F0]" />

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <h1 className="text-xl font-bold text-[#0A1628] truncate">
                      {profile.full_name}
                    </h1>
                    <p className="text-sm font-bold text-[#006EFF]">
                      {profile.healthpad_id}
                    </p>
                    {profile.date_of_birth && (
                      <p className="text-xs text-[#64748B]">
                        DOB: {profile.date_of_birth}
                      </p>
                    )}
                  </div>
                </div>

                {/* High-Contrast Quiet-Zone QR */}
                <div className="bg-white border-2 border-[#E2E8F0] rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
                  <QRCodeSVG
                    value={qrUrl}
                    size={180}
                    level="M"
                    fgColor="#0A1628"
                    bgColor="#FFFFFF"
                  />
                  <p className="text-[11px] font-semibold text-[#64748B]">
                    Scan at any HealthPad hospital or pharmacy
                  </p>
                </div>

                {/* Vitals Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#F1F5F9] rounded-xl p-3">
                    <p className="text-[11px] text-[#64748B]">Blood Group</p>
                    <p className="text-base font-bold text-[#0A1628]">
                      {vitals.blood_group}
                    </p>
                  </div>
                  <div className="bg-[#F1F5F9] rounded-xl p-3">
                    <p className="text-[11px] text-[#64748B]">Genotype</p>
                    <p className="text-base font-bold text-[#0A1628]">
                      {vitals.genotype}
                    </p>
                  </div>
                </div>

                {/* Allergy Alert */}
                {vitals.allergies && vitals.allergies.length > 0 && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2.5">
                    <WarningOctagon
                      weight="fill"
                      className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-red-800">Severe Allergies</p>
                      <p className="text-red-700 font-medium">
                        {vitals.allergies.join(", ")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Consent PIN Bar */}
              <div className="flex items-center justify-between px-2 text-white">
                <div className="flex items-center gap-2 text-xs">
                  <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF]" />
                  <span className="text-white/80">Consent PIN:</span>
                  <span className="font-bold tracking-widest">
                    {showPin ? vitals.access_pin : "••••"}
                  </span>
                </div>
                <button
                  onClick={() => setShowPin(!showPin)}
                  className="text-white/80 hover:text-white p-1"
                  aria-label="Toggle PIN"
                >
                  {showPin ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Emergency Contact Card */}
            {vitals.emergency_contact_phone && (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Emergency Contact
                  </p>
                  <p className="text-sm font-bold text-[#0A1628]">
                    {vitals.emergency_contact_name || "Next of Kin"}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {vitals.emergency_contact_phone}
                  </p>
                </div>
                <a
                  href={`tel:${vitals.emergency_contact_phone}`}
                  className="w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]"
                >
                  <PhoneCall weight="duotone" className="w-5 h-5" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TIMELINE */}
        {tab === "timeline" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0A1628]">Medical Timeline</h2>
              <button
                onClick={() => setDigitizeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#006EFF] text-white text-xs font-bold"
              >
                <Camera weight="bold" className="w-4 h-4" />
                Digitize Paper
              </button>
            </div>

            {records.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-2">
                <FirstAidKit weight="duotone" className="w-10 h-10 text-[#94A3B8] mx-auto" />
                <p className="text-sm font-bold text-[#0A1628]">No records yet</p>
                <p className="text-xs text-[#64748B]">
                  Records logged by hospitals or digitized from paper will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#006EFF]">
                        {rec.record_type.replace("_", " ")}
                      </span>
                      {rec.verified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          <CheckCircle weight="fill" className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0A1628]">{rec.title}</h3>
                    {rec.notes && (
                      <p className="text-xs text-[#475569] leading-relaxed">{rec.notes}</p>
                    )}
                    <div className="pt-1 flex items-center justify-between text-[11px] text-[#64748B]">
                      <span className="font-semibold">{rec.facility_name}</span>
                      <span>{new Date(rec.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AUDIT LOG */}
        {tab === "audit" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1628]">Access Audit Log</h2>
              <p className="text-xs text-[#64748B]">
                Every hospital or pharmacy scan of your passport is logged here.
              </p>
            </div>

            {logs.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center space-y-2">
                <ShieldCheck weight="duotone" className="w-10 h-10 text-[#94A3B8] mx-auto" />
                <p className="text-sm font-bold text-[#0A1628]">No scans recorded yet</p>
                <p className="text-xs text-[#64748B]">
                  When a provider scans your QR code, you&apos;ll see it here instantly.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0A1628] truncate">
                        {log.facility_name}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {new Date(log.scanned_at).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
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
        )}
      </main>

      {/* Digitize Paper Record Modal */}
      {digitizeOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A1628]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-white rounded-[24px] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0A1628]">
                Digitize Paper Record
              </h3>
              <button
                onClick={() => setDigitizeOpen(false)}
                className="p-1 text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDigitizeSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Record Title</label>
                <input
                  type="text"
                  required
                  value={paperTitle}
                  onChange={(e) => setPaperTitle(e.target.value)}
                  placeholder="e.g. Malaria Lab Result / Prescription"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Hospital / Clinic Name</label>
                <input
                  type="text"
                  required
                  value={paperFacility}
                  onChange={(e) => setPaperFacility(e.target.value)}
                  placeholder="e.g. LUTH / FUOYE Health Centre"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Notes / Medications</label>
                <textarea
                  rows={3}
                  value={paperNotes}
                  onChange={(e) => setPaperNotes(e.target.value)}
                  placeholder="e.g. Artemether-Lumefantrine 80/480mg twice daily for 3 days"
                  className="w-full p-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#006EFF]"
                />
              </div>

              <button
                type="submit"
                disabled={extracting}
                className="w-full h-11 rounded-full bg-brand-gradient text-white text-sm font-bold disabled:opacity-60"
              >
                {extracting ? "Saving to Timeline..." : "Save to HealthPad"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0]">
        <div className="max-w-[460px] mx-auto grid grid-cols-3 h-16">
          <button
            onClick={() => setTab("passport")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "passport" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <QrCode weight={tab === "passport" ? "fill" : "duotone"} className="w-5 h-5" />
            Passport
          </button>
          <button
            onClick={() => setTab("timeline")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "timeline" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <ClipboardText weight={tab === "timeline" ? "fill" : "duotone"} className="w-5 h-5" />
            Timeline
          </button>
          <button
            onClick={() => setTab("audit")}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              tab === "audit" ? "text-[#006EFF]" : "text-[#64748B]"
            }`}
          >
            <ClockCounterClockwise weight={tab === "audit" ? "fill" : "duotone"} className="w-5 h-5" />
            Audit Log
          </button>
        </div>
      </nav>
    </div>
  );
}
