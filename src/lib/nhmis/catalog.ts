export type NhmisSectionNumber =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19;

export type NhmisScope = "encounter" | "facility_monthly";

export type ServiceUnitKey =
  | "outpatient"
  | "inpatient"
  | "mortality"
  | "anc"
  | "delivery_pnc"
  | "immunisation"
  | "child_health"
  | "family_planning"
  | "referrals"
  | "malaria"
  | "hiv_tb"
  | "ncd_hepatitis"
  | "sti"
  | "ntd_special"
  | "laboratory"
  | "pharmacy"
  | "commodity_stock"
  | "community";

export type NhmisIndicatorDef = {
  key: string;
  section: NhmisSectionNumber;
  label: string;
  /** Placeholder/mapping-ready code; replace with LGA/national DHIS2 UID when configured */
  dhis2DataElement: string;
  defaultCategoryOptionCombo: string;
  defaultAttributeOptionCombo: string;
  disaggregateByAgeSex?: boolean;
  unit: "count" | "boolean" | "days";
};

export type NhmisSectionDef = {
  section: NhmisSectionNumber;
  title: string;
  shortTitle: string;
  scope: NhmisScope;
  serviceUnits: ServiceUnitKey[];
  coreEight: boolean;
  description: string;
};

export const NHMIS_SUBMISSION_DAY_DEADLINE = 7; // 7th of the following month

export const NHMIS_SECTIONS: Record<NhmisSectionNumber, NhmisSectionDef> = {
  1: {
    section: 1,
    title: "Health Facility Attendance",
    shortTitle: "OPD Attendance",
    scope: "encounter",
    serviceUnits: ["outpatient"],
    coreEight: true,
    description: "New vs. revisit outpatient headcounts disaggregated by sex and NHMIS age brackets.",
  },
  2: {
    section: 2,
    title: "Inpatient Care & Admissions",
    shortTitle: "Inpatient Care",
    scope: "facility_monthly",
    serviceUnits: ["inpatient"],
    coreEight: false,
    description: "Functional beds, admissions, inpatient days, and discharges.",
  },
  3: {
    section: 3,
    title: "Mortality (Deaths)",
    shortTitle: "Mortality",
    scope: "encounter",
    serviceUnits: ["mortality"],
    coreEight: false,
    description: "Facility deaths including maternal, neonatal, and under-5 classifications.",
  },
  4: {
    section: 4,
    title: "Maternal Health (ANC, Delivery & Postnatal)",
    shortTitle: "Maternal Health",
    scope: "encounter",
    serviceUnits: ["anc", "delivery_pnc"],
    coreEight: true,
    description: "ANC 1st/4th/8th visits, TT/Td, IPTp, skilled vs. unskilled deliveries, and PNC.",
  },
  5: {
    section: 5,
    title: "Pregnancy Outcomes",
    shortTitle: "Pregnancy Outcomes",
    scope: "encounter",
    serviceUnits: ["delivery_pnc"],
    coreEight: true,
    description: "Live births by birth weight (<2.5kg vs. >=2.5kg), stillbirths, and abortions.",
  },
  6: {
    section: 6,
    title: "Childhood Immunisation",
    shortTitle: "Immunisation",
    scope: "encounter",
    serviceUnits: ["immunisation"],
    coreEight: true,
    description: "Antigen doses (BCG, HepB0, OPV, Penta, PCV, Rota, IPV, Measles, YF, MenA) and AEFI.",
  },
  7: {
    section: 7,
    title: "Child Health (IMCI) & Nutrition",
    shortTitle: "Child Health & Nutrition",
    scope: "encounter",
    serviceUnits: ["child_health"],
    coreEight: true,
    description: "Growth monitoring, exclusive breastfeeding, Vitamin A, deworming, SAM/MAM, IMCI.",
  },
  8: {
    section: 8,
    title: "Family Planning & Reproductive Health",
    shortTitle: "Family Planning",
    scope: "encounter",
    serviceUnits: ["family_planning"],
    coreEight: true,
    description: "New acceptors and continuing users across oral, injectable, implant, IUD, and barrier methods.",
  },
  9: {
    section: 9,
    title: "Referrals",
    shortTitle: "Referrals",
    scope: "encounter",
    serviceUnits: ["referrals", "outpatient"],
    coreEight: false,
    description: "Patients referred in and out to secondary/tertiary facilities.",
  },
  10: {
    section: 10,
    title: "Malaria Prevention, Testing & Treatment",
    shortTitle: "Malaria",
    scope: "encounter",
    serviceUnits: ["malaria", "outpatient"],
    coreEight: true,
    description: "Fever cases, RDT/microscopy, confirmed positives, ACTs, and LLINs distributed.",
  },
  11: {
    section: 11,
    title: "HIV/AIDS & PMTCT Services",
    shortTitle: "HIV & PMTCT",
    scope: "encounter",
    serviceUnits: ["hiv_tb"],
    coreEight: true,
    description: "HCT, positives, PMTCT testing/ARV prophylaxis, and EID.",
  },
  12: {
    section: 12,
    title: "Tuberculosis (TB) & Leprosy",
    shortTitle: "TB & Leprosy",
    scope: "encounter",
    serviceUnits: ["hiv_tb"],
    coreEight: true,
    description: "Presumptive TB screening, bacteriologically confirmed cases, DOTS, and TB/HIV.",
  },
  13: {
    section: 13,
    title: "Non-Communicable Diseases (NCDs) & Hepatitis",
    shortTitle: "NCDs & Hepatitis",
    scope: "encounter",
    serviceUnits: ["outpatient", "ncd_hepatitis"],
    coreEight: false,
    description: "Hypertension, diabetes, asthma, sickle cell, mental health, and Hepatitis B/C.",
  },
  14: {
    section: 14,
    title: "Sexually Transmitted Infections (STIs)",
    shortTitle: "STIs",
    scope: "encounter",
    serviceUnits: ["sti", "outpatient"],
    coreEight: false,
    description: "Syndromic STI cases screened and treated.",
  },
  15: {
    section: 15,
    title: "Neglected Tropical Diseases (NTDs) & Special Conditions",
    shortTitle: "NTDs & Special",
    scope: "encounter",
    serviceUnits: ["ntd_special"],
    coreEight: false,
    description: "Onchocerciasis, schistosomiasis, lymphatic filariasis, snakebites, GBV, fistula.",
  },
  16: {
    section: 16,
    title: "Laboratory & Diagnostic Services",
    shortTitle: "Laboratory",
    scope: "encounter",
    serviceUnits: ["laboratory"],
    coreEight: false,
    description: "Hematology, parasitology, urinalysis, and serology investigations.",
  },
  17: {
    section: 17,
    title: "Pharmaceutical Services & Adverse Drug Reactions (ADRs)",
    shortTitle: "Pharmacy & ADRs",
    scope: "encounter",
    serviceUnits: ["pharmacy"],
    coreEight: false,
    description: "Prescriptions issued, items dispensed, antibiotics/injectables, and ADRs.",
  },
  18: {
    section: 18,
    title: "Commodity Availability & Stock-outs",
    shortTitle: "Stock-outs",
    scope: "facility_monthly",
    serviceUnits: ["commodity_stock"],
    coreEight: true,
    description: "Tracer drugs, vaccines, and test kits stocked out for >=7 consecutive days.",
  },
  19: {
    section: 19,
    title: "Community & Outreach Services",
    shortTitle: "Community Outreach",
    scope: "facility_monthly",
    serviceUnits: ["community"],
    coreEight: false,
    description: "Home visits, WDC/FHDC meetings, VHW and TBA outreach activities.",
  },
};

export const NHMIS_INDICATORS: Record<string, NhmisIndicatorDef> = {
  OPD_NEW: {
    key: "OPD_NEW",
    section: 1,
    label: "OPD New Attendance",
    dhis2DataElement: "NHMIS_S1_OPD_NEW",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    disaggregateByAgeSex: true,
    unit: "count",
  },
  OPD_REVISIT: {
    key: "OPD_REVISIT",
    section: 1,
    label: "OPD Revisit Attendance",
    dhis2DataElement: "NHMIS_S1_OPD_REVISIT",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    disaggregateByAgeSex: true,
    unit: "count",
  },
  ANC_1: {
    key: "ANC_1",
    section: 4,
    label: "ANC 1st Visit (Booking)",
    dhis2DataElement: "NHMIS_S4_ANC_1",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  ANC_4_PLUS: {
    key: "ANC_4_PLUS",
    section: 4,
    label: "ANC 4th+ Visit",
    dhis2DataElement: "NHMIS_S4_ANC_4_PLUS",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  DELIVERY_SKILLED: {
    key: "DELIVERY_SKILLED",
    section: 4,
    label: "Skilled Birth Attendance (Delivery)",
    dhis2DataElement: "NHMIS_S4_DEL_SKILLED",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  LIVE_BIRTH_NORMAL: {
    key: "LIVE_BIRTH_NORMAL",
    section: 5,
    label: "Live Birth (>= 2.5kg)",
    dhis2DataElement: "NHMIS_S5_LB_NORMAL",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  LIVE_BIRTH_LOW_BW: {
    key: "LIVE_BIRTH_LOW_BW",
    section: 5,
    label: "Live Birth (< 2.5kg)",
    dhis2DataElement: "NHMIS_S5_LB_LOW_BW",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  IMM_BCG: {
    key: "IMM_BCG",
    section: 6,
    label: "BCG Dose",
    dhis2DataElement: "NHMIS_S6_BCG",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  IMM_PENTA_3: {
    key: "IMM_PENTA_3",
    section: 6,
    label: "Penta 3 Dose",
    dhis2DataElement: "NHMIS_S6_PENTA_3",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  IMM_MEASLES_1: {
    key: "IMM_MEASLES_1",
    section: 6,
    label: "Measles 1 Dose",
    dhis2DataElement: "NHMIS_S6_MEASLES_1",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  MALARIA_RDT_POS: {
    key: "MALARIA_RDT_POS",
    section: 10,
    label: "Malaria RDT Positive",
    dhis2DataElement: "NHMIS_S10_RDT_POS",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    disaggregateByAgeSex: true,
    unit: "count",
  },
  MALARIA_ACT_GIVEN: {
    key: "MALARIA_ACT_GIVEN",
    section: 10,
    label: "ACT Treatment Dispensed",
    dhis2DataElement: "NHMIS_S10_ACT",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "count",
  },
  STOCKOUT_7D_PLUS: {
    key: "STOCKOUT_7D_PLUS",
    section: 18,
    label: "Tracer Commodity Stock-out (>= 7 days)",
    dhis2DataElement: "NHMIS_S18_STOCKOUT_7D",
    defaultCategoryOptionCombo: "default",
    defaultAttributeOptionCombo: "default",
    unit: "boolean",
  },
};
