import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    patient_id?: string;
  };

  if (!body.patient_id) {
    return NextResponse.json(
      { error: "patient_id is required" },
      { status: 400 }
    );
  }

  // Replace with your SECURITY DEFINER RPC that generates, hashes, and stores
  // a single-use code (e.g. issue_patient_activation_code) and returns the plaintext once.
  const { data, error } = await supabase.rpc("issue_patient_activation_code", {
    p_patient_id: body.patient_id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  const code =
    typeof row === "string"
      ? row
      : (row as { activation_code?: string; code?: string } | null)
          ?.activation_code ??
        (row as { activation_code?: string; code?: string } | null)?.code;

  if (!code) {
    return NextResponse.json(
      { error: "RPC did not return an activation code" },
      { status: 500 }
    );
  }

  return NextResponse.json({ activation_code: code });
}
