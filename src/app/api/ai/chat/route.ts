import { NextRequest, NextResponse } from "next/server";

type PatientContext = {
  hp_id?: string | null;
  blood_group?: string | null;
  genotype?: string | null;
  allergies?: string[] | null;
  chronic_conditions?: string[] | null;
};

type RecordItem = {
  record_type: string;
  title: string;
  facility_name: string;
  notes?: string | null;
  created_at: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      question?: string;
      vitals?: PatientContext;
      patientSummary?: PatientContext;
      records?: RecordItem[];
    };

    const question = body.question?.trim();
    if (!question) {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    const vitals = body.vitals ?? body.patientSummary ?? {};
    const records = Array.isArray(body.records) ? body.records : [];

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      return NextResponse.json({
        reply:
          "HealthPad AI is ready—add your GEMINI_API_KEY in Vercel to enable live Gemini responses.",
      });
    }

    const contextSummary = `
PATIENT VITALS:
- HealthPad ID: ${vitals.hp_id || "Unknown"}
- Blood Group: ${vitals.blood_group || "Unknown"}
- Genotype: ${vitals.genotype || "Unknown"}
- Allergies: ${vitals.allergies?.length ? vitals.allergies.join(", ") : "None listed"}
- Chronic Conditions: ${vitals.chronic_conditions?.length ? vitals.chronic_conditions.join(", ") : "None listed"}

MEDICAL RECORDS (${records.length} total):
${
  records.length
    ? records
        .slice(0, 10)
        .map(
          (r) =>
            `- [${r.record_type.toUpperCase()}] ${r.title} at ${r.facility_name} (${new Date(
              r.created_at
            ).toLocaleDateString()}): ${r.notes || "No notes"}`
        )
        .join("\n")
    : "No medical records logged yet."
}
`;

    const prompt = `You are HealthPad AI, a helpful, concise medical record assistant powered by Google Gemini.
Answer the patient's question strictly using their HealthPad vitals and medical records below.
- If they ask about a drug that conflicts with their listed allergies (e.g., Amoxicillin when allergic to Penicillin), warn them clearly.
- Keep answers short, clear, and easy to read on a phone (2-4 sentences or short bullets).
- Remind them to confirm clinical decisions with a licensed doctor when appropriate.

${contextSummary}

PATIENT QUESTION: ${question}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { reply: "Could not reach Gemini right now. Please try again in a moment." },
        { status: 502 }
      );
    }

    const data = await res.json();
    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I couldn't generate a response. Please try rephrasing your question.";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { reply: "Something went wrong while analyzing your records." },
      { status: 500 }
    );
  }
}
