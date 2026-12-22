import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["ANC", "IMM", "OPD", "FP"]);

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("facility_id")
      .eq("id", user.id)
      .single();

    if (!profile?.facility_id) {
      return NextResponse.json(
        { error: "No facility linked to your account." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const rawType = String(formData.get("registerType") || "ANC").toUpperCase();
    const registerType = ALLOWED_TYPES.has(rawType) ? rawType : "ANC";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Register image or PDF file is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const base64Data = bytes.toString("base64");
    const mimeType = file.type || "image/jpeg";
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
                {
                  text: `You are an administrative records OCR extractor for a Nigerian Primary Healthcare Centre (PHCC) ${registerType} register. Extract each visible row into structured fields. Do NOT diagnose or prescribe. Mark needs_review=true and add a brief reason whenever handwriting is ambiguous, faded, or missing a key field.`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                rows: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      patient_name: { type: "STRING" },
                      healthpad_id: { type: "STRING" },
                      summary: { type: "STRING" },
                      confidence: { type: "NUMBER" },
                      needs_review: { type: "BOOLEAN" },
                      review_reason: { type: "STRING" },
                    },
                    required: ["patient_name", "summary", "confidence", "needs_review"],
                  },
                },
              },
              required: ["rows"],
            },
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: `Gemini OCR failed: ${errText || geminiRes.statusText}` },
        { status: 502 }
      );
    }

    const geminiJson = await geminiRes.json();
    const rawText =
      geminiJson.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let rows: Array<{
      patient_name: string;
      healthpad_id?: string;
      summary: string;
      confidence: number;
      needs_review: boolean;
      review_reason?: string;
    }> = [];

    try {
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed.rows)) {
        rows = parsed.rows;
      }
    } catch {
      rows = [];
    }

    const flaggedCount = rows.filter(
      (r) =>
        r.needs_review ||
        (typeof r.confidence === "number" && r.confidence < 0.8)
    ).length;

    const { data: saved, error: insertError } = await supabase
      .from("register_extractions")
      .insert({
        facility_id: profile.facility_id,
        register_type: registerType,
        source_file_name: file.name,
        extracted_rows: rows,
        flagged_count: flaggedCount,
        status: "pending_review",
        uploaded_by: user.id,
      })
      .select(
        "id, register_type, source_file_name, extracted_rows, flagged_count, status"
      )
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message, rows, flagged_count: flaggedCount },
        { status: 500 }
      );
    }

    await supabase.from("audit_logs").insert({
      facility_id: profile.facility_id,
      actor_id: user.id,
      action: "register.ocr_extracted",
      entity_type: "register_extraction",
      entity_id: saved.id,
      metadata: {
        register_type: registerType,
        rows_count: rows.length,
        flagged_count: flaggedCount,
      },
    });

    return NextResponse.json({ extraction: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "OCR extraction failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
