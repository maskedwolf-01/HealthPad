"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  LockKey,
  FirstAidKit,
  QrCode,
  ArrowRight,
  WarningOctagon,
  Hospital,
  UserCircle,
  ClockCountdown,
  GlobeHemisphereWest,
  FileText,
  UsersThree,
  Stethoscope,
  CheckCircle,
  Scan,
} from "@phosphor-icons/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage, AppLanguage } from "@/context/LanguageContext";

const COPY: Record<
  AppLanguage,
  {
    heroLine1: string;
    heroLine2: string;
    heroBody: string;
    primaryCta: string;
    secondaryCta: string;
    stat1Val: string;
    stat1Lbl: string;
    stat2Val: string;
    stat2Lbl: string;
    stat3Val: string;
    stat3Lbl: string;
    tier1Btn: string;
    tier2Btn: string;
    passportLabel: string;
    sampleNote: string;
    emergencyAlertTitle: string;
    emergencyAlertBody: string;
    historyTitle: string;
    historyBadge: string;
    historyBody: string;
    scanLogNote: string;
    storyEyebrow: string;
    storyTitle: string;
    storyP1: string;
    storyP2: string;
    storyLink: string;
    storyCardNote: string;
    africaEyebrow: string;
    africaTitle: string;
    africaP1: string;
    africaP2: string;
    featuresEyebrow: string;
    featuresTitle: string;
    featuresSubtitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    svg1Title: string;
    svg1Desc: string;
    svg2Title: string;
    svg2Desc: string;
    checkerTitle: string;
    checkerSub: string;
    checkSafeLabel: string;
    checkRiskLabel: string;
    checkResultSafe: string;
    checkResultRisk: string;
    sidesEyebrow: string;
    sidesTitle: string;
    patientTitle: string;
    patientDesc: string;
    patientCta: string;
    providerTitle: string;
    providerDesc: string;
    providerCta: string;
    privacyEyebrow: string;
    privacyTitle: string;
    privacyDesc: string;
    t1Title: string;
    t1Desc: string;
    t2Title: string;
    t2Desc: string;
    privacyLink: string;
    ctaTitle: string;
    ctaSub: string;
    ctaBtn: string;
  }
> = {
  en: {
    heroLine1: "Unified Records.",
    heroLine2: "DHIS2 Ready.",
    heroBody:
      "Primary Healthcare Centres in Nigeria still rely on loose registers, misplaced folders, and manual end-of-month tallies. HealthPad pairs lifelong HP-XXXX-NG IDs and QR cards with human-verified AI paper digitization, offline sync, and automated monthly reporting.",
    primaryCta: "Create patient passport",
    secondaryCta: "Clinic & QR terminal",
    stat1Val: "< 10s",
    stat1Lbl: "Target folder lookup",
    stat2Val: "Offline",
    stat2Lbl: "Queue & auto-sync",
    stat3Val: "₦0",
    stat3Lbl: "Direct patient fee",
    tier1Btn: "Tier 1: Check-In & ID",
    tier2Btn: "Tier 2: Verified Timeline",
    passportLabel: "PHCC Patient Passport",
    sampleNote: "Sample record · QR & duplicate guard",
    emergencyAlertTitle: "Allergy & Consent Flag:",
    emergencyAlertBody:
      "Recorded Penicillin reaction. NOK: +234 803 000 0000. Full multi-service history stays locked until authorized PIN/staff sign-off.",
    historyTitle: "Unified Multi-Service Timeline",
    historyBadge: "Clerk Verified",
    historyBody:
      "• ANC Visit #3 (Nov 2026) — Turaki A PHCC\n• Routine Immunisation & BP: 118/76 mmHg · Reconciled for monthly tally",
    scanLogNote: "Every clinic scan and record sign-off logs consent and sync status.",
    storyEyebrow: "Ground-Level PHCC Reality",
    storyTitle: "Paper folders should never slow care or break reporting.",
    storyP1:
      "Across frontline PHCCs, misplaced folders, duplicate card numbers, and scattered ANC, immunisation, outpatient, and family planning registers force staff to reconstruct histories under pressure.",
    storyP2:
      "HealthPad keeps one lifelong identity per patient, digitizes legacy sheets with side-by-side staff verification, and reconciles monthly DHIS2 summaries automatically.",
    storyLink: "Read the brief & architecture",
    storyCardNote: "One QR scan brings up the patient record in seconds instead of shelf hunting.",
    africaEyebrow: "Built For Real Clinic Workflows",
    africaTitle: "Zero-disruption rollout without expensive hardware.",
    africaP1:
      "Clinics do not need to halt operations or retype years of legacy books overnight. Staff onboard new visits immediately while scanning active folders gradually.",
    africaP2:
      "Runs on standard Android phones, tablets, and clinic browsers with offline queuing—funded via B2B/B2G facility licensing, never billed to patients.",
    featuresEyebrow: "Core PHCC Capabilities",
    featuresTitle: "Practical tools for records clerks, nurses, and officers.",
    featuresSubtitle:
      "Designed strictly as an administrative records, digitization, and reporting assistant—never autonomous diagnosis or prescribing.",
    f1Title: "Unified Multi-Service Timeline",
    f1Desc:
      "Keep antenatal care, family planning, routine immunisation, and outpatient visits together in one structured record.",
    f2Title: "AI Paper Digitization + Sign-Off",
    f2Desc:
      "Photograph legacy cards or register pages and review AI-extracted fields side-by-side with the original image before saving.",
    f3Title: "Duplicate Folder Detection",
    f3Desc:
      "Check names, phone numbers, ages, and prior visits at registration to catch spelling variants and prevent duplicate IDs.",
    f4Title: "Family & Facility Alerts",
    f4Desc:
      "Track household records, consent flags, and offline-to-cloud sync alerts across clinic desks.",
    svg1Title: "Live Sync & Audit Trail",
    svg1Desc:
      "Track queued offline captures, verification sign-offs, and record access events as connectivity returns.",
    svg2Title: "QR Card & Offline Readiness",
    svg2Desc:
      "Pair scannable HP-XXXX-NG cards with resilient local capture for rural and peri-urban clinics.",
    checkerTitle: "Try Monthly Tally Reconciliation Check",
    checkerSub: "Preview how HealthPad flags register mismatches before DHIS2 export:",
    checkSafeLabel: "Reconciled (ANC + OPD)",
    checkRiskLabel: "Mismatch Flagged",
    checkResultSafe:
      "All 148 visit rows match daily service tallies with zero missing fields. Ready for DHIS2 summary export.",
    checkResultRisk:
      "Discrepancy detected: Immunisation register has 4 more entries than tally sheet. Review before submitting.",
    sidesEyebrow: "Two Coordinated Views",
    sidesTitle: "Built for both patient continuity and clinic reporting.",
    patientTitle: "Patient Passport & Consent",
    patientDesc:
      "Issue lifelong HP-XXXX-NG IDs, manage recorded allergy/NOK flags, protect full history with a 4-digit PIN, and support household care.",
    patientCta: "Open patient onboarding",
    providerTitle: "PHCC Desk, Digitization & DHIS2",
    providerDesc:
      "Scan QR cards, run duplicate checks, verify AI-parsed register photos side-by-side, and export reconciled monthly summaries.",
    providerCta: "Open provider terminal",
    privacyEyebrow: "NDPA & Clinical Guardrails",
    privacyTitle: "Fast lookup at check-in. Strict guardrails on records.",
    privacyDesc:
      "HealthPad does not diagnose or prescribe. Role-based access, explicit consent, and human-in-the-loop verification keep every record auditable.",
    t1Title: "Tier 1 — Core ID & Safety Flags",
    t1Desc: "HP-XXXX-NG ID, blood/genotype, recorded allergy alerts, and next-of-kin contact.",
    t2Title: "Tier 2 — Verified Timeline (4-Digit PIN)",
    t2Desc: "Full ANC, immunisation, lab notes, and staff-verified history gated by authorization.",
    privacyLink: "Review privacy & NDPA controls",
    ctaTitle: "Move from loose registers to verified reporting.",
    ctaSub: "B2B/B2G licensing for clinics and health boards · ₦0 charged to patients.",
    ctaBtn: "Start MVP walkthrough",
  },
  pcm: {
    heroLine1: "One Health Record.",
    heroLine2: "DHIS2 Ready.",
    heroBody:
      "Plenty PHCC for Nigeria still dey use loose register, misplaced folder, and manual end-of-month tally. HealthPad give one HP-XXXX-NG ID and QR card, plus AI paper scan with human check, offline sync, and monthly report.",
    primaryCta: "Make patient passport",
    secondaryCta: "Clinic & QR screen",
    stat1Val: "< 10s",
    stat1Lbl: "Target folder search",
    stat2Val: "Offline",
    stat2Lbl: "Queue & auto-sync",
    stat3Val: "₦0",
    stat3Lbl: "No fee for patient",
    tier1Btn: "Level 1: Check-In & ID",
    tier2Btn: "Level 2: Verified History",
    passportLabel: "PHCC Patient Passport",
    sampleNote: "Sample record · QR & duplicate guard",
    emergencyAlertTitle: "Allergy & Consent Flag:",
    emergencyAlertBody:
      "Penicillin reaction dey record. NOK: +234 803 000 0000. Full history lock until PIN and staff check.",
    historyTitle: "Unified Multi-Service Timeline",
    historyBadge: "Clerk Verified",
    historyBody:
      "• ANC Visit #3 (Nov 2026) — Turaki A PHCC\n• Immunisation & BP: 118/76 mmHg · Ready for monthly tally",
    scanLogNote: "Every scan and sign-off record consent and sync status.",
    storyEyebrow: "Wetin Dey Happen For PHCC",
    storyTitle: "Paper folder no suppose slow care or spoil report.",
    storyP1:
      "For clinic, if folder miss or card number double, nurse and clerk go waste time dey search shelf before treatment start.",
    storyP2:
      "HealthPad keep one ID per patient, read old register photo with human sign-off, and balance monthly DHIS2 summary sharp-sharp.",
    storyLink: "Read brief & setup",
    storyCardNote: "One QR scan pull patient record quick instead of shelf hunting.",
    africaEyebrow: "Built For Real Clinic Work",
    africaTitle: "Start without stopping clinic or buying heavy machine.",
    africaP1:
      "Clinic fit log new visit today while scanning old folder small-small as time allow.",
    africaP2:
      "E dey work for normal Android phone, tablet, and browser with offline queue—hospital/board license pay, no direct bill for patient.",
    featuresEyebrow: "Main PHCC Tools",
    featuresTitle: "Clear tools for record clerk, nurse, and officer.",
    featuresSubtitle:
      "Na record, scan, and reporting helper—e no dey diagnose or prescribe drug by itself.",
    f1Title: "One Timeline For All Units",
    f1Desc:
      "Keep ANC, family planning, immunisation, and outpatient visit inside one clean record.",
    f2Title: "AI Paper Scan + Sign-Off",
    f2Desc:
      "Snap old card or register page, compare AI text side-by-side with photo, then approve.",
    f3Title: "Duplicate Folder Check",
    f3Desc:
      "Check name, phone, age, and old visit during registration so double ID no go form.",
    f4Title: "Family & Clinic Alerts",
    f4Desc:
      "Track household record, consent flag, and sync alert across clinic desk.",
    svg1Title: "Live Sync & Audit Trail",
    svg1Desc:
      "See offline queue, sign-off, and access log once network return.",
    svg2Title: "QR Card & Offline Ready",
    svg2Desc:
      "Match HP-XXXX-NG QR card with offline capture for rural and peri-urban clinic.",
    checkerTitle: "Try Monthly Tally Check",
    checkerSub: "See how HealthPad catch register mismatch before DHIS2 export:",
    checkSafeLabel: "Balanced (ANC + OPD)",
    checkRiskLabel: "Mismatch Flagged",
    checkResultSafe:
      "All 148 visits match daily tally with no missing field. Ready for DHIS2 export.",
    checkResultRisk:
      "Mismatch dey: Immunisation register pass tally sheet by 4. Check before submission.",
    sidesEyebrow: "Two Joined Views",
    sidesTitle: "For patient continuity and clinic reporting.",
    patientTitle: "Patient Passport & Consent",
    patientDesc:
      "Give HP-XXXX-NG ID, keep allergy/NOK note, lock full history with 4-digit PIN, and support family.",
    patientCta: "Open patient onboarding",
    providerTitle: "PHCC Desk, Scan & DHIS2",
    providerDesc:
      "Scan QR, run duplicate check, verify AI scan side-by-side, and export monthly summary.",
    providerCta: "Open provider terminal",
    privacyEyebrow: "NDPA & Safety Guardrails",
    privacyTitle: "Fast check-in. Strong lock on records.",
    privacyDesc:
      "HealthPad no dey diagnose. Role access, patient consent, and human check keep record clean.",
    t1Title: "Level 1 — Core ID & Safety Flags",
    t1Desc: "HP-XXXX-NG ID, blood/genotype, allergy note, and next-of-kin contact.",
    t2Title: "Level 2 — Verified Timeline (4-Digit PIN)",
    t2Desc: "ANC, immunisation, lab note, and verified history open with PIN.",
    privacyLink: "See privacy & NDPA rules",
    ctaTitle: "Move from loose register to verified report.",
    ctaSub: "B2B/B2G licensing for clinic and health board · ₦0 for patient.",
    ctaBtn: "Start MVP walkthrough",
  },
  yo: {
    heroLine1: "Àkọsílẹ̀ Kan.",
    heroLine2: "Múra Fún DHIS2.",
    heroBody:
      "Àwọn ilé-ìwòsàn ìpìlẹ̀ (PHCC) ní Nàìjíríà ṣì ń lo ìwé àkọsílẹ̀ tí ó túká. HealthPad ń pèsè HP-XXXX-NG ID, QR card, ìṣàyẹ̀wò ìwé pẹ̀lú AI àti ìfọwọ́sí ènìyàn, offline sync, àti ìròyìn oṣooṣù.",
    primaryCta: "Ṣẹ̀dá ìwé aláìsàn",
    secondaryCta: "Ojú-ìwé ilé-ìwòsàn",
    stat1Val: "< 10s",
    stat1Lbl: "Àkókò àwárí",
    stat2Val: "Offline",
    stat2Lbl: "Sync aládàáṣe",
    stat3Val: "₦0",
    stat3Lbl: "Kò sí owó aláìsàn",
    tier1Btn: "Ìpele 1: ID & Àyẹ̀wò",
    tier2Btn: "Ìpele 2: Ìtàn Tí A Fọwọ́ Sí",
    passportLabel: "Ìwé Ìlera PHCC",
    sampleNote: "Àpẹẹrẹ · QR & àyẹ̀wò ìṣẹ̀dà-ẹ̀dà",
    emergencyAlertTitle: "Àmì Allergy & Àṣẹ:",
    emergencyAlertBody:
      "Àkọsílẹ̀ Penicillin wà. Olùbánisọ̀rọ̀: +234 803 000 0000. Ìtàn kíkún wà ní títìpa títí a ó fi fọwọ́ sí.",
    historyTitle: "Ìtàn Àpapọ̀ Àwọn Ẹ̀ka",
    historyBadge: "Akọ̀wé Fọwọ́ Sí",
    historyBody:
      "• ANC #3 (Nov 2026) — Turaki A PHCC\n• Immunisation & BP: 118/76 mmHg · Múra fún ìròyìn",
    scanLogNote: "Ìgbàkígbà tí a bá ṣàyẹ̀wò, àṣẹ àti sync yóò wà ní àkọsílẹ̀.",
    storyEyebrow: "Ipò Gidi Ní PHCC",
    storyTitle: "Ìwé àkọsílẹ̀ kò gbọ́dọ̀ fa ìdádúró.",
    storyP1:
      "Nígbà tí fáìlì bá sọnù tàbí tí nọ́ńbà bá pọ̀ méjì, ìtọ́jú ń fa ìdádúró àti àṣìṣe ìròyìn.",
    storyP2:
      "HealthPad ń pa ID kan mọ́ fún aláìsàn, ń yí ìwé àtijọ́ padà pẹ̀lú ìfọwọ́sí, tí ó sì ń ṣe àkójọ DHIS2.",
    storyLink: "Ka àlàyé brief",
    storyCardNote: "Àyẹ̀wò QR kan ń mú àkọsílẹ̀ wá láìní wíwá lórí selifu.",
    africaEyebrow: "Fún Ìṣiṣẹ́ Ilé-Ìwòsàn Gidi",
    africaTitle: "Ìbẹ̀rẹ̀ láìda ìtọ́jú dúró tàbí ra ẹ̀rọ ńlá.",
    africaP1:
      "Ilé-ìwòsàn lè bẹ̀rẹ̀ àkọsílẹ̀ tuntun lẹ́sẹ̀kẹsẹ̀ nígbà tí ó ń ṣàyẹ̀wò àwọn fáìlì àtijọ́.",
    africaP2:
      "Ó ń ṣiṣẹ́ lórí Android, tablet, àti browser pẹ̀lú offline queue—ìwé-àṣẹ B2B/B2G ló ń san án.",
    featuresEyebrow: "Àwọn Ohun Èlò PHCC",
    featuresTitle: "Irinṣẹ́ fún akọ̀wé, nọ́ọ̀sì, àti òṣìṣẹ́ ìròyìn.",
    featuresSubtitle:
      "Fún àkọsílẹ̀ àti ìròyìn nìkan—kì í ṣe fún ìwádìí àrùn tàbí fífúnni ní oògùn fúnra rẹ̀.",
    f1Title: "Ìtàn Kan Fún Gbogbo Ẹ̀ka",
    f1Desc:
      "Pa ANC, family planning, immunisation, àti outpatient pọ̀ sínú àkọsílẹ̀ kan.",
    f2Title: "Ìṣàyẹ̀wò AI + Ìfọwọ́sí",
    f2Desc:
      "Ya fòtò ìwé àtijọ́, fi wé àbájáde AI lẹ́gbẹ̀ẹ́ ara wọn, kí o tó fọwọ́ sí.",
    f3Title: "Àyẹ̀wò Ìlọ́po-Méjì",
    f3Desc:
      "Ṣàyẹ̀wò orúkọ, fídíò/fóònù, ọjọ́-orí, àti ìbẹ̀wò tẹ́lẹ̀ láti dènà ID méjì.",
    f4Title: "Ìfitónilétí Ìdílé & Ilé-Ìwòsàn",
    f4Desc:
      "Tọ́pinpin àkọsílẹ̀ ìdílé, àṣẹ, àti ìfitónilétí sync ní tààrà.",
    svg1Title: "Sync & Ìtọ́pinpin",
    svg1Desc:
      "Wo offline queue, ìfọwọ́sí, àti ìtàn wíwọlé nígbà tí nẹ́tíwọ́ọ̀kì bá padà.",
    svg2Title: "QR Card & Offline",
    svg2Desc:
      "So HP-XXXX-NG QR card pọ̀ mọ́ ìkójọpọ̀ offline fún àwọn agbègbè.",
    checkerTitle: "Dán Àyẹ̀wò Tally Oṣooṣù Wò",
    checkerSub: "Wo bí HealthPad ṣe ń ṣàwárí ìyàtọ̀ kí ó tó lọ sí DHIS2:",
    checkSafeLabel: "Bámu (ANC + OPD)",
    checkRiskLabel: "Ìyàtọ̀ Wà",
    checkResultSafe:
      "Gbogbo 148 visits bá tally ojoojúmọ́ mu. Ó ṣetán fún DHIS2.",
    checkResultRisk:
      "Ìyàtọ̀ wà: Immunisation pọ̀ ju tally sheet lọ ní 4. Ṣàyẹ̀wò ṣáájú fífi ránṣẹ́.",
    sidesEyebrow: "Ojú-Ìwò Méjì Tí Ó Ṣiṣẹ́ Pọ̀",
    sidesTitle: "Fún ìtọ́jú aláìsàn àti ìròyìn ilé-ìwòsàn.",
    patientTitle: "Ìwé Aláìsàn & Àṣẹ",
    patientDesc:
      "Pèsè HP-XXXX-NG ID, pa allergy/NOK mọ́, dáàbò bo ìtàn pẹ̀lú PIN, kí o sì ṣe àtìlẹ́yìn fún ìdílé.",
    patientCta: "Ṣí ìbẹ̀rẹ̀ aláìsàn",
    providerTitle: "Desk PHCC, Scan & DHIS2",
    providerDesc:
      "Ṣàyẹ̀wò QR, ṣe àyẹ̀wò ìlọ́po-méjì, fọwọ́ sí AI scan, kí o sì ṣe àkójọ oṣooṣù.",
    providerCta: "Ṣí ojú-ìwé olùtọ́jú",
    privacyEyebrow: "Ààbò NDPA & Ìṣàkóso",
    privacyTitle: "Àwárí kíákíá. Ààbò tó pọ̀ fún àkọsílẹ̀.",
    privacyDesc:
      "HealthPad kì í ṣe àyẹ̀wò àrùn. Àṣẹ iṣẹ́, ìfọwọ́sí aláìsàn, àti ìdánilójú ènìyàn wà ní ipò.",
    t1Title: "Ìpele 1 — ID & Àmì Ààbò",
    t1Desc: "HP-XXXX-NG ID, ẹ̀yà ẹ̀jẹ̀/genotype, allergy, àti olùbánisọ̀rọ̀.",
    t2Title: "Ìpele 2 — Ìtàn Tí A Fọwọ́ Sí (PIN 4)",
    t2Desc: "ANC, immunisation, lab, àti ìtàn tí a fọwọ́ sí pẹ̀lú PIN.",
    privacyLink: "Wo ìlànà NDPA",
    ctaTitle: "Láti ìwé tí ó túká sí ìròyìn tí ó péye.",
    ctaSub: "Ìwé-àṣẹ B2B/B2G fún ilé-ìwòsàn · ₦0 fún aláìsàn.",
    ctaBtn: "Bẹ̀rẹ̀ ìwòran MVP",
  },
  ig: {
    heroLine1: "Ndekọ Otu.",
    heroLine2: "Njikere DHIS2.",
    heroBody:
      "Ụlọ ọgwụ PHCC na Naịjirịa ka na-eji akwụkwọ ndekọ gbasasịrị. HealthPad na-enye HP-XXXX-NG ID, kaadị QR, nyocha akwụkwọ AI na nkwado mmadụ, offline sync, na akụkọ ọnwa.",
    primaryCta: "Mepụta paspọtụ onye ọrịa",
    secondaryCta: "Ọ́dụ̀ ụlọ ọgwụ & QR",
    stat1Val: "< 10s",
    stat1Lbl: "Nchọta faịlụ",
    stat2Val: "Offline",
    stat2Lbl: "Sync akpaaka",
    stat3Val: "₦0",
    stat3Lbl: "Enweghị ụgwọ ọrịa",
    tier1Btn: "Ọkwa 1: ID & Nlele",
    tier2Btn: "Ọkwa 2: Akụkọ Ekwadoro",
    passportLabel: "Paspọtụ PHCC",
    sampleNote: "Ọmụmaatụ · QR & nlele mpụta abụọ",
    emergencyAlertTitle: "Ọkwa Allergy & Nkwado:",
    emergencyAlertBody:
      "Ndekọ Penicillin dị. Onye mberede: +234 803 000 0000. Akụkọ zuru ezu ga-anọ na mkpọchi ruo nkwado.",
    historyTitle: "Usoro Oge Ọrụ Niile",
    historyBadge: "Odeakwụkwọ Kwadoro",
    historyBody:
      "• ANC #3 (Nov 2026) — Turaki A PHCC\n• Immunisation & BP: 118/76 mmHg · Njikere maka tally",
    scanLogNote: "Nyocha ọ bụla na-edekọ nkwado na ọnọdụ sync.",
    storyEyebrow: "Ọnọdụ PHCC N'ezie",
    storyTitle: "Akwụkwọ ekwesịghị igbu oge nlekọta ma ọ bụ akụkọ.",
    storyP1:
      "Mgbe faịlị furu efu ma ọ bụ nọmba abụọ pụtara, ndị ọrụ na-efu oge tupu ọgwụgwọ amalite.",
    storyP2:
      "HealthPad na-edobe otu ID maka onye ọrịa, na-enyocha akwụkwọ ochie na nkwado mmadụ, ma na-edozi DHIS2.",
    storyLink: "Gụọ brief & nhazi",
    storyCardNote: "Otu nyocha QR na-ewepụta ndekọ ngwa ngwa.",
    africaEyebrow: "Maka Ọrụ Ụlọ Ọgwụ N'ezie",
    africaTitle: "Malite na-akwụsịghị ọrụ ma ọ bụ ịzụta nnukwu ígwè.",
    africaP1:
      "Ụlọ ọgwụ nwere ike ịdebanye nleta ọhụrụ ozugbo ka a na-enyocha akwụkwọ ochie.",
    africaP2:
      "Ọ na-arụ ọrụ na Android, tablet, na braụza nwere offline queue—B2B/B2G na-akwụ ụgwọ.",
    featuresEyebrow: "Ngwa PHCC Dị Mkpa",
    featuresTitle: "Ngwa doro anya maka ndị odeakwụkwọ na ndị nọọsụ.",
    featuresSubtitle:
      "Maka ndekọ na akụkọ naanị—ọ bụghị nchọpụta ọrịa ma ọ bụ inye ọgwụ n'onwe ya.",
    f1Title: "Otu Usoro Oge Maka Ụlọ Ọrụ Niile",
    f1Desc:
      "Debe ANC, family planning, immunisation, na outpatient n'otu ndekọ.",
    f2Title: "Nyocha Akwụkwọ AI + Nkwado",
    f2Desc:
      "See foto akwụkwọ ochie, tụnyere ederede AI n'akụkụ foto, wee kwado.",
    f3Title: "Nchọpụta Faịlụ Abụọ",
    f3Desc:
      "Lelee aha, ekwentị, afọ, na nleta gara aga iji gbochie ID abụọ.",
    f4Title: "Ọkwa Ezinụlọ & Ụlọ Ọgwụ",
    f4Desc:
      "Soro ndekọ ezinụlọ, nkwado, na ọkwa sync ozugbo.",
    svg1Title: "Sync & Ndekọ Nyocha",
    svg1Desc:
      "Hụ offline queue, nkwado, na ndekọ mgbe netwọk laghachiri.",
    svg2Title: "Kaadị QR & Offline",
    svg2Desc:
      "Jikọta kaadị QR HP-XXXX-NG na njide offline maka obodo.",
    checkerTitle: "Nwalee Nlele Tally Kwa Ọnwa",
    checkerSub: "Lee ka HealthPad si achọpụta ndakọrịtaghị tupu DHIS2:",
    checkSafeLabel: "Kwekọrọ (ANC + OPD)",
    checkRiskLabel: "Enwere Ndakọrịtaghị",
    checkResultSafe:
      "Nleta 148 niile kwekọrọ na tally kwa ụbọchị. Njikere maka DHIS2.",
    checkResultRisk:
      "Ndakọrịtaghị dị: Immunisation karịrị tally sheet site na 4. Lelee tupu izipu.",
    sidesEyebrow: "Ụzọ Abụọ Jikọrọ Ọnụ",
    sidesTitle: "Maka ọganihu onye ọrịa na akụkọ ụlọ ọgwụ.",
    patientTitle: "Paspọtụ Onye Ọrịa & Nkwado",
    patientDesc:
      "Nye HP-XXXX-NG ID, debe allergy/NOK, kpọchie akụkọ na PIN, kwado ezinụlọ.",
    patientCta: "Mepee mmalite onye ọrịa",
    providerTitle: "Desk PHCC, Nyocha & DHIS2",
    providerDesc:
      "Nyochaa QR, mee nlele mpụta abụọ, kwado AI scan, zipụ nchịkọta ọnwa.",
    providerCta: "Mepee ọ́dụ̀ ndị ọrụ ahụike",
    privacyEyebrow: "Nchebe NDPA & Nlekọta",
    privacyTitle: "Nchọta ngwa ngwa. Nchebe siri ike maka ndekọ.",
    privacyDesc:
      "HealthPad anaghị achọpụta ọrịa. Ọrụ, nkwado, na nlele mmadụ na-echebe ndekọ.",
    t1Title: "Ọkwa 1 — ID & Ọkwa Nchekwa",
    t1Desc: "HP-XXXX-NG ID, otu ọbara/genotype, allergy, na onye mberede.",
    t2Title: "Ọkwa 2 — Akụkọ Ekwadoro (PIN 4)",
    t2Desc: "ANC, immunisation, lab, na akụkọ ekwadoro na PIN.",
    privacyLink: "Hụ iwu NDPA",
    ctaTitle: "Site na akwụkwọ gbasasịrị gaa na akụkọ kwadoro.",
    ctaSub: "Ikike B2B/B2G maka ụlọ ọgwụ · ₦0 maka onye ọrịa.",
    ctaBtn: "Malite njem MVP",
  },
  ha: {
    heroLine1: "Bayani Guda.",
    heroLine2: "A Shirye Don DHIS2.",
    heroBody:
      "Cibiyoyin lafiya na PHCC a Najeriya na amfani da rajistar takarda mai watsewa. HealthPad na bayar da HP-XXXX-NG ID, katin QR, duba takarda da AI tare da tabbatarwar mutum, offline sync, da rahoton wata-wata.",
    primaryCta: "Yi katin mara lafiya",
    secondaryCta: "Shafin asibiti & QR",
    stat1Val: "< 10s",
    stat1Lbl: "Lokacin bincike",
    stat2Val: "Offline",
    stat2Lbl: "Sync kai tsaye",
    stat3Val: "₦0",
    stat3Lbl: "Babu kuɗi ga mara lafiya",
    tier1Btn: "Mataki 1: ID & Duba",
    tier2Btn: "Mataki 2: Tarihin Tabbatarwa",
    passportLabel: "Katin PHCC",
    sampleNote: "Misali · QR & duba kwafi",
    emergencyAlertTitle: "Alamar Allergy & Yarda:",
    emergencyAlertBody:
      "Akwai bayanin Penicillin. Wanda za a kira: +234 803 000 0000. Cikakken tarihi a rufe yake sai an tabbatar.",
    historyTitle: "Jerin Kulawa Na Sashe",
    historyBadge: "Magatakarda Ya Tabbatar",
    historyBody:
      "• ANC #3 (Nov 2026) — Turaki A PHCC\n• Immunisation & BP: 118/76 mmHg · A shirye don tally",
    scanLogNote: "Kowane dubawa na rubuta yarda da matsayin sync.",
    storyEyebrow: "Gaskiyar PHCC",
    storyTitle: "Takarda bai kamata ta jinkirta kulawa ko rahoto ba.",
    storyP1:
      "Idan fayil ya ɓace ko lamba ta yi kwafi, ma'aikata na ɓata lokaci kafin jiyya ta fara.",
    storyP2:
      "HealthPad na kiyaye ID ɗaya ga kowane mara lafiya, yana tantance takardu da tabbatarwa, kuma yana daidaita DHIS2.",
    storyLink: "Karanta brief & tsari",
    storyCardNote: "Duba QR ɗaya na kawo bayani cikin sauri ba tare da binciken shiryayye ba.",
    africaEyebrow: "Don Aikin Asibiti Na Gaske",
    africaTitle: "Fara ba tare da tsayar da asibiti ko tsadar na'ura ba.",
    africaP1:
      "Asibiti na iya fara rajistar sabbin ziyara nan take yayin da ake duba tsofaffin takardu.",
    africaP2:
      "Yana aiki akan Android, tablet, da burauza tare da offline queue—lasisin B2B/B2G ke biya.",
    featuresEyebrow: "Kayan Aikin PHCC",
    featuresTitle: "Kayan aiki masu sauƙi ga magatakarda da nas.",
    featuresSubtitle:
      "Don adana bayani da rahoto kaɗai—ba don gano cuta ko rubuta magani da kansa ba.",
    f1Title: "Tarihi Guda Ga Dukkan Sashe",
    f1Desc:
      "Haɗa ANC, family planning, immunisation, da outpatient a bayani ɗaya.",
    f2Title: "Duba Takarda Da AI + Tabbatarwa",
    f2Desc:
      "Ɗauki hoton tsohuwar takarda, kwatanta rubutun AI da hoton, sannan ka amince.",
    f3Title: "Gano Kwafin Fayil",
    f3Desc:
      "Duba suna, waya, shekaru, da ziyarar da ta gabata don hana ID biyu.",
    f4Title: "Sanarwar Iyali & Asibiti",
    f4Desc:
      "Bi diddigin bayanan iyali, yarda, da sanarwar sync kai tsaye.",
    svg1Title: "Sync & Diddigin Duba",
    svg1Desc:
      "Ga offline queue, tabbatarwa, da rajistar shiga idan intanet ya dawo.",
    svg2Title: "Katin QR & Offline",
    svg2Desc:
      "Haɗa katin QR na HP-XXXX-NG da ɗaukar bayani ba tare da intanet ba.",
    checkerTitle: "Gwada Duba Tally Na Wata",
    checkerSub: "Ga yadda HealthPad ke gano saɓani kafin DHIS2:",
    checkSafeLabel: "Daidai (ANC + OPD)",
    checkRiskLabel: "Akwai Saɓani",
    checkResultSafe:
      "Dukkan ziyara 148 sun yi daidai da tally na yau. A shirye don DHIS2.",
    checkResultRisk:
      "Akwai saɓani: Immunisation ya fi tally sheet da 4. Duba kafin aikawa.",
    sidesEyebrow: "Fuska Biyu Masu Haɗaka",
    sidesTitle: "Don ci gaban mara lafiya da rahoton asibiti.",
    patientTitle: "Katin Mara Lafiya & Yarda",
    patientDesc:
      "Bayar da HP-XXXX-NG ID, kiyaye allergy/NOK, rufe tarihi da PIN, tallafa wa iyali.",
    patientCta: "Buɗe rajistar mara lafiya",
    providerTitle: "Desk PHCC, Duba & DHIS2",
    providerDesc:
      "Duba QR, gano kwafi, tabbatar da AI scan, fitar da taƙaitaccen rahoto.",
    providerCta: "Buɗe shafin ma'aikata",
    privacyEyebrow: "Tsaron NDPA & Kulawa",
    privacyTitle: "Bincike da sauri. Tsaro mai ƙarfi ga bayani.",
    privacyDesc:
      "HealthPad ba ya gano cuta. Matsayi, yarda, da tabbatarwar mutum na kare bayani.",
    t1Title: "Mataki 1 — ID & Alamar Tsaro",
    t1Desc: "HP-XXXX-NG ID, rukunin jini/genotype, allergy, da lambar gaggawa.",
    t2Title: "Mataki 2 — Tarihin Tabbatarwa (PIN 4)",
    t2Desc: "ANC, immunisation, lab, da tarihin da aka tabbatar da PIN.",
    privacyLink: "Duba ƙa'idar NDPA",
    ctaTitle: "Daga rajista mai watsewa zuwa rahoto amintacce.",
    ctaSub: "Lasisi na B2B/B2G ga asibitoci · ₦0 ga mara lafiya.",
    ctaBtn: "Fara yawon MVP",
  },
};

function ScrollReplaySvg({ src, label }: { src: string; label: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [playCount, setPlayCount] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPlayCount((c) => c + 1);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-64 rounded-[16px] bg-white border border-[#E2E8F0] p-4 flex items-center justify-center overflow-hidden"
    >
      {playCount > 0 && (
        <object
          key={`${src}-${playCount}`}
          type="image/svg+xml"
          data={src}
          className="h-full w-auto max-w-full pointer-events-none"
          aria-label={label}
        />
      )}
    </div>
  );
}

export default function LandingPage() {
  const { language } = useLanguage();
  const t = COPY[language];

  const [previewMode, setPreviewMode] = useState<"emergency" | "full">("emergency");
  const [tallyState, setTallyState] = useState<"balanced" | "mismatch">("balanced");

  const featureCards = [
    {
      title: t.f1Title,
      desc: t.f1Desc,
      image: "/images/doctor-consultation.jpg",
      icon: <Stethoscope weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "",
      cropClass: "object-cover object-top",
    },
    {
      title: t.f2Title,
      desc: t.f2Desc,
      image: "/images/pharmacy-check.jpg",
      icon: <Scan weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "",
      cropClass: "object-cover object-top",
    },
    {
      title: t.f3Title,
      desc: t.f3Desc,
      image: "/images/lab-test.jpg",
      icon: <FileText weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "",
      cropClass: "object-cover object-top",
    },
    {
      title: t.f4Title,
      desc: t.f4Desc,
      image: "/images/family-care.jpg",
      icon: <UsersThree weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "animate-pulse",
      cropClass: "object-cover object-top",
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-[#0A1628]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 pt-8 pb-14 sm:pt-14 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <h1 className="text-[40px] sm:text-6xl lg:text-[64px] font-bold tracking-[-0.04em] leading-[1.05] text-[#0A1628]">
              {t.heroLine1}
              <span className="block text-[#006EFF]">{t.heroLine2}</span>
            </h1>

            <p className="text-[15px] sm:text-lg text-[#475569] leading-[1.65] max-w-xl">
              {t.heroBody}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                href="/onboarding"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors shadow-lg shadow-[#006EFF]/20"
              >
                {t.primaryCta}
                <ArrowRight
                  weight="bold"
                  className="w-4 h-4 transition-transform group-hover:translate-x-1"
                />
              </Link>
              <Link
                href="/provider/scan"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-[#0A1628] text-sm font-bold hover:border-[#0A1628] transition-colors"
              >
                <QrCode weight="duotone" className="w-5 h-5 text-[#006EFF]" />
                {t.secondaryCta}
              </Link>
            </div>

            {/* Trust Strip */}
            <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-3 gap-3 max-w-md">
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">{t.stat1Val}</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">{t.stat1Lbl}</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">{t.stat2Val}</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">{t.stat2Lbl}</p>
              </div>
              <div>
                <p className="text-lg sm:text-2xl font-bold text-[#0A1628]">{t.stat3Val}</p>
                <p className="text-[11px] sm:text-xs text-[#64748B] font-medium">{t.stat3Lbl}</p>
              </div>
            </div>
          </div>

          {/* Right Interactive Passport */}
          <div className="lg:col-span-6 w-full max-w-[520px] mx-auto lg:max-w-none">
            <div className="bg-[#0A1628] rounded-[24px] sm:rounded-[32px] p-4 sm:p-7 flex flex-col items-center gap-4 shadow-2xl shadow-[#0A1628]/20">
              <div className="inline-flex p-1 rounded-full bg-white/10 border border-white/15 max-w-full">
                <button
                  type="button"
                  onClick={() => setPreviewMode("emergency")}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    previewMode === "emergency"
                      ? "bg-[#006EFF] text-white"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  {t.tier1Btn}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("full")}
                  className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    previewMode === "full"
                      ? "bg-[#006EFF] text-white"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  {t.tier2Btn}
                </button>
              </div>

              <div className="w-full max-w-[420px] bg-white rounded-[20px] p-4 sm:p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/images/logo-blue.png"
                    alt="HealthPad"
                    className="h-4 sm:h-5 w-auto object-contain"
                  />
                  <span className="text-[10px] sm:text-[11px] font-bold tracking-widest text-[#64748B] uppercase">
                    {t.passportLabel}
                  </span>
                </div>

                <div className="h-px bg-[#E2E8F0]" />

                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h2 className="text-lg sm:text-xl font-bold text-[#0A1628] truncate">
                      Adebayo Ogunleye
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-[#006EFF]">
                      HP-8492-NG
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#475569] truncate">
                      DOB: 14 Aug 2001 · PHCC Registry
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-[#64748B]">
                      {t.sampleNote}
                    </p>
                  </div>

                  <div className="p-1.5 sm:p-2 bg-white rounded-xl border border-[#E2E8F0] shrink-0">
                    <QRCodeSVG
                      value="https://healthpad-omega.vercel.app/provider/patient/HP-8492-NG"
                      size={72}
                      level="M"
                      fgColor="#0A1628"
                      bgColor="#FFFFFF"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#F1F5F9] rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B]">
                      Blood / Geno
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#0A1628] mt-0.5">
                      O+ · AS
                    </p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-bold text-red-700">
                      Allergy
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-red-800 mt-0.5 truncate">
                      Penicillin
                    </p>
                  </div>
                  <div className="bg-[#F1F5F9] rounded-xl p-2.5">
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B]">
                      Visits
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#0A1628] mt-0.5">
                      12 verified
                    </p>
                  </div>
                </div>

                {previewMode === "emergency" ? (
                  <div className="rounded-xl bg-red-50/70 border border-red-200/80 p-3 flex items-start gap-2.5">
                    <WarningOctagon
                      weight="fill"
                      className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0 mt-0.5"
                    />
                    <p className="text-[11px] sm:text-xs text-[#334155] leading-relaxed">
                      <span className="font-bold text-red-800">
                        {t.emergencyAlertTitle}
                      </span>{" "}
                      {t.emergencyAlertBody}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs">
                      <span className="font-bold text-[#0A1628]">
                        {t.historyTitle}
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-bold text-[#006EFF]">
                        {t.historyBadge}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#334155] leading-relaxed whitespace-pre-line">
                      {t.historyBody}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-medium text-white/80 text-center px-2">
                <ShieldCheck weight="fill" className="w-4 h-4 text-[#6EADFF] shrink-0" />
                <span>{t.scanLogNote}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STORY & PORTABLE CARE SECTION */}
      <section className="w-full bg-[#0A1628] text-white py-16 sm:py-24">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 space-y-16 sm:space-y-24">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
                {t.storyEyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
                {t.storyTitle}
              </h2>
              <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed">
                {t.storyP1}
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                {t.storyP2}
              </p>
              <div className="pt-1">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#6EADFF] hover:text-white transition-colors"
                >
                  {t.storyLink}
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 h-[340px] sm:h-[380px] lg:h-[400px] bg-slate-900">
                <Image
                  src="/images/emergency-room.jpg"
                  alt="Primary healthcare triage and intake"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/90 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 flex items-center gap-3 bg-[#0A1628]/90 backdrop-blur-md border border-white/15 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                  <ClockCountdown weight="duotone" className="w-6 h-6 sm:w-7 sm:h-7 text-[#6EADFF] shrink-0" />
                  <p className="text-[11px] sm:text-sm text-slate-200 font-medium leading-snug">
                    {t.storyCardNote}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 w-full max-w-md mx-auto">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 h-[360px] sm:h-[400px] lg:h-[420px] bg-slate-900">
                <Image
                  src="/images/paper-folders.jpg"
                  alt="Stacked paper medical folders"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 448px"
                  className="object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 sm:space-y-5">
              <div className="flex items-center gap-2 text-[#6EADFF]">
                <GlobeHemisphereWest weight="duotone" className="w-5 h-5" />
                <span className="text-xs font-bold tracking-[0.14em] uppercase">
                  {t.africaEyebrow}
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15]">
                {t.africaTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-slate-300 leading-relaxed">
                {t.africaP1}
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                {t.africaP2}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MVP FEATURES, 2 SVGS & TALLY RECONCILIATION CHECK */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 py-16 sm:py-24 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            {t.featuresEyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            {t.featuresTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {t.featuresSubtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 items-stretch">
          {featureCards.map((item) => (
            <div
              key={item.title}
              className="bg-[#F8FAFC] rounded-[22px] p-5 border border-[#E2E8F0] flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                <div className="relative w-full h-80 sm:h-64 lg:h-72 overflow-hidden rounded-[16px] bg-white border border-[#E2E8F0]">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className={item.cropClass}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0 ${item.iconAnim}`}
                  >
                    {item.icon}
                  </span>
                  <h3 className="text-base font-bold text-[#0A1628] leading-snug">
                    {item.title}
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 2 Native Animated SVGs with Scroll-Into-View Replay */}
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0] flex flex-col justify-between gap-4">
            <ScrollReplaySvg src="/images/multilingual-chat.svg" label={t.svg1Title} />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0A1628]">{t.svg1Title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.svg1Desc}</p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0] flex flex-col justify-between gap-4">
            <ScrollReplaySvg src="/images/offline-card.svg" label={t.svg2Title} />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0A1628]">{t.svg2Title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.svg2Desc}</p>
            </div>
          </div>
        </div>

        {/* Interactive Tally Reconciliation Preview */}
        <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0A1628]">{t.checkerTitle}</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">{t.checkerSub}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTallyState("balanced")}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  tallyState === "balanced"
                    ? "bg-[#006EFF] text-white border-[#006EFF]"
                    : "bg-white text-[#0A1628] border-[#CBD5E1]"
                }`}
              >
                {t.checkSafeLabel}
              </button>
              <button
                type="button"
                onClick={() => setTallyState("mismatch")}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  tallyState === "mismatch"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-[#0A1628] border-[#CBD5E1]"
                }`}
              >
                {t.checkRiskLabel}
              </button>
            </div>
          </div>

          <div
            className={`mt-4 rounded-xl p-3.5 text-xs sm:text-sm font-medium flex items-start gap-2.5 ${
              tallyState === "balanced"
                ? "bg-emerald-50 text-emerald-950 border border-emerald-200"
                : "bg-amber-50 text-amber-950 border border-amber-200"
            }`}
          >
            {tallyState === "balanced" ? (
              <CheckCircle weight="fill" className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <WarningOctagon weight="fill" className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <span>{tallyState === "balanced" ? t.checkResultSafe : t.checkResultRisk}</span>
          </div>
        </div>
      </section>

      {/* FOR PATIENTS & PROVIDERS */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 pb-16 sm:pb-24">
        <div className="max-w-2xl space-y-2.5 mb-10">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            {t.sidesEyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            {t.sidesTitle}
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#006EFF] flex items-center justify-center text-white">
                <UserCircle weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                {t.patientTitle}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {t.patientDesc}
              </p>
            </div>
            <Link
              href="/onboarding"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors"
            >
              {t.patientCta}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0A1628] flex items-center justify-center text-white">
                <Hospital weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                {t.providerTitle}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {t.providerDesc}
              </p>
            </div>
            <Link
              href="/provider/scan"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-white border-2 border-[#0A1628] text-[#0A1628] text-sm font-bold hover:bg-[#0A1628] hover:text-white transition-colors"
            >
              {t.providerCta}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PRIVACY & CONSENT ARCHITECTURE */}
      <section className="w-full bg-[#F8FAFC] border-t border-[#E2E8F0] py-16 sm:py-24">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
                {t.privacyEyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628] leading-tight">
                {t.privacyTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#475569] leading-relaxed">
                {t.privacyDesc}
              </p>

              <div className="space-y-3.5 pt-1">
                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <FirstAidKit weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      {t.t1Title}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {t.t1Desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <LockKey weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      {t.t2Title}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {t.t2Desc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline"
                >
                  {t.privacyLink}
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 w-full max-w-[440px] mx-auto">
              <div className="relative rounded-[24px] overflow-hidden border border-[#E2E8F0] shadow-xl h-[420px] sm:h-[460px] bg-white">
                <Image
                  src="/images/doctor-tablet.jpg"
                  alt="Healthcare provider with digital medical tablet"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 440px"
                  className="object-cover object-[50%_20%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="w-full bg-[#006EFF]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14 py-14 sm:py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain mb-2"
            />
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {t.ctaTitle}
            </h2>
            <p className="text-sm sm:text-base text-white/90">
              {t.ctaSub}
            </p>
          </div>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#0A1628] text-sm font-bold hover:bg-[#EFF6FF] transition-colors shrink-0 shadow-lg"
          >
            {t.ctaBtn}
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
