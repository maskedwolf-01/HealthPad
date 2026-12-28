import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_BYTES = 8 * 1024 * 1024;

type OcrDraftPayload = {
  full_name?: string;
  phone?: string;
  sex?: "F" | "M";
  date_of_birth?: string;
  allergies?: string[];
  ward_address?: string;
  low_confidence_fields?: string[];
};

function sanitizeDate(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : "";
}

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

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Cover sheet image is required." },
        { status: 400 }
      );
    }

    const mimeType = (file.type || "image/jpeg").toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Please upload a JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image is too large (max 8 MB)." },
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
                  text: "Extract patient bio-data from this Nigerian clinic cover sheet or registration card for staff confirmation. Do NOT diagnose or prescribe. Return empty strings/arrays for unreadable fields, use YYYY-MM-DD for date_of_birth if clear, and list any field keys with uncertain handwriting in low_confidence_fields (allowed keys: full_name, phone, sex, date_of_birth, allergies, ward_address).",
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                full_name: { type: "STRING" },
                phone: { type: "STRING" },
                sex: { type: "STRING", enum: ["F", "M", ""] },
                date_of_birth: { type: "STRING" },
                allergies: { type: "ARRAY", items: { type: "STRING" } },
                ward_address: { type: "STRING" },
                low_confidence_fields: {
                  type: "ARRAY",
                  items: { type: "STRING" },
                },
              },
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

    let parsed: OcrDraftPayload = {};
    try {
      parsed = JSON.parse(rawText) as OcrDraftPayload;
    } catch {
      parsed = {};
    }

    const allowedKeys = new Set([
      "full_name",
      "phone",
      "sex",
      "date_of_birth",
      "allergies",
      "ward_address",
    ]);

    const lowConfidenceFields = Array.isArray(parsed.low_confidence_fields)
      ? parsed.low_confidence_fields.filter((k) => allowedKeys.has(k))
      : [];

    const allergies = Array.isArray(parsed.allergies)
      ? parsed.allergies.map((a) => String(a).trim()).filter(Boolean)
      : [];

    return NextResponse.json({
      full_name: (parsed.full_name || "").trim(),
      phone: (parsed.phone || "").trim(),
      sex: parsed.sex === "M" ? "M" : parsed.sex === "F" ? "F" : undefined,
      date_of_birth: sanitizeDate(parsed.date_of_birth),
      allergies,
      ward_address: (parsed.ward_address || "").trim(),
      low_confidence_fields: lowConfidenceFields,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Cover sheet OCR failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
