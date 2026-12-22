import crypto from "crypto";
import { cookies } from "next/headers";

export const PATIENT_COOKIE_NAME = "hp_patient_session";

type SessionPayload = {
  patient_id: string;
  hp_id: string;
  exp: number;
};

function getSecret(): string {
  return (
    process.env.PATIENT_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-only-change-me"
  );
}

function sign(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createPatientSessionToken(patientId: string, hpId: string): string {
  const payload: SessionPayload = {
    patient_id: patientId,
    hp_id: hpId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export async function readPatientSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(PATIENT_COOKIE_NAME)?.value;
  if (!token) return null;

  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expected = sign(encoded);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.patient_id || !parsed.hp_id || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
