import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

function hashCode(code: string) {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export async function POST(req: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    code?: string;
    full_name?: string;
    phone?: string;
  };

  const code = body.code?.trim().toUpperCase();
  if (!code || code.length < 6) {
    return NextResponse.json({ error: "Invalid join code." }, { status: 400 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json(
      { error: "Server missing SUPABASE_SERVICE_ROLE_KEY." },
      { status: 500 }
    );
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey
  );

  const { data: invite, error: inviteError } = await admin
    .from("facility_invites")
    .select("id, facility_id, default_role, expires_at, used_by")
    .eq("code_hash", hashCode(code))
    .single();

  if (inviteError || !invite) {
    return NextResponse.json({ error: "Join code not found." }, { status: 404 });
  }

  if (invite.used_by) {
    return NextResponse.json(
      { error: "This join code has already been used." },
      { status: 409 }
    );
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: "This join code has expired." },
      { status: 410 }
    );
  }

  const { data: facility } = await admin
    .from("facilities")
    .select("id, facility_code, name")
    .eq("id", invite.facility_id)
    .single();

  if (!facility) {
    return NextResponse.json({ error: "Facility not found." }, { status: 404 });
  }

  const { error: updateProfileError } = await admin.from("profiles").upsert({
    id: user.id,
    role: invite.default_role,
    full_name: body.full_name?.trim() || user.email?.split("@")[0] || "Staff",
    email: user.email,
    phone: body.phone?.trim() || null,
    facility_id: facility.id,
    facility_code: facility.facility_code,
    facility_name: facility.name,
    membership_status: "active",
    onboarding_completed: true,
  });

  if (updateProfileError) {
    return NextResponse.json(
      { error: updateProfileError.message },
      { status: 500 }
    );
  }

  await admin
    .from("facility_invites")
    .update({ used_by: user.id, used_at: new Date().toISOString() })
    .eq("id", invite.id);

  return NextResponse.json({
    ok: true,
    facility_code: facility.facility_code,
    facility_name: facility.name,
    role: invite.default_role,
  });
}
