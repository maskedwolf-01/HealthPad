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
    activation_code?: string;
    new_password?: string;
  };

  const hpId = (body.hp_id ?? "").trim().toUpperCase();
  const activationCode = (body.activation_code ?? "").trim();
  const newPassword = body.new_password ?? "";

  if (!hpId || !activationCode || newPassword.length < 8) {
    return NextResponse.json(
      { error: "HealthPad ID, activation code, and a 8+ char password are required." },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // Single-use activation RPC: checks code + expiry, hashes new_password, marks activated
  const { data, error } = await supabase.rpc("activate_patient_password", {
    p_hp_id: hpId,
    p_activation_code: activationCode,
    p_new_password: newPassword,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const result = data as {
    ok?: boolean;
    patient_id?: string;
    hp_id?: string;
  } | null;

  if (!result?.ok || !result.patient_id) {
    return NextResponse.json(
      { error: "Invalid or expired activation code." },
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
