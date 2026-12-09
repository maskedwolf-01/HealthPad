"use client";

import React, { useState } from "react";
import Link from "next/link";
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
  Pill,
  FileText,
  UsersThree,
  Stethoscope,
  CheckCircle,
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
    heroLine1: "Your Health.",
    heroLine2: "Unified.",
    heroBody:
      "You can send money to anyone in seconds, yet in a medical emergency, doctors often don't know your blood group, genotype, or severe drug allergies. HealthPad puts your care story in one clear, trusted place for you and your family.",
    primaryCta: "Create your passport",
    secondaryCta: "Provider terminal",
    stat1Val: "< 3s",
    stat1Lbl: "Emergency lookup",
    stat2Val: "2-Tier",
    stat2Lbl: "PIN protection",
    stat3Val: "100%",
    stat3Lbl: "Yours to control",
    tier1Btn: "Tier 1: Emergency",
    tier2Btn: "Tier 2: Full History",
    passportLabel: "Digital Passport",
    sampleNote: "Sample profile · Live QR",
    emergencyAlertTitle: "Emergency Alert:",
    emergencyAlertBody:
      "Severe Penicillin allergy. Next of kin: +234 803 000 0000. Full history stays locked until PIN entry.",
    historyTitle: "Verified Clinical History",
    historyBadge: "PIN Unlocked",
    historyBody:
      "• Malaria treated (Oct 2026) — FUOYE Health Centre\n• Last BP: 118/76 mmHg · No active prescriptions",
    scanLogNote: "Every clinic or pharmacy scan alerts you right away.",
    storyEyebrow: "Why We Built HealthPad",
    storyTitle: "A sudden emergency shouldn't leave doctors guessing.",
    storyP1:
      "Too many families face heartbreaking moments when a loved one arrives at the hospital and nobody has their medical notes handy. Even on regular clinic visits, people repeat tests or struggle to remember old prescriptions.",
    storyP2:
      "HealthPad keeps your vital details ready when seconds matter, while keeping your full health story safe and easy to share whenever you visit a clinic or pharmacy.",
    storyLink: "Read our story",
    storyCardNote: "One scan gives emergency helpers life-saving details in under 3 seconds.",
    africaEyebrow: "Caring Beyond One Clinic",
    africaTitle: "Your health story travels with you—not locked in one drawer.",
    africaP1:
      "Health records shouldn't stay stuck inside a single hospital or notebook when you move, visit family, or see a specialist in another city.",
    africaP2:
      "With HealthPad, you carry your health summary with you, and clinics or chemists can open what they need in a regular web browser without buying expensive machines.",
    featuresEyebrow: "Everything HealthPad Can Do For You",
    featuresTitle: "Everyday care tools made warm, clear, and easy to use.",
    featuresSubtitle:
      "From checking a drug pack at the chemist to getting ready before seeing a doctor, everything is written in plain language you can trust.",
    f1Title: "Talk Before You Walk In",
    f1Desc:
      "Share how your body is feeling in plain words before your visit so the doctor gets a clear summary early.",
    f2Title: "Chemist & Allergy Check",
    f2Desc:
      "Snap a picture of a medicine pack or prescription to spot possible allergy or medicine clashes before you take it.",
    f3Title: "Plain-English Lab Notes",
    f3Desc:
      "Take a photo of lab results or old paper notes and see what the numbers mean in simple, everyday words.",
    f4Title: "Family Care & Live Alerts",
    f4Desc:
      "Care for parents, children, or siblings from one account, with instant alerts whenever someone checks your card.",
    checkerTitle: "Try Quick Medicine Safety Check",
    checkerSub: "Tap a sample drug check to see how HealthPad warns you in plain words:",
    checkSafeLabel: "Paracetamol 500mg",
    checkRiskLabel: "Amoxicillin (Penicillin group)",
    checkResultSafe:
      "Safe match for Adebayo (O+, AS) with no clash against current notes. Always follow the right dose.",
    checkResultRisk:
      "Careful! Adebayo has a recorded Penicillin allergy. Ask a doctor or pharmacist for a safe option first.",
    sidesEyebrow: "Built For Real People & Care Teams",
    sidesTitle: "Helpful for families at home and busy care workers.",
    patientTitle: "For You & Your Family",
    patientDesc:
      "Keep emergency details ready, turn paper notes into clean records, protect private history with a 4-digit PIN, and look after family members easily.",
    patientCta: "Start your health passport",
    providerTitle: "For Clinics, Chemists & Care Teams",
    providerDesc:
      "Open the terminal in any browser, scan a QR code for urgent vitals, check allergy alerts quickly, and save clear care updates that sync right away.",
    providerCta: "Open provider terminal",
    privacyEyebrow: "Privacy & Trust First",
    privacyTitle: "Fast help in emergencies. Strong lock on private records.",
    privacyDesc:
      "Your health details are deeply personal. Emergency responders see only what saves lives first, while your full history stays protected behind your 4-digit PIN.",
    t1Title: "Tier 1 — Emergency Details",
    t1Desc: "Blood group, genotype, serious allergies, and emergency contact ready fast.",
    t2Title: "Tier 2 — Full Health History (4-Digit PIN)",
    t2Desc: "Past treatments, lab results, and prescriptions open only with your PIN.",
    privacyLink: "See how we protect your records",
    ctaTitle: "Keep your health story safe and ready.",
    ctaSub: "Free emergency passport for individuals. Clear care whenever you need it.",
    ctaBtn: "Get started free",
  },
  pcm: {
    heroLine1: "Your Health.",
    heroLine2: "One Place.",
    heroBody:
      "You fit send money to anybody for three seconds, but if emergency happen, doctor no dey always know your blood group, genotype, or drug wey fit harm you. HealthPad put your health gist together for one safe place wey you get control.",
    primaryCta: "Make your health card",
    secondaryCta: "Clinic & chemist screen",
    stat1Val: "< 3s",
    stat1Lbl: "Quick emergency check",
    stat2Val: "2-Step",
    stat2Lbl: "PIN lock security",
    stat3Val: "100%",
    stat3Lbl: "Na you get am",
    tier1Btn: "Level 1: Emergency",
    tier2Btn: "Level 2: Full Gist",
    passportLabel: "Health Passport",
    sampleNote: "Sample person · Real QR",
    emergencyAlertTitle: "Emergency Warning:",
    emergencyAlertBody:
      "Penicillin no good for am at all. Person to call: +234 803 000 0000. Full record lock until you put PIN.",
    historyTitle: "Confirmed Health Gist",
    historyBadge: "PIN Open",
    historyBody:
      "• Treat malaria (Oct 2026) — FUOYE Health Centre\n• Last BP: 118/76 mmHg · No active drug now",
    scanLogNote: "Any time clinic or chemist scan am, alert go enter your phone sharp-sharp.",
    storyEyebrow: "Why We Start HealthPad",
    storyTitle: "Emergency no suppose turn to guessing game.",
    storyP1:
      "Plenty families don suffer when person rush go hospital and nobody get correct medical info. Even normal clinic visit, people dey pay for same test again or forget drug name.",
    storyP2:
      "HealthPad keep your important health info ready when time dey tight, while keeping your full story safe for your hand.",
    storyLink: "Read our story",
    storyCardNote: "One scan show urgent health info under 3 seconds.",
    africaEyebrow: "Care Wey Dey Move With You",
    africaTitle: "Your health record no suppose lock inside one hospital drawer.",
    africaP1:
      "When you travel, visit family, or go another clinic, your health story suppose follow you cleanly without stress.",
    africaP2:
      "HealthPad dey for your hand, and hospital or chemist fit open am for normal browser without big machine.",
    featuresEyebrow: "Wetin HealthPad Fit Do For You",
    featuresTitle: "Simple health tools wey everybody fit understand.",
    featuresSubtitle:
      "Whether you dey chemist go buy drug or dey prepare before doctor see you, everything dey clear without big grammar.",
    f1Title: "Talk Before Doctor See You",
    f1Desc:
      "Yarn how your body dey before you enter consultation room so doctor go get clear summary ahead.",
    f2Title: "Chemist & Allergy Check",
    f2Desc:
      "Snap photo of medicine pack or prescription to check if e fit clash with allergy or another drug.",
    f3Title: "Lab Result For Plain Words",
    f3Desc:
      "Snap lab paper or old hospital note and see wetin the result mean in simple words wey no confuse person.",
    f4Title: "Family Care & Instant Alert",
    f4Desc:
      "Manage health card for mama, papa, pikin, or brother under one account, plus alert when person check am.",
    checkerTitle: "Try Quick Drug Safety Check",
    checkerSub: "Tap one sample below to see how HealthPad warn you in plain words:",
    checkSafeLabel: "Paracetamol 500mg",
    checkRiskLabel: "Amoxicillin (Penicillin family)",
    checkResultSafe:
      "E align well for Adebayo (O+, AS) with no clash for current note. Follow correct dosage.",
    checkResultRisk:
      "Abeg hold on! Adebayo get Penicillin allergy for record. Ask doctor or pharmacist for safe option first.",
    sidesEyebrow: "For Families & Care Workers",
    sidesTitle: "E help people for house and e help busy clinics too.",
    patientTitle: "For You & Your Family",
    patientDesc:
      "Keep emergency info ready, turn paper note to digital record, lock private gist with 4-digit PIN, and care for family easily.",
    patientCta: "Start your health passport",
    providerTitle: "For Hospitals, Chemists & Care Teams",
    providerDesc:
      "Open terminal for any browser, scan QR code for sharp emergency info, see allergy alert, and save update wey sync quick.",
    providerCta: "Open provider terminal",
    privacyEyebrow: "Privacy & Trust First",
    privacyTitle: "Sharp help for emergency. Strong lock for private record.",
    privacyDesc:
      "Your health gist na your private matter. Emergency helper see only wetin go save life quick, while full record stay locked with PIN.",
    t1Title: "Level 1 — Emergency Info",
    t1Desc: "Blood group, genotype, serious allergy, and emergency contact dey ready quick.",
    t2Title: "Level 2 — Full Health History (4-Digit PIN)",
    t2Desc: "Old treatment, lab result, and drug history open only when you allow with PIN.",
    privacyLink: "See how we protect your record",
    ctaTitle: "Keep your health story safe and ready.",
    ctaSub: "Free emergency passport for individuals. Clear care whenever you need am.",
    ctaBtn: "Get started free",
  },
  yo: {
    heroLine1: "Ìlera Rẹ.",
    heroLine2: "Ní Ibì Kan.",
    heroBody:
      "O lè fi owó ránṣẹ́ ní ìṣẹ́jú díẹ̀, ṣùgbọ́n nígbà pàjáwìrì ìlera, àwọn dókítà sábà máa ń fẹ́ mọ ẹ̀yà ẹ̀jẹ̀, genotype, tàbí oògùn tí kò dára fún ẹni náà kíákíá. HealthPad ń ṣe àkójọ ìtàn ìlera rẹ ní ọ̀nà tí ó rọrùn tí ó sì wà ní ààbò.",
    primaryCta: "Ṣẹ̀dá ìwé ìlera rẹ",
    secondaryCta: "Ojú-ìwé olùtọ́jú",
    stat1Val: "< 3s",
    stat1Lbl: "Àyẹ̀wò pàjáwìrì",
    stat2Val: "2-Tier",
    stat2Lbl: "Ààbò PIN",
    stat3Val: "100%",
    stat3Lbl: "Ìwọ ló ni àṣẹ",
    tier1Btn: "Ìpele 1: Pàjáwìrì",
    tier2Btn: "Ìpele 2: Ìtàn Kíkún",
    passportLabel: "Ìwé Ìlera Oní-nọ́ńbà",
    sampleNote: "Àpẹẹrẹ · QR Ìlera",
    emergencyAlertTitle: "Ìkìlọ̀ Pàjáwìrì:",
    emergencyAlertBody:
      "Ara rẹ̀ kò gba Penicillin rárá. Olùbánisọ̀rọ̀ pàjáwìrì: +234 803 000 0000. Ìtàn kíkún wà ní títìpa àfi tí a bá tẹ PIN.",
    historyTitle: "Ìtàn Ìlera Tí A Fọwọ́ Sí",
    historyBadge: "PIN Ṣí",
    historyBody:
      "• Ìtọ́jú ibà (Oct 2026) — FUOYE Health Centre\n• BP tó kẹ́yìn: 118/76 mmHg · Kò sí oògùn míì lọ́wọ́",
    scanLogNote: "Ìgbàkígbà tí ilé-ìwòsàn tàbí ilé-oògùn bá ṣàyẹ̀wò rẹ̀, ìfitónilétí yóò dé ọ̀dọ̀ rẹ lẹ́sẹ̀kẹsẹ̀.",
    storyEyebrow: "Kí Ló Dá HealthPad SíLẹ̀",
    storyTitle: "Ìṣẹ̀lẹ̀ pàjáwìrì kò gbọ́dọ̀ jẹ́ àmójúkúrò.",
    storyP1:
      "Ọ̀pọ̀ ìdílé ló ti fara pa nígbà tí a gbé ẹni tí kò lè sọ̀rọ̀ lọ sí ilé-ìwòsàn tí a kò sì rí ìwé ìlera rẹ̀. Ní àwọn àkókò mìíràn, ènìyàn máa ń tún ìdánwò ṣe tàbí kí ó gbàgbé orúkọ oògùn.",
    storyP2:
      "HealthPad ń jẹ́ kí àlàyé pàtàkì wà ní àrọ́wọ́tó nígbà tí ìṣẹ́jú kọ̀ọ̀kan ṣe pàtàkì, nígbà tí ààbò rẹ̀ sì wà ní ipò gíga.",
    storyLink: "Ka ìtàn wa",
    storyCardNote: "Àyẹ̀wò QR kan ń fi àlàyé pàjáwìrì hàn láàárọ̀ ìṣẹ́jú àáyá mẹ́ta.",
    africaEyebrow: "Ìtọ́jú Tí Ó Ń Bẹ̀ Pẹ̀lú Rẹ",
    africaTitle: "Ìtàn ìlera rẹ kò gbọ́dọ̀ wà ní títìpa sínú àpótí ilé-ìwòsàn kan.",
    africaP1:
      "Bí o bá rìnrìn-àjò, ṣèbẹ̀wò sí ìdílé, tàbí lọ sí ilé-ìwòsàn míì, ìwé ìlera rẹ yẹ kí ó rọrùn láti lò.",
    africaP2:
      "HealthPad wà pẹ̀lú rẹ, àwọn oníṣègùn àti alágbàṣe oògùn sì lè lò ó lórí ẹ̀rọ ayélujára láìní ẹ̀rọ ńlá.",
    featuresEyebrow: "Ohun Tí HealthPad Lè Ṣe Fún Ọ",
    featuresTitle: "Àwọn irinṣẹ́ ìlera ojoojúmọ́ tí ó rọrùn láti yé.",
    featuresSubtitle:
      "Láti ṣàyẹ̀wò oògùn ní ilé-oògùn tàbí sọ bí ara ṣe rí kí o tó rí dókítà, gbogbo rẹ̀ wà ní èdè tí ó yé ni.",
    f1Title: "Sọ Bí Ara Rẹ Ṣe Rí Kí O Tó Wọlé",
    f1Desc:
      "Ṣàlàyé bí ara ṣe ń ṣe ọ́ ní èdè rọrùn kí dókítà tó bẹ̀rẹ̀ ìwádìí, kí ó lè rí àkójọ kíákíá.",
    f2Title: "Àyẹ̀wò Oògùn & Ara Kíkà",
    f2Desc:
      "Ya fòtò àpótí oògùn tàbí ìwé oògùn láti rí i bóyá ó lè fa ìṣòro pẹ̀lú ara rẹ tàbí oògùn míì.",
    f3Title: "Ìtumọ̀ Èsì Ìdánwò Ní Èdè Rọrùn",
    f3Desc:
      "Ya fòtò ìwé àbájáde ìdánwò tàbí ìwé àtijọ́ kí o rí ìtumọ̀ àwọn nọ́ńbà ní ọ̀nà tí ó yé ni.",
    f4Title: "Ìtọ́jú Ìdílé & Ìfitónilétí Lẹ́sẹ̀kẹsẹ̀",
    f4Desc:
      "Ṣàkóso ìlera àwọn òbí, ọmọ, tàbí ẹ̀gbọ́n/àbúrò lábẹ́ àkáǹtì kan pẹ̀lú ìfitónilétí nígbàkígbà.",
    checkerTitle: "Dán Àyẹ̀wò Ààbò Oògùn Wò",
    checkerSub: "Tẹ ọ̀kan lára àpẹẹrẹ wọ̀nyí láti rí bí HealthPad ṣe ń kìlọ̀ ní èdè rọrùn:",
    checkSafeLabel: "Paracetamol 500mg",
    checkRiskLabel: "Amoxicillin (Ẹgbẹ́ Penicillin)",
    checkResultSafe:
      "Ó bamu pẹ̀lú Adebayo (O+, AS) láìsí ìtakora lórí àkọsílẹ̀ rẹ̀. Tẹ̀lé ìwọ̀n oògùn tí a yà sọ́tọ̀.",
    checkResultRisk:
      "Kíyèsára! Adebayo ní àkọsílẹ̀ pé ara rẹ̀ kò gba Penicillin. Béèrè lọ́wọ́ dókítà tàbí onímọ̀ oògùn fún yíyàn tí ó dára.",
    sidesEyebrow: "Fún Ìdílé Àti Àwọn Olùtọ́jú Ìlera",
    sidesTitle: "Ó wúlò fún ìdílé nílé àti àwọn òṣìṣẹ́ ìlera.",
    patientTitle: "Fún Ìwọ Àti Ìdílé Rẹ",
    patientDesc:
      "Pa àlàyé pàjáwìrì mọ́, yí ìwé sí àkọsílẹ̀ orí ẹ̀rọ, dáàbò bo ìtàn rẹ pẹ̀lú PIN oní-nọ́ńbà mẹ́rin, kí o sì tọ́jú ìdílé.",
    patientCta: "Bẹ̀rẹ̀ ìwé ìlera rẹ",
    providerTitle: "Fún Ilé-Ìwòsàn, Ilé-Oògùn & Ẹgbẹ́ Ìtọ́jú",
    providerDesc:
      "Ṣí ojú-ìwé náà lórí ẹ̀rọ ayélujára, ṣàyẹ̀wò koodu QR fún àlàyé pàjáwìrì, rí ìkìlọ̀ oògùn, kí o sì fi àkọsílẹ̀ pamọ́.",
    providerCta: "Ṣí ojú-ìwé olùtọ́jú",
    privacyEyebrow: "Ààbò & Ìgbẹ̀kẹ̀lé Kọ́kọ́",
    privacyTitle: "Ìrànlọ́wọ́ kíákíá ní pàjáwìrì. Ààbò gíga fún ìtàn ìkọ̀kọ̀.",
    privacyDesc:
      "Ìtàn ìlera rẹ jẹ́ ohun ìkọ̀kọ̀ pàtàkì. Àwọn olùrànlọ́wọ́ pàjáwìrì ń rí ohun tí ó ń gba ẹ̀mí là nìkan títí a ó fi tẹ PIN rẹ.",
    t1Title: "Ìpele 1 — Àlàyé Pàjáwìrì",
    t1Desc: "Ẹ̀yà ẹ̀jẹ̀, genotype, oògùn tí kò dára fún ẹni, àti olùbánisọ̀rọ̀ pàjáwìrì wà ní àrọ́wọ́tó.",
    t2Title: "Ìpele 2 — Ìtàn Ìlera Kíkún (PIN Oní-nọ́ńbà 4)",
    t2Desc: "Ìtọ́jú àtijọ́, èsì ìdánwò, àti oògùn ń ṣí nígbà tí o bá fọwọ́ sí pẹ̀lú PIN rẹ.",
    privacyLink: "Wo bí a ṣe ń dáàbò bo àkọsílẹ̀ rẹ",
    ctaTitle: "Jẹ́ kí ìtàn ìlera rẹ wà ní ààbò àti ní àrọ́wọ́tó.",
    ctaSub: "Ìwé ìlera pàjáwìrì ọ̀fẹ́ fún ẹnìkọ̀ọ̀kan. Ìtọ́jú tí ó ṣe kedere nígbàkígbà.",
    ctaBtn: "Bẹ̀rẹ̀ lọ́fẹ̀ẹ́",
  },
  ig: {
    heroLine1: "Ahụ Ike Gị.",
    heroLine2: "N'otu Ebe.",
    heroBody:
      "Ị nwere ike izipu ego n'ime sekọnd ole na ole, ma n'oge ihe mberede ahụike, ndị dọkịta anaghị amakarị otu ọbara gị, genotype, ma ọ bụ ọgwụ nwere ike imerụ gị ahụ ngwa ngwa. HealthPad na-edobe akụkọ ahụike gị n'otu ebe dị mma nke ị na-achịkwa.",
    primaryCta: "Mepụta paspọtụ ahụike gị",
    secondaryCta: "Ọ́dụ̀ ndị ọrụ ahụike",
    stat1Val: "< 3s",
    stat1Lbl: "Nyocha ihe mberede",
    stat2Val: "2-Tier",
    stat2Lbl: "Nchebe PIN",
    stat3Val: "100%",
    stat3Lbl: "Ọ bụ nke gị",
    tier1Btn: "Ọkwa 1: Ihe Mberede",
    tier2Btn: "Ọkwa 2: Akụkọ Zuru Ezu",
    passportLabel: "Paspọtụ Ahụike",
    sampleNote: "Ọmụmaatụ · QR Dị Ndụ",
    emergencyAlertTitle: "Ịdọ Aka Ná Ntị Mberede:",
    emergencyAlertBody:
      "Ọgwụ Penicillin adịghị mma maka ya ma ọlị. Onye a ga-akpọ: +234 803 000 0000. Akụkọ zuru ezu ga-anọ na mkpọchi ruo mgbe etinyere PIN.",
    historyTitle: "Akụkọ Ahụike Ekwadoro",
    historyBadge: "PIN Meghere",
    historyBody:
      "• A gwọrọ ịba (Oct 2026) — FUOYE Health Centre\n• BP ikpeazụ: 118/76 mmHg · Enweghị ọgwụ ọzọ ugbu a",
    scanLogNote: "Mgbe ọ bụla ụlọ ọgwụ ma ọ bụ ụlọ ahịa ọgwụ nyochara ya, ị ga-ahụ ọkwa ozugbo.",
    storyEyebrow: "Ihe Mere E Ji Kee HealthPad",
    storyTitle: "Ihe mberede ekwesịghị ịghọ ịkọ nkọ.",
    storyP1:
      "Ọtụtụ ezinụlọ echewo nsogbu mgbe a kpọgara onye na-enweghị ike ikwu okwu n'ụlọ ọgwụ na-enweghị akwụkwọ ahụike ya. Mgbe ụfọdụ, ndị mmadụ na-emegharị ule ma ọ bụ chefuo aha ọgwụ.",
    storyP2:
      "HealthPad na-eme ka ozi dị mkpa dị njikere mgbe sekọnd ọ bụla dị oké ọnụ, ka akụkọ gị niile wee dị n'aka gị n'udo.",
    storyLink: "Gụọ akụkọ anyị",
    storyCardNote: "Otu nyocha QR na-egosi ozi mberede n'ihe na-erughị sekọnd atọ.",
    africaEyebrow: "Nlekọta Na-Eso Gị Aga",
    africaTitle: "Akụkọ ahụike gị ekwesịghị ịnọ na mkpọchi n'otu ụlọ ọgwụ.",
    africaP1:
      "Mgbe ị gara njem, leta ezinụlọ, ma ọ bụ gaa dọkịta ọzọ, akụkọ ahụike gị kwesịrị ịdị mfe iji.",
    africaP2:
      "HealthPad dị n'aka gị, ndị dọkịta na ndị na-ere ọgwụ nwekwara ike iji ya na braụza nkịtị na-achọghị nnukwu ngwaọrụ.",
    featuresEyebrow: "Ihe Niile HealthPad Nwere Ike Imeere Gị",
    featuresTitle: "Ngwa ahụike kwa ụbọchị dị mfe nghọta.",
    featuresSubtitle:
      "Site n'inyocha ọgwụ na ụlọ ahịa ọgwụ ruo n'ịkọwa ka ahụ dị gị tupu ị hụ dọkịta, ihe niile dị n'asụsụ doro anya.",
    f1Title: "Kwuo Ka Ahụ Dị Gị Tupu Ị Hụ Dọkịta",
    f1Desc:
      "Kọwaa ka ahụ dị gị n'okwu mfe tupu oge nleta gị ka dọkịta wee nweta nchịkọta doro anya n'oge.",
    f2Title: "Nyocha Ọgwụ & Ihe Na-adịghị Mma N'ahụ",
    f2Desc:
      "See foto akpa ọgwụ ma ọ bụ akwụkwọ ndenye ọgwụ ka ị chọpụta ma ọ nwere ike imekọrịta ọjọọ tupu ịṅụ ya.",
    f3Title: "Nkọwa Nsonaazụ Ule N'okwu Mfe",
    f3Desc:
      "See foto nsonaazụ ule ụlọ nyocha ma ọ bụ akwụkwọ ochie ka ị ghọta ihe ọnụọgụ pụtara n'ụzọ doro anya.",
    f4Title: "Nlekọta Ezinụlọ & Ọkwa Ozuzo",
    f4Desc:
      "Lelee ahụike nne na nna, ụmụaka, ma ọ bụ ụmụnne n'otu akaụntụ, jikwaa ọkwa mgbe onye ọ bụla nyochara kaadị gị.",
    checkerTitle: "Nwalee Nyocha Nchebe Ọgwụ Ngwa Ngwa",
    checkerSub: "Pịa otu ọmụmaatụ dị n'okpuru ka ị hụ ka HealthPad si adọ aka ná ntị n'okwu mfe:",
    checkSafeLabel: "Paracetamol 500mg",
    checkRiskLabel: "Amoxicillin (Otu Penicillin)",
    checkResultSafe:
      "Ọ dabara nke ọma maka Adebayo (O+, AS) na-enweghị nsogbu na ndetu dị ugbu a. Soro usoro ọgwụ kwesịrị ekwesị.",
    checkResultRisk:
      "Kpachara anya! Adebayo nwere ndekọ na ọgwụ Penicillin adịghị mma n'ahụ ya. Jụọ dọkịta ma ọ bụ onye na-ahụ maka ọgwụ maka nhọrọ dị mma.",
    sidesEyebrow: "Maka Ezinụlọ Na Ndị Nlekọta Ahụike",
    sidesTitle: "Na-enyere ezinụlọ n'ụlọ na ndị ọrụ ahụike aka.",
    patientTitle: "Maka Gị Na Ezinụlọ Gị",
    patientDesc:
      "Debe ozi mberede njikere, gbanwee akwụkwọ ka ọ bụrụ ndekọ dijitalụ, kpọchie akụkọ nzuzo site na PIN ọnụọgụ anọ, lekọtakwa ezinụlọ.",
    patientCta: "Malite paspọtụ ahụike gị",
    providerTitle: "Maka Ụlọ Ọgwụ, Ndị Chemist & Ndị Nlekọta",
    providerDesc:
      "Meghee ọ́dụ̀ na braụza ọ bụla, nyochaa koodu QR maka ozi mberede ngwa ngwa, hụ ịdọ aka ná ntị ọgwụ, ma chekwaa mmelite ozugbo.",
    providerCta: "Meghee ọ́dụ̀ ndị ọrụ ahụike",
    privacyEyebrow: "Nzuzo & Ntụkwasị Obi Mbụ",
    privacyTitle: "Enyemaka ngwa ngwa na mberede. Nchebe siri ike maka akụkọ nzuzo.",
    privacyDesc:
      "Ozi ahụike gị bụ nke gị. Ndị enyemaka mberede na-ahụ naanị ihe na-azọpụta ndụ ngwa ngwa ruo mgbe etinyere PIN gị.",
    t1Title: "Ọkwa 1 — Ozi Ihe Mberede",
    t1Desc: "Otu ọbara, genotype, ihe na-adịghị mma n'ahụ, na onye mberede dị njikere ngwa ngwa.",
    t2Title: "Ọkwa 2 — Akụkọ Ahụike Zuru Ezu (PIN 4-Digit)",
    t2Desc: "Ọgwụgwọ gara aga, nsonaazụ ule, na ndenye ọgwụ na-emeghe naanị site na PIN gị.",
    privacyLink: "Lee ka anyị si echebe ndekọ gị",
    ctaTitle: "Debe akụkọ ahụike gị n'udo na njikere.",
    ctaSub: "Paspọtụ mberede n'efu maka ndị mmadụ. Nlekọta doro anya mgbe ọ bụla ị chọrọ ya.",
    ctaBtn: "Malite n'efu",
  },
  ha: {
    heroLine1: "Lafiyarka.",
    heroLine2: "A Wuri Ɗaya.",
    heroBody:
      "Kuna iya tura kuɗi cikin daƙiƙa kaɗan, amma a lokacin gaggawa ta rashin lafiya, likitoci kan rasa sanin rukunin jini, genotype, ko magungunan da ke cutar da mutum da sauri. HealthPad na tattara bayanan lafiyarka a wuri ɗaya amintacce da kake da iko a kai.",
    primaryCta: "Yi katin lafiyarka",
    secondaryCta: "Shafin ma'aikatan lafiya",
    stat1Val: "< 3s",
    stat1Lbl: "Duba gaggawa",
    stat2Val: "2-Tier",
    stat2Lbl: "Kariyar PIN",
    stat3Val: "100%",
    stat3Lbl: "Naka ne kai kaɗai",
    tier1Btn: "Mataki 1: Gaggawa",
    tier2Btn: "Mataki 2: Cikakken Tarihin Lafiya",
    passportLabel: "Katin Lafiya na Zamani",
    sampleNote: "Misali · QR Mai Aiki",
    emergencyAlertTitle: "Gargaɗin Gaggawa:",
    emergencyAlertBody:
      "Maganin Penicillin ba ya yi masa daɗi kwata-kwata. Wanda za a kira: +234 803 000 0000. Cikakken bayani a rufe yake sai an sa PIN.",
    historyTitle: "Tarihin Lafiya da Aka Tabbatar",
    historyBadge: "An Buɗe PIN",
    historyBody:
      "• An yi maganin zazzabin cizon sauro (Oct 2026) — FUOYE Health Centre\n• BP na ƙarshe: 118/76 mmHg · Babu wani magani a yanzu",
    scanLogNote: "A duk lokacin da asibiti ko shagon magani ya duba katinka, za ka sami sanarwa nan take.",
    storyEyebrow: "Dalilin Da Ya Sa Muka Gina HealthPad",
    storyTitle: "Gaggawa bai kamata ta zama kintace ba.",
    storyP1:
      "Iyalai da dama na shiga damuwa idan an kawo mara lafiya asibiti ba tare da takardun lafiyarsa ba. A wasu lokutan kuma mutane na maimaita gwaji ko mantawa da sunan magani.",
    storyP2:
      "HealthPad na sa muhimman bayanai su kasance a shirye sa'ad da kowane daƙiƙa ke da daraja, yayin da cikakken bayanin lafiyarka ke cikin aminci.",
    storyLink: "Karanta labarinmu",
    storyCardNote: "Duba QR ɗaya na nuna bayanan gaggawa cikin ƙasa da daƙiƙa 3.",
    africaEyebrow: "Kulawa Mai Tafiya Tare Da Kai",
    africaTitle: "Tarihin lafiyarka bai kamata ya makale a ɗakin ajiye takardu ɗaya ba.",
    africaP1:
      "Idan ka yi tafiya, ka ziyarci dangi, ko ka je wani asibiti, ya kamata bayanan lafiyarka su kasance cikin sauƙi.",
    africaP2:
      "HealthPad na hannunka, kuma likitoci ko masu sayar da magani na iya buɗe shi a burauza na yau da kullum ba tare da tsadar kayan aiki ba.",
    featuresEyebrow: "Abin Da HealthPad Zai Iya Yi Maka",
    featuresTitle: "Kayan aikin lafiya na yau da kullum cikin sauƙi da fahimta.",
    featuresSubtitle:
      "Daga duba magani a shagon chemist zuwa bayyana yadda jikinka yake kafin ganawa da likita, komai a bayyane yake.",
    f1Title: "Yi Bayani Kafin Ganawa Da Likita",
    f1Desc:
      "Faɗi yadda jikinka yake cikin kalmomi masu sauƙi kafin zuwanka domin likita ya sami taƙaitaccen bayani da wuri.",
    f2Title: "Duba Magani & Rashin Jituwar Jiki",
    f2Desc:
      "Ɗauki hoton kwalin magani ko takardar rubutun likita don ganin ko akwai haɗari tare da sauran magunguna ko jikinka.",
    f3Title: "Fassarar Sakamakon Gwaji Cikin Sauƙi",
    f3Desc:
      "Ɗauki hoton takardar gwaji ko tsoffin bayanan asibiti don gane ma'anar lambobin cikin harshe mai sauƙi.",
    f4Title: "Kula Da Iyali & Sanarwa Nan Take",
    f4Desc:
      "Kula da lafiyar iyaye, yara, ko 'yan'uwa a ƙarƙashin asusu ɗaya tare da sanarwa idan an duba katinka.",
    checkerTitle: "Gwada Duba Lafiyar Magani Cikin Sauri",
    checkerSub: "Danna ɗaya daga cikin misalan nan don ganin yadda HealthPad ke gargaɗi cikin sauƙi:",
    checkSafeLabel: "Paracetamol 500mg",
    checkRiskLabel: "Amoxicillin (Rukunin Penicillin)",
    checkResultSafe:
      "Ya dace da Adebayo (O+, AS) ba tare da matsala da bayanan yanzu ba. A bi ƙa'idar shan magani daidai.",
    checkResultRisk:
      "A yi hattara! Adebayo na da bayanin rashin jituwar jiki da Penicillin. A tambayi likita ko mai magani don zaɓi mai aminci.",
    sidesEyebrow: "Don Iyalai Da Ƙungiyoyin Kulawa",
    sidesTitle: "Yana taimaka wa iyalai a gida da ma'aikatan lafiya.",
    patientTitle: "Don Kai Da Iyalinka",
    patientDesc:
      "Ajiye bayanan gaggawa a shirye, maida takarda zuwa bayanan zamani, rufe bayanan sirri da PIN mai lamba huɗu, tare da kula da iyali.",
    patientCta: "Fara katin lafiyarka",
    providerTitle: "Don Asibitoci, Chemist & Masu Kulawa",
    providerDesc:
      "Buɗe shafin a kowace burauza, duba lambar QR don gaggawa cikin sauri, ga gargaɗin magani, kuma adana bayani nan take.",
    providerCta: "Buɗe shafin ma'aikatan lafiya",
    privacyEyebrow: "Sirri & Aminci Da Farko",
    privacyTitle: "Taimako da sauri a gaggawa. Tsaro mai ƙarfi ga bayanan sirri.",
    privacyDesc:
      "Bayanan lafiyarka abin sirri ne. Masu taimakon gaggawa na ganin abin da zai ceci rai da sauri sai an shigar da PIN ɗinka.",
    t1Title: "Mataki 1 — Bayanan Gaggawa",
    t1Desc: "Rukunin jini, genotype, abin da jiki ba ya so, da lambobin gaggawa na nan a shirye.",
    t2Title: "Mataki 2 — Cikakken Tarihin Lafiya (PIN Mai Lamba 4)",
    t2Desc: "Magungunan da aka yi a baya, sakamakon gwaji, da rubutun likita na buɗewa ne kawai da PIN ɗinka.",
    privacyLink: "Ga yadda muke kare bayananka",
    ctaTitle: "Kiyaye tarihin lafiyarka cikin aminci da shiri.",
    ctaSub: "Katin gaggawa kyauta ga daidaikun mutane. Kulawa a bayyane a duk lokacin da kake buƙata.",
    ctaBtn: "Fara kyauta",
  },
};

export default function LandingPage() {
  const { language } = useLanguage();
  const t = COPY[language];

  const [previewMode, setPreviewMode] = useState<"emergency" | "full">("emergency");
  const [selectedDrug, setSelectedDrug] = useState<"safe" | "risk">("safe");

  const featureCards = [
    {
      title: t.f1Title,
      desc: t.f1Desc,
      image: "/images/doctor-consultation.jpg",
      icon: <Stethoscope weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "animate-pulse",
    },
    {
      title: t.f2Title,
      desc: t.f2Desc,
      image: "/images/pharmacy-check.jpg",
      icon: <Pill weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "animate-bounce",
    },
    {
      title: t.f3Title,
      desc: t.f3Desc,
      image: "/images/lab-test.jpg",
      icon: <FileText weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "animate-pulse",
    },
    {
      title: t.f4Title,
      desc: t.f4Desc,
      image: "/images/family-care.jpg",
      icon: <UsersThree weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
      iconAnim: "animate-bounce",
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <style jsx global>{`
        @keyframes hpFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-6px);
          }
        }
        .hp-svg-float {
          animation: hpFloat 3.6s ease-in-out infinite;
        }
      `}</style>

      <Navbar />

      {/* HERO SECTION */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 pt-8 pb-14 sm:pt-14 sm:pb-24">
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
                <QrCode weight="duotone" className="w-5 h-5 text-[#006EFF] animate-pulse" />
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

          {/* Right Interactive Passport Card */}
          <div className="lg:col-span-6">
            <div className="rounded-[28px] bg-[#061124] p-5 sm:p-7 shadow-2xl border border-white/10">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="inline-flex rounded-full bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("emergency")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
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
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      previewMode === "full"
                        ? "bg-[#006EFF] text-white"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    {t.tier2Btn}
                  </button>
                </div>
                <span className="text-[11px] text-white/60 hidden sm:inline">{t.sampleNote}</span>
              </div>

              <div className="rounded-2xl bg-white text-[#0A1628] p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-[#006EFF]">Health Pad</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        {t.passportLabel}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold mt-1">Adebayo Ogunleye</h2>
                    <p className="text-xs text-[#006EFF] font-semibold">HP · 8492 2026</p>
                    <p className="text-[11px] text-[#64748B]">DOB: 14 Aug 2001 · Lagos, NG</p>
                  </div>
                  <div className="p-2 rounded-xl border border-[#E2E8F0] bg-white shrink-0">
                    <QRCodeSVG
                      value="https://healthpad-omega.vercel.app/p/HP-8492-2026"
                      size={72}
                      level="M"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-left">
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <p className="text-[10px] text-[#64748B]">Blood / Geno</p>
                    <p className="text-sm font-bold text-[#0A1628] mt-0.5">O+ · AS</p>
                  </div>
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3">
                    <p className="text-[10px] text-[#DC2626]">Allergy</p>
                    <p className="text-sm font-bold text-[#DC2626] mt-0.5">Penicillin</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                    <p className="text-[10px] text-[#64748B]">Records</p>
                    <p className="text-sm font-bold text-[#0A1628] mt-0.5">12 verified</p>
                  </div>
                </div>

                {previewMode === "emergency" ? (
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-start gap-2.5">
                    <WarningOctagon
                      weight="fill"
                      className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5 animate-pulse"
                    />
                    <p className="text-xs text-[#7F1D1D] leading-relaxed">
                      <strong className="font-bold">{t.emergencyAlertTitle}</strong>{" "}
                      {t.emergencyAlertBody}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0A1628]">{t.historyTitle}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#006EFF] text-white">
                        {t.historyBadge}
                      </span>
                    </div>
                    <p className="text-xs text-[#334155] whitespace-pre-line leading-relaxed">
                      {t.historyBody}
                    </p>
                  </div>
                )}

                <div className="pt-1 flex items-center gap-2 text-xs text-[#475569]">
                  <ShieldCheck weight="fill" className="w-4 h-4 text-[#006EFF] shrink-0" />
                  <span>{t.scanLogNote}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STORY SECTION — Full-scale image with text cleanly beneath */}
      <section className="w-full bg-[#061124] text-white py-16 sm:py-24">
        <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#60A5FA]">
              {t.storyEyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              {t.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">{t.storyP1}</p>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">{t.storyP2}</p>
            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#60A5FA] hover:text-white transition-colors"
              >
                {t.storyLink}
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-white/5 border border-white/10 overflow-hidden flex flex-col">
              <img
                src="/images/emergency-room.jpg"
                alt="Emergency care team responding quickly"
                className="w-full h-auto object-contain block"
              />
              <div className="p-5 flex items-center gap-3 text-xs sm:text-sm text-white/90 border-t border-white/10">
                <FirstAidKit
                  weight="duotone"
                  className="w-6 h-6 text-[#60A5FA] shrink-0 animate-pulse"
                />
                <span>{t.storyCardNote}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MOBILITY / BEYOND ONE CLINIC SECTION — Full-scale image + animated SVG card */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 py-16 sm:py-24">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 space-y-6">
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden flex flex-col">
              <img
                src="/images/paper-folders.jpg"
                alt="Moving from scattered paper folders to connected care"
                className="w-full h-auto object-contain block"
              />
              <div className="p-5 flex items-center gap-3 text-xs sm:text-sm text-[#334155] border-t border-[#E2E8F0]">
                <GlobeHemisphereWest
                  weight="duotone"
                  className="w-6 h-6 text-[#006EFF] shrink-0"
                />
                <span>{t.africaP2}</span>
              </div>
            </div>

            {/* Animated SVG Illustration Block */}
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#EFF6FF]/60 p-5 flex flex-col sm:flex-row items-center gap-5">
              <div className="w-full sm:w-44 h-36 shrink-0 flex items-center justify-center rounded-2xl bg-white p-3 border border-[#DBEAFE] hp-svg-float">
                <object
                  type="image/svg+xml"
                  data="/images/offline-card.svg"
                  className="w-full h-full pointer-events-none"
                  aria-label="Offline and connected passport illustration"
                />
              </div>
              <div className="space-y-1 text-center sm:text-left">
                <p className="text-xs font-bold uppercase tracking-wider text-[#006EFF]">
                  {t.passportLabel}
                </p>
                <p className="text-sm font-bold text-[#0A1628]">{t.sampleNote}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{t.scanLogNote}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#006EFF]">
              {t.africaEyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#0A1628]">
              {t.africaTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">{t.africaP1}</p>
          </div>
        </div>
      </section>

      {/* 4 FEATURE CARDS SECTION — Full uncropped images above text */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-20 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#006EFF]">
            {t.featuresEyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            {t.featuresTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {t.featuresSubtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
          {featureCards.map((card) => (
            <div
              key={card.title}
              className="group rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden flex flex-col shadow-sm hover:border-[#006EFF]/50 transition-colors"
            >
              <div className="w-full bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-auto object-contain block transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="p-5 flex flex-col gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl bg-[#EFF6FF] flex items-center justify-center ${card.iconAnim}`}
                >
                  {card.icon}
                </div>
                <h3 className="text-base font-bold text-[#0A1628]">{card.title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Medicine Safety Check */}
        <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0A1628]">{t.checkerTitle}</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-1">{t.checkerSub}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedDrug("safe")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  selectedDrug === "safe"
                    ? "bg-[#006EFF] text-white"
                    : "bg-white text-[#0A1628] border border-[#CBD5E1] hover:border-[#006EFF]"
                }`}
              >
                {t.checkSafeLabel}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDrug("risk")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  selectedDrug === "risk"
                    ? "bg-[#DC2626] text-white"
                    : "bg-white text-[#0A1628] border border-[#CBD5E1] hover:border-[#DC2626]"
                }`}
              >
                {t.checkRiskLabel}
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl p-4 text-xs sm:text-sm flex items-start gap-3 ${
              selectedDrug === "safe"
                ? "bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46]"
                : "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
            }`}
          >
            {selectedDrug === "safe" ? (
              <CheckCircle weight="fill" className="w-5 h-5 shrink-0 mt-0.5 text-[#059669]" />
            ) : (
              <WarningOctagon
                weight="fill"
                className="w-5 h-5 shrink-0 mt-0.5 text-[#DC2626] animate-bounce"
              />
            )}
            <p className="leading-relaxed">
              {selectedDrug === "safe" ? t.checkResultSafe : t.checkResultRisk}
            </p>
          </div>
        </div>
      </section>

      {/* TWO SIDES SECTION */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-20 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#006EFF]">
            {t.sidesEyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            {t.sidesTitle}
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
                <UserCircle weight="duotone" className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#0A1628]">{t.patientTitle}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.patientDesc}</p>
            </div>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline"
            >
              {t.patientCta}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>

          <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#006EFF]">
                <Hospital weight="duotone" className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#0A1628]">{t.providerTitle}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.providerDesc}</p>
            </div>
            <Link
              href="/provider/scan"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline"
            >
              {t.providerCta}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PRIVACY / 2-TIER SECTION */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-20">
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#006EFF]">
              {t.privacyEyebrow}
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
              {t.privacyTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">{t.privacyDesc}</p>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline pt-1"
            >
              {t.privacyLink}
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex items-start gap-3.5">
              <ClockCountdown weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0A1628]">{t.t1Title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">{t.t1Desc}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex items-start gap-3.5">
              <LockKey weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0A1628]">{t.t2Title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-1">{t.t2Desc}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 pb-16 sm:pb-24">
        <div className="rounded-3xl bg-[#006EFF] text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">{t.ctaTitle}</h2>
            <p className="text-sm sm:text-base text-white/90">{t.ctaSub}</p>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-white text-[#006EFF] text-sm font-bold hover:bg-[#EFF6FF] transition-colors shrink-0"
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
