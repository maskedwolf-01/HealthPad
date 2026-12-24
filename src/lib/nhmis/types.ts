import type { NhmisAgeBracket, NhmisSex } from "./disaggregation";
import type { ServiceUnitKey } from "./catalog";

export type NhmisVisitType = "new" | "revisit";

export type NhmisEncounterPayload = {
  service_unit: ServiceUnitKey;
  visit_type: NhmisVisitType;
  indicators: string[];
  disaggregation: {
    sex: NhmisSex;
    age_bracket: NhmisAgeBracket;
  };
  outcome?: "discharged" | "admitted" | "referred" | "died" | "follow_up";
  referral_direction?: "in" | "out" | null;
  referral_destination?: string | null;
  lab_tests?: string[];
  prescriptions?: string[];
  notes?: string;
};

export type NhmisMonthlyLogRow = {
  id: string;
  facility_id: string;
  period: string; // YYYYMM
  section_number: number;
  indicator_key: string;
  value_numeric: number;
  value_bool: boolean | null;
  notes: string | null;
  updated_at: string;
};
