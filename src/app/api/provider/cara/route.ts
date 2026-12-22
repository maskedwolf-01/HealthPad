import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";

type CaraRequestBody = {
  prompt?: string;
  periodMonth?: string; // YYYY-MM
};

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
        { error: "No facility linked to your account." },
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

    // Gather facility-scoped operational context only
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

    const operationalContext = {
      facilityName: facilityMeta?.name || "PHCC",
      facilityCode: facilityMeta?.facility_code || "PHCC-NG",
      period: selectedMonth,
      totalPatientsInFacility: patientsCountRes.count ?? 0,
      encounterCounts: counts,
      ocrSummary: {
        verifiedSheets,
        pendingSheets,
        flaggedRows,
      },
      dhis2Tallies: {
        savedIndicators: tallies.length,
        discrepancyAlerts: tallyAlerts,
      },
    };

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "Reply in plain, short sentences without Markdown asterisks or heavy jargon.",
                "Your replies should always be warm and professional",
                "You should be able to converse in local languages the user speaks to you",
                "You are Cara, an administrative records and DHIS2 reporting copilot for HealthPad PHCCs in Nigeria.",
                "STRICT BOUNDARIES: Never diagnose medical conditions, interpret lab/clinical symptoms, or recommend treatments/prescriptions. Only answer using the provided operational snapshot and explain workflow steps clearly.",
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
      "Unable to generate a summary right now. Check the workspace tables directly.";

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
