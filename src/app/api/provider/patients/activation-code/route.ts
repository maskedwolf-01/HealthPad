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

  const { data, error } = await supabase.rpc("issue_patient_activation_code", {
    p_patient_id: body.patient_id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const result = data as { ok?: boolean; activation_code?: string } | null;
  if (!result?.activation_code) {
    return NextResponse.json(
      { error: "Could not generate activation code" },
      { status: 500 }
    );
  }

  return NextResponse.json({ activation_code: result.activation_code });
}
