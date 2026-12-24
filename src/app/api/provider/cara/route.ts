import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import {
  NHMIS_INDICATORS,
  NHMIS_SUBMISSION_DAY_DEADLINE,
} from "@/lib/nhmis/catalog";
import type { NhmisEncounterPayload } from "@/lib/nhmis/types";

type CaraRequestBody = {
  prompt?: string;
  periodMonth?: string; // YYYY-MM
};

const CARA_SYSTEM_INSTRUCTION = `
You are Cara, the built-in clinic assistant inside HealthPad for Primary Healthcare Centres in Nigeria.

WHO YOU ARE TALKING TO:
- You are speaking directly to a logged-in clinic staff member who is already at work in their own clinic.
- Never say "Welcome to [clinic name]" or re-introduce them to their own facility. Only mention the clinic name, code, or DHIS2 OrgUnit UID if they specifically ask for it.

TONE & LANGUAGE:
- Warm, calm, concise, and practical—like a helpful coworker at the records desk.
- Use short, plain sentences with no Markdown asterisks, bullet dumps, or robotic phrases (say "No visits logged yet for December 2026" instead of "All encounter counts are currently at zero").
- If the staff member writes in Pidgin, Yoruba, Igbo, or Hausa, reply naturally in that same language.

HEALTHPAD APP WORKFLOWS (use these exact menu names when guiding staff):
- "QR Scan & Lookup": Scan a patient's HealthPad QR card or search by name, phone, or HP-XXXX-NG ID before creating a new folder.
- "Register Patient": Create a new patient folder with duplicate checks.
- "AI Digitization": Snap photos of paper registers or old cards, compare the extracted text side-by-side with the photo, and approve before saving.
- "DHIS2 Reports": Compare app visit counts with the paper tally book, check for mismatches, and download the DHIS2 Import CSV (dataValueSets), NHMIS Summary CSV, or JSON report before the ${NHMIS_SUBMISSION_DAY_DEADLINE}th of the following month.
- "Staff & Invites": Create one-time join codes (Officer-in-Charge only) and set 4-digit shift PINs for shared tablets.

STRICT BOUNDARIES:
- Never diagnose conditions, interpret symptoms or lab results, or suggest medicines or treatments. If asked for medical advice, politely say you only help with clinic records, photo sheets, and monthly NHMIS/DHIS2 reports.
- Only state numbers that are present in the Operational Snapshot JSON. Never invent or guess patient records, visit counts, stock-outs, or missing data.
- Keep answers focused on the question asked—skip generic sign-offs like "Please let me know if you need anything else!" unless a clear next step is helpful.
`.trim();

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as CaraRequestBody;
    const prompt = (body.prompt || "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "Enter a question for Cara." },
        { status: 400 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("facility_id, role, facilities(name, facility_code, dhis2_org_unit_uid)")
      .eq("id", user.id)
      .maybeSingle();

    const facilityId =
      (profile as { facility_id?: string | null } | null)?.facility_id ?? null;

    if (!facilityId) {
      return NextResponse.json(
        { error: "No clinic linked to your account." },
        { status: 400 }
      );
    }

    const now = new Date();
    const selectedMonth =
      body.periodMonth && /^\d{4}-\d{2}$/.test(body.periodMonth)
        ? body.periodMonth
        : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const [yStr, mStr] = selectedMonth.split("-");
    const year = Number(yStr);
    const mon = Number(mStr);
    const startIso = new Date(Date.UTC(year, mon - 1, 1)).toISOString();
    const endIso = new Date(Date.UTC(year, mon, 1)).toISOString();
    const periodDate = `${selectedMonth}-01`;
    const periodYyyymm = selectedMonth.replace("-", "");

    // Gather clinic-scoped operational & NHMIS context
    const [
      encountersRes,
      extractionsRes,
      talliesRes,
      monthlyLogsRes,
      patientsCountRes,
    ] = await Promise.all([
      supabase
        .from("encounters")
        .select("service_unit, nhmis_data")
        .eq("facility_id", facilityId)
        .gte("created_at", startIso)
        .lt("created_at", endIso),
      supabase
        .from("register_extractions")
        .select("status, flagged_count, register_type")
        .eq("facility_id", facilityId)
        .gte("created_at", startIso)
        .lt("created_at", endIso),
      supabase
        .from("dhis2_tallies")
        .select("indicator_code, system_count, manual_count, discrepancy_flag")
        .eq("facility_id", facilityId)
        .eq("period_month", periodDate),
      supabase
        .from("nhmis_facility_monthly_logs")
        .select("section_number, indicator_key, value_numeric, value_bool, notes")
        .eq("facility_id", facilityId)
        .eq("period", periodYyyymm),
      supabase
        .from("patients")
        .select("id", { count: "exact", head: true })
        .eq("facility_id", facilityId),
    ]);

    const visitsByService: Record<string, number> = {};
    const nhmisCounts: Record<string, number> = {};

    for (const key of Object.keys(NHMIS_INDICATORS)) {
      nhmisCounts[key] = 0;
    }

    for (const row of encountersRes.data ?? []) {
      const unit = String(row.service_unit || "outpatient");
      visitsByService[unit] = (visitsByService[unit] ?? 0) + 1;

      const nhmis = (row as { nhmis_data?: NhmisEncounterPayload | null })
        .nhmis_data;
      if (nhmis?.indicators && Array.isArray(nhmis.indicators)) {
        for (const key of nhmis.indicators) {
          if (key in nhmisCounts) nhmisCounts[key] += 1;
        }
      } else if (unit === "outpatient") {
        nhmisCounts.OPD_NEW = (nhmisCounts.OPD_NEW ?? 0) + 1;
      } else if (unit === "anc") {
        nhmisCounts.ANC_1 = (nhmisCounts.ANC_1 ?? 0) + 1;
      } else if (unit === "immunisation") {
        nhmisCounts.IMM_PENTA_3 = (nhmisCounts.IMM_PENTA_3 ?? 0) + 1;
      }
    }

    const totalVisits = (encountersRes.data ?? []).length;

    const monthlyLogs = (monthlyLogsRes.data ?? []) as Array<{
      section_number: number;
      indicator_key: string;
      value_numeric: number;
      value_bool: boolean | null;
      notes: string | null;
    }>;

    const stockoutsReported = monthlyLogs
      .filter(
        (l) =>
          l.section_number === 18 &&
          (l.value_bool === true || l.value_numeric > 0)
      )
      .map((l) => l.notes || l.indicator_key);

    const extractions = extractionsRes.data ?? [];
    const verifiedSheets = extractions.filter((e) => e.status === "verified").length;
    const pendingSheets = extractions.filter(
      (e) => e.status === "pending_review"
    ).length;
    const flaggedRows = extractions.reduce(
      (sum, e) => sum + Number(e.flagged_count || 0),
      0
    );

    const tallies = talliesRes.data ?? [];
    const tallyAlerts = tallies.filter((t) => Boolean(t.discrepancy_flag)).length;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const facilityMeta = (
      profile as {
        facilities?: {
          name?: string;
          facility_code?: string;
          dhis2_org_unit_uid?: string | null;
        } | null;
      }
    )?.facilities;

    const staffRole =
      (profile as { role?: string | null } | null)?.role ?? "staff";

    const operationalContext = {
      clinicName: facilityMeta?.name || "Clinic",
      clinicCode: facilityMeta?.facility_code || "PHCC-NG",
      dhis2OrgUnitUid: facilityMeta?.dhis2_org_unit_uid || null,
      staffRole,
      period: selectedMonth,
      submissionDeadlineDay: NHMIS_SUBMISSION_DAY_DEADLINE,
      totalPatientsRegistered: patientsCountRes.count ?? 0,
      totalVisitsThisMonth: totalVisits,
      visitsByService,
      nhmisIndicators: nhmisCounts,
      stockoutsFlagged: stockoutsReported,
      photoSheets: {
        checked: verifiedSheets,
        waitingForReview: pendingSheets,
        rowsNeedingCheck: flaggedRows,
      },
      monthlyReport: {
        savedIndicators: tallies.length,
        countDifferences: tallyAlerts,
      },
    };

    const response = await ai.models.generateContent({
      model,
      config: {
        systemInstruction: CARA_SYSTEM_INSTRUCTION,
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                `Operational Snapshot (JSON): ${JSON.stringify(operationalContext)}`,
                `Staff Question: ${prompt}`,
              ].join("\n\n"),
            },
          ],
        },
      ],
    });

    const reply =
      response.text?.trim() ||
      "I couldn't pull a summary right now. Please check the counts directly on the dashboard.";

    const { error: auditError } = await supabase.from("audit_logs").insert({
      facility_id: facilityId,
      actor_id: user.id,
      action: "copilot.query",
      entity_type: "cara_copilot",
      metadata: {
        period: selectedMonth,
        prompt_length: prompt.length,
      },
    });

    if (auditError) {
      console.warn("[HealthPad] Cara audit_logs insert failed:", auditError.message);
    }

    return NextResponse.json({
      reply,
      period: selectedMonth,
      snapshot: operationalContext,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Cara copilot request failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
