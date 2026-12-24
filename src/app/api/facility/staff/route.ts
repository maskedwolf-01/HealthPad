import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_STATUSES = new Set(["active", "suspended", "revoked"]);

export async function PATCH(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: actor } = await supabase
    .from("profiles")
    .select("role, facility_id")
    .eq("id", user.id)
    .single();

  if (!actor?.facility_id || actor.role !== "facility_head") {
    return NextResponse.json(
      { error: "Only the Officer-in-Charge can change staff access." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    member_id?: string;
    membership_status?: string;
    reason?: string;
  };

  const memberId = (body.member_id || "").trim();
  const nextStatus = (body.membership_status || "").trim();
  const reason = (body.reason || "").trim() || null;

  if (!memberId || !ALLOWED_STATUSES.has(nextStatus)) {
    return NextResponse.json(
      { error: "Valid member_id and membership_status are required." },
      { status: 400 }
    );
  }

  if (memberId === user.id) {
    return NextResponse.json(
      { error: "You cannot suspend or revoke your own Officer-in-Charge access." },
      { status: 400 }
    );
  }

  const { data: target } = await supabase
    .from("profiles")
    .select("id, facility_id, membership_status")
    .eq("id", memberId)
    .eq("facility_id", actor.facility_id)
    .maybeSingle();

  if (!target) {
    return NextResponse.json(
      { error: "Staff member not found in your clinic." },
      { status: 404 }
    );
  }

  // When revoking or suspending, detach from facility_id (or keep facility_id null if revoked)
  // while preserving historical encounters/audit_logs.
  const updatePayload: {
    membership_status: string;
    facility_id?: string | null;
    quick_pin_hash?: string | null;
  } = {
    membership_status: nextStatus,
  };

  if (nextStatus === "revoked") {
    updatePayload.facility_id = null;
    updatePayload.quick_pin_hash = null;
  } else if (nextStatus === "suspended") {
    updatePayload.quick_pin_hash = null;
  }

  const { error: updateErr } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", memberId);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  await supabase.from("audit_logs").insert({
    facility_id: actor.facility_id,
    actor_id: user.id,
    action:
      nextStatus === "revoked"
        ? "staff.access_revoked"
        : nextStatus === "suspended"
          ? "staff.access_suspended"
          : "staff.access_reinstated",
    entity_type: "profile",
    entity_id: memberId,
    metadata: {
      previous_status: target.membership_status,
      new_status: nextStatus,
      reason,
    },
  });

  return NextResponse.json({
    member_id: memberId,
    membership_status: nextStatus,
  });
}
