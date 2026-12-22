import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createPatientSessionToken,
  cookieOptions,
  PATIENT_COOKIE_NAME,
} from "../auth";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    hp_id?: string;
    password?: string;
  };

  const hpId = (body.hp_id ?? "").trim().toUpperCase();
  const password = body.password ?? "";

  if (!hpId || !password) {
    return NextResponse.json(
      { error: "HealthPad ID and password are required." },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // Replace with your Postgres SECURITY DEFINER RPC (e.g. verify_patient_credentials)
  // Expected return: { ok: boolean, must_set_password?: boolean, patient_id?: string, hp_id?: string }
  const { data, error } = await supabase.rpc("verify_patient_credentials", {
    p_hp_id: hpId,
    p_password: password,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const result = data as {
    ok?: boolean;
    must_set_password?: boolean;
    patient_id?: string;
    hp_id?: string;
  } | null;

  if (result?.must_set_password) {
    return NextResponse.json(
      {
        error: "First-time login: set your password using your clinic activation code.",
        requires_activation: true,
      },
      { status: 403 }
    );
  }

  if (!result?.ok || !result.patient_id) {
    return NextResponse.json(
      { error: "Invalid HealthPad ID or password." },
      { status: 401 }
    );
  }

  const token = createPatientSessionToken(
    result.patient_id,
    result.hp_id ?? hpId
  );

  const res = NextResponse.json({ ok: true, hp_id: result.hp_id ?? hpId });
  res.cookies.set(PATIENT_COOKIE_NAME, token, cookieOptions());
  return res;
}
