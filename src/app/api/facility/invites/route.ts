import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_ROLES = new Set([
  "clerk",
  "nurse",
  "clinician",
  "data_officer",
  "facility_head",
]);

function generateJoinCode() {
  return crypto.randomBytes(4).toString("hex").toUpperCase(); // e.g. 9A4F2C10
}

function hashCode(code: string) {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, facility_id")
    .eq("id", user.id)
    .single();

  if (!profile?.facility_id || profile.role !== "facility_head") {
    return NextResponse.json(
      { error: "Only the Officer-in-Charge can generate staff invites." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    default_role?: string;
    expires_in_hours?: number;
  };

  const defaultRole = body.default_role ?? "clerk";
  if (!ALLOWED_ROLES.has(defaultRole)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  const hours = Math.min(Math.max(Number(body.expires_in_hours ?? 48), 1), 168);
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  const plainCode = generateJoinCode();

  const { error } = await supabase.from("facility_invites").insert({
    facility_id: profile.facility_id,
    code_hash: hashCode(plainCode),
    default_role: defaultRole,
    expires_at: expiresAt,
    created_by: user.id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    code: plainCode,
    default_role: defaultRole,
    expires_at: expiresAt,
  });
}
