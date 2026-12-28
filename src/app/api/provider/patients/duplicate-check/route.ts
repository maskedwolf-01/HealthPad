import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type CandidateInput = {
  id: string;
  healthpad_id?: string;
  full_name?: string;
  phone?: string;
  sex?: string;
  date_of_birth?: string;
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

    const body = (await req.json().catch(() => ({}))) as {
      incoming?: { fullName?: string; phone?: string; dateOfBirth?: string };
      candidates?: CandidateInput[];
    };

    const incoming = body.incoming;
    const candidates = Array.isArray(body.candidates)
      ? body.candidates.slice(0, 25)
      : [];

    if (!incoming?.fullName?.trim() || candidates.length === 0) {
      return NextResponse.json({ matches: [] });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ matches: [] });
    }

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
                  text: `You are a clinic record deduplication assistant for Nigerian PHCC folders. Compare the incoming patient against existing candidates and flag ONLY plausible duplicates (e.g., surname/first-name/middle-name reordering, initials, OCR typos, spelling variants, or matching phone/DOB). Do NOT diagnose.\n\nIncoming:\n${JSON.stringify(incoming)}\n\nCandidates:\n${JSON.stringify(candidates)}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                matches: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      candidate_id: { type: "STRING" },
                      is_likely_duplicate: { type: "BOOLEAN" },
                      reason: { type: "STRING" },
                    },
                    required: ["candidate_id", "is_likely_duplicate"],
                  },
                },
              },
              required: ["matches"],
            },
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json({ matches: [] });
    }

    const geminiJson = await geminiRes.json();
    const rawText =
      geminiJson.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText) as {
      matches?: Array<{
        candidate_id: string;
        is_likely_duplicate: boolean;
        reason?: string;
      }>;
    };

    const allowedIds = new Set(candidates.map((c) => c.id));
    const matches = (parsed.matches ?? []).filter((m) =>
      allowedIds.has(m.candidate_id)
    );

    return NextResponse.json({ matches });
  } catch {
    return NextResponse.json({ matches: [] });
  }
}
