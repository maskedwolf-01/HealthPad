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
  owner_user_id: string | null;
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
    return NextResponse.json(
      { error: "Unauthorized" },
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  }

  const supabase = await createClient();

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select(
      `
        id,
        owner_user_id,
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
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
    res.cookies.set(PATIENT_COOKIE_NAME, "", { ...cookieOptions(), maxAge: 0 });
    return res;
  }

  const row = patient as PatientRow;
  const facilityObj = Array.isArray(row.facilities)
    ? row.facilities[0]
    : row.facilities;
  const facilityName = facilityObj?.name ?? row.facility_code ?? "Clinic";

  const records: Array<{
    id: string;
    facility_name: string;
    record_type: string;
    title: string;
    notes: string | null;
    verified: boolean;
    created_at: string;
  }> = [];

  // 1) Clinic-logged encounters for this patient
  const { data: encounterRows } = await supabase
    .from("encounters")
    .select("id, service_unit, notes, verified_at, created_at")
    .eq("patient_id", row.id)
    .order("created_at", { ascending: false })
    .limit(50);

  for (const enc of encounterRows ?? []) {
    const unitLabel = String(enc.service_unit || "outpatient").replace("_", " ");
    records.push({
      id: enc.id,
      facility_name: facilityName,
      record_type: unitLabel,
      title: `${unitLabel.toUpperCase()} Visit`,
      notes: enc.notes ?? null,
      verified: Boolean(enc.verified_at),
      created_at: enc.created_at,
    });
  }

  // 2) Verified register extractions linked to this patient
  const { data: extractionRows } = await supabase
    .from("register_extractions")
    .select("id, register_type, source_file_name, extracted_rows, status, created_at")
    .eq("patient_id", row.id)
    .eq("status", "verified")
    .order("created_at", { ascending: false })
    .limit(25);

  for (const ext of extractionRows ?? []) {
    const rows = Array.isArray(ext.extracted_rows) ? ext.extracted_rows : [];
    const summaries = rows
      .map((r) =>
        r && typeof r === "object" && "summary" in r
          ? String(r.summary || "")
          : ""
      )
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");

    records.push({
      id: ext.id,
      facility_name: facilityName,
      record_type: `${ext.register_type} sheet`,
      title: ext.source_file_name || "Digitized Record",
      notes: summaries || null,
      verified: true,
      created_at: ext.created_at,
    });
  }

  records.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Access logs reference profiles(id), so query only when owner_user_id is present
  let logs: Array<{
    id: string;
    facility_name: string;
    access_level: string;
    scanned_at: string;
  }> = [];

  if (row.owner_user_id) {
    const { data: logData, error: logError } = await supabase
      .from("access_logs")
      .select("id, facility_name, access_level, scanned_at")
      .eq("patient_id", row.owner_user_id)
      .order("scanned_at", { ascending: false })
      .limit(50);

    if (!logError && Array.isArray(logData)) {
      logs = logData;
    }
  }

  return NextResponse.json(
    {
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
      synced_at: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}
