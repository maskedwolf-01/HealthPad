import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  readPatientSession,
  cookieOptions,
  PATIENT_COOKIE_NAME,
} from "../auth";

type FacilityRow = {
  name?: string | null;
};

type PatientRow = {
  id: string;
  hp_id: string;
  full_name: string;
  date_of_birth: string | null;
  phone_normalized: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string[] | null;
  next_of_kin_name: string | null;
  next_of_kin_phone: string | null;
  facility_code: string | null;
  facility_id: string | null;
  facilities?: FacilityRow | FacilityRow[] | null;
};

export async function GET() {
  const session = await readPatientSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select(
      `
        id,
        hp_id,
        full_name,
        date_of_birth,
        phone_normalized,
        blood_group,
        genotype,
        allergies,
        next_of_kin_name,
        next_of_kin_phone,
        facility_code,
        facility_id,
        facilities ( name )
      `
    )
    .eq("id", session.patient_id)
    .maybeSingle();

  if (patientError || !patient) {
    const res = NextResponse.json(
      { error: "Patient session invalid or expired." },
      { status: 401 }
    );
    res.cookies.set(PATIENT_COOKIE_NAME, "", { ...cookieOptions(), maxAge: 0 });
    return res;
  }

  const row = patient as PatientRow;
  const facilityObj = Array.isArray(row.facilities)
    ? row.facilities[0]
    : row.facilities;

  // Fetch linked records if the table exists in your DB; fall back cleanly to []
  let records: Array<{
    id: string;
    facility_name: string;
    record_type: string;
    title: string;
    notes: string | null;
    verified: boolean;
    created_at: string;
  }> = [];

  const { data: recData, error: recError } = await supabase
    .from("patient_records")
    .select("id, facility_name, record_type, title, notes, verified, created_at")
    .eq("patient_id", row.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!recError && Array.isArray(recData)) {
    records = recData;
  }

  // Fetch access logs if the table exists; fall back cleanly to []
  let logs: Array<{
    id: string;
    facility_name: string;
    access_level: string;
    scanned_at: string;
  }> = [];

  const { data: logData, error: logError } = await supabase
    .from("access_logs")
    .select("id, facility_name, access_level, scanned_at")
    .eq("patient_id", row.id)
    .order("scanned_at", { ascending: false })
    .limit(50);

  if (!logError && Array.isArray(logData)) {
    logs = logData;
  }

  return NextResponse.json({
    patient: {
      id: row.id,
      hp_id: row.hp_id,
      full_name: row.full_name,
      date_of_birth: row.date_of_birth,
      phone_normalized: row.phone_normalized,
      blood_group: row.blood_group,
      genotype: row.genotype,
      allergies: row.allergies ?? [],
      next_of_kin_name: row.next_of_kin_name,
      next_of_kin_phone: row.next_of_kin_phone,
      facility_code: row.facility_code,
      facility_name: facilityObj?.name ?? null,
    },
    records,
    logs,
  });
}
