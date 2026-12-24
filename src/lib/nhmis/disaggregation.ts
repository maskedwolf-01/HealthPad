export type NhmisSex = "M" | "F" | "U";

export type NhmisAgeBracket =
  | "0-28d"
  | "29d-11m"
  | "12-59m"
  | "5-9y"
  | "10-19y"
  | "20+y"
  | "unknown";

export function normalizeNhmisSex(sex?: string | null): NhmisSex {
  const s = (sex || "").trim().toLowerCase();
  if (s === "m" || s === "male") return "M";
  if (s === "f" || s === "female") return "F";
  return "U";
}

export function computeNhmisAgeBracket(
  dateOfBirth?: string | null,
  referenceDate: Date = new Date()
): NhmisAgeBracket {
  if (!dateOfBirth) return "unknown";
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return "unknown";

  const diffMs = referenceDate.getTime() - dob.getTime();
  if (diffMs < 0) return "unknown";

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 28) return "0-28d";
  if (days < 365) return "29d-11m";

  const years = referenceDate.getFullYear() - dob.getFullYear();
  const hadBirthday =
    referenceDate.getMonth() > dob.getMonth() ||
    (referenceDate.getMonth() === dob.getMonth() &&
      referenceDate.getDate() >= dob.getDate());
  const ageYears = hadBirthday ? years : years - 1;

  if (ageYears < 5) return "12-59m";
  if (ageYears <= 9) return "5-9y";
  if (ageYears <= 19) return "10-19y";
  return "20+y";
}

export function formatDhis2Period(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}${month}`;
}

export function isValidDhis2Period(period: string): boolean {
  if (!/^\d{6}$/.test(period)) return false;
  const month = Number(period.slice(4, 6));
  return month >= 1 && month <= 12;
}

export function isFutureDhis2Period(
  period: string,
  now: Date = new Date()
): boolean {
  if (!isValidDhis2Period(period)) return false;
  return period > formatDhis2Period(now);
}

export function buildDataValueSetDedupeKey(params: {
  orgUnit: string;
  period: string;
  dataElement: string;
  categoryOptionCombo: string;
  attributeOptionCombo: string;
}): string {
  return [
    params.orgUnit.trim(),
    params.period.trim(),
    params.dataElement.trim(),
    params.categoryOptionCombo.trim() || "default",
    params.attributeOptionCombo.trim() || "default",
  ].join("|");
}
