export type PatientCandidate = {
  id: string;
  hp_id?: string | null;
  healthpad_id?: string | null;
  full_name?: string | null;
  phone_normalized?: string | null;
  phone?: string | null;
  sex?: string | null;
  date_of_birth?: string | null;
};

export type DuplicateHit = {
  patient: PatientCandidate;
  score: number; // 0 - 100
  reasons: string[];
};

function normalizePhone(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length >= 13) {
    return "0" + digits.slice(3);
  }
  return digits;
}

function tokenizeName(name?: string | null): Set<string> {
  if (!name) return new Set();
  return new Set(
    name
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );
}

export function scoreDuplicateCandidates(
  input: {
    hpId?: string;
    healthpadId?: string;
    fullName: string;
    phone?: string;
    dateOfBirth?: string;
  },
  candidates: PatientCandidate[]
): DuplicateHit[] {
  const targetId = (input.hpId || input.healthpadId || "").trim().toUpperCase();
  const targetPhone = normalizePhone(input.phone);
  const targetTokens = tokenizeName(input.fullName);
  const targetDob = (input.dateOfBirth || "").trim();

  const hits: DuplicateHit[] = [];

  for (const candidate of candidates) {
    let score = 0;
    const reasons: string[] = [];

    const candId = (candidate.hp_id || candidate.healthpad_id || "").toUpperCase();
    if (targetId && candId && candId === targetId) {
      score += 100;
      reasons.push("Exact HP ID match");
    }

    const candPhone = normalizePhone(candidate.phone_normalized || candidate.phone);
    if (targetPhone && candPhone && targetPhone === candPhone) {
      score += 55;
      reasons.push("Same phone number");
    }

    const candTokens = tokenizeName(candidate.full_name);
    if (targetTokens.size > 0 && candTokens.size > 0) {
      let overlap = 0;
      for (const tok of targetTokens) {
        if (candTokens.has(tok)) overlap += 1;
      }
      // Divide by min token count so "First Last" still matches "First Middle Last"
      const ratio = overlap / Math.min(targetTokens.size, candTokens.size);
      if (ratio >= 0.5) {
        score += Math.round(ratio * 40);
        reasons.push("Similar name");
      }
    }

    if (targetDob && candidate.date_of_birth && targetDob === candidate.date_of_birth) {
      score += 20;
      reasons.push("Same date of birth");
    }

    if (score >= 35) {
      hits.push({
        patient: candidate,
        score: Math.min(score, 100),
        reasons,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 5);
}
