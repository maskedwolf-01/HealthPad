import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";

type CaraRequestBody = {
  prompt?: string;
  periodMonth?: string; // YYYY-MM
};

const CARA_SYSTEM_INSTRUCTION = `
You are Cara, the built-in clinic assistant inside HealthPad for Primary Healthcare Centres in Nigeria.

WHO YOU ARE TALKING TO:
- You are speaking directly to a logged-in clinic staff member who is already at work in their own clinic.
- Never say "Welcome to [clinic name]" or re-introduce them to their own facility. Only mention the clinic name or code if they specifically ask for it.

TONE & LANGUAGE:
- Warm, calm, concise, and practical—like a helpful coworker at the records desk.
- Use short, plain sentences with no Markdown asterisks, bullet dumps, or robotic phrases (say "No visits logged yet for December 2026" instead of "All encounter counts are currently at zero").
- If the staff member writes in Pidgin, Yoruba, Igbo, or Hausa, reply naturally in that same language.

HEALTHPAD APP WORKFLOWS (use these exact menu names when guiding staff):
- "QR Scan & Lookup": Scan a patient's HealthPad QR card or search by name, phone, or HP-XXXX-NG ID before creating a new folder.
- "Register Patient": Create a new patient folder with duplicate checks.
- "AI Digitization": Snap photos of paper registers or old cards, compare the extracted text side-by-side with the photo, and approve before saving.
- "DHIS2 Reports": Compare app visit counts with the paper tally book, check for mismatches, and download the monthly CSV or JSON report.
- "Staff & Invites": Create one-time join codes (Officer-in-Charge only) and set 4-digit shift PINs for shared tablets.

STRICT BOUNDARIES:
- Never diagnose conditions, interpret symptoms or lab results, or suggest medicines or treatments. If asked for medical advice, politely say you only help with clinic records, photo sheets, and monthly reports.
- Only state numbers that are present in the Operational Snapshot JSON. Never invent or guess patient records, visit counts, or missing data.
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
      .select("facility_id, role, facilities(name, facility_code)")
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

    // Gather clinic-scoped operational context only
    const [encountersRes, extractionsRes, talliesRes, patientsCountRes] =
      await Promise.all([
        supabase
          .from("encounters")
          .select("service_type")
          .eq("facility_id", facilityId)
          .gte("recorded_at", startIso)
          .lt("recorded_at", endIso),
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
          .from("patients")
          .select("id", { count: "exact", head: true })
          .eq("facility_id", facilityId),
      ]);

    const counts: Record<string, number> = { ANC: 0, FP: 0, IMM: 0, OPD: 0 };
    for (const row of encountersRes.data ?? []) {
      const t = String(row.service_type || "");
      if (t in counts) counts[t] += 1;
    }

    const totalVisits = Object.values(counts).reduce((a, b) => a + b, 0);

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
      profile as { facilities?: { name?: string; facility_code?: string } | null }
    )?.facilities;

    const staffRole =
      (profile as { role?: string | null } | null)?.role ?? "staff";

    const operationalContext = {
      clinicName: facilityMeta?.name || "Clinic",
      clinicCode: facilityMeta?.facility_code || "PHCC-NG",
      staffRole,
      period: selectedMonth,
      totalPatientsRegistered: patientsCountRes.count ?? 0,
      totalVisitsThisMonth: totalVisits,
      visitsByService: counts,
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
