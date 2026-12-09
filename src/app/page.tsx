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
    mvpEyebrow: string;
    mvpTitle: string;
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
    safeLabel: string;
    riskLabel: string;
    safeMsg: string;
    riskMsg: string;
  }
> = {
  en: {
    heroLine1: "Your Health.",
    heroLine2: "Unified.",
    heroBody:
      "In Nigeria today, you can transfer money across banks in three seconds—yet if you're rushed into an emergency room after an accident, doctors have zero access to your blood group, genotype, or fatal drug allergies. HealthPad ends blind emergencies with one portable, QR-verified digital health passport.",
    primaryCta: "Create your passport",
    secondaryCta: "Provider terminal",
    stat1Val: "< 3s",
    stat1Lbl: "Emergency scan",
    stat2Val: "2-Tier",
    stat2Lbl: "PIN privacy",
    stat3Val: "100%",
    stat3Lbl: "Patient-owned",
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
    scanLogNote: "Every hospital scan is logged in real time.",
    mvpEyebrow: "New MVP Care Tools",
    mvpTitle: "Everyday clinical tools built into your passport.",
    f1Title: "Talk Before You Walk In",
    f1Desc:
      "Share how your body is feeling in plain words before your visit so the doctor gets a clear summary early.",
    f2Title: "Chemist & Allergy Check",
    f2Desc:
      "Check a medicine pack or prescription against recorded allergies and active notes before taking it.",
    f3Title: "Plain-Language Lab Notes",
    f3Desc:
      "Turn lab results and old paper notes into clear, easy-to-follow takeaways.",
    f4Title: "Family Care & Live Alerts",
    f4Desc:
      "Manage care for family members and get notified immediately whenever a provider scans your passport.",
    svg1Title: "Clear Care Guidance & Scan Alerts",
    svg1Desc:
      "Prepare symptom summaries early and receive instant alerts when providers scan your passport.",
    svg2Title: "Portable Passport & Coverage Ready",
    svg2Desc:
      "Keep blood group, genotype, allergies, and verified records accessible across clinics.",
    checkerTitle: "Quick Allergy & Drug Check",
    checkerSub:
      "Check sample medications against Adebayo's recorded Penicillin allergy:",
    safeLabel: "Paracetamol 500mg",
    riskLabel: "Amoxicillin (Penicillin)",
    safeMsg:
      "No recorded allergy clash for Adebayo (O+, AS). Always follow prescribed dosage.",
    riskMsg:
      "Allergy Alert: Adebayo has a recorded Penicillin allergy. Ask a doctor or pharmacist before taking.",
  },
  pcm: {
    heroLine1: "Your Health.",
    heroLine2: "One Place.",
    heroBody:
      "You fit send money across bank in three seconds, but if accident rush person go emergency room, doctor no dey always know blood group, genotype, or drug wey fit harm am. HealthPad put your health passport for one place wey you control.",
    primaryCta: "Make your health card",
    secondaryCta: "Clinic & chemist screen",
    stat1Val: "< 3s",
    stat1Lbl: "Quick scan",
    stat2Val: "2-Tier",
    stat2Lbl: "PIN lock",
    stat3Val: "100%",
    stat3Lbl: "Na you get am",
    tier1Btn: "Level 1: Emergency",
    tier2Btn: "Level 2: Full Gist",
    passportLabel: "Health Passport",
    sampleNote: "Sample person · Real QR",
    emergencyAlertTitle: "Emergency Warning:",
    emergencyAlertBody:
      "Penicillin no good for am at all. Person to call: +234 803 000 0000. Full record lock until PIN.",
    historyTitle: "Confirmed Health Gist",
    historyBadge: "PIN Open",
    historyBody:
      "• Treat malaria (Oct 2026) — FUOYE Health Centre\n• Last BP: 118/76 mmHg · No active drug now",
    scanLogNote: "Any time clinic or chemist scan am, alert go enter sharp-sharp.",
    mvpEyebrow: "New MVP Care Tools",
    mvpTitle: "Simple health tools inside your health passport.",
    f1Title: "Talk Before Doctor See You",
    f1Desc:
      "Yarn how your body dey before you enter consultation room so doctor go get clear summary ahead.",
    f2Title: "Chemist & Allergy Check",
    f2Desc:
      "Check medicine pack or prescription against recorded allergy before you swallow am.",
    f3Title: "Lab Result For Plain Words",
    f3Desc:
      "Turn lab result and old hospital note to clear gist wey easy to understand.",
    f4Title: "Family Care & Instant Alert",
    f4Desc:
      "Care for family members and get alert sharp-sharp any time provider scan your card.",
    svg1Title: "Clear Care Gist & Scan Alert",
    svg1Desc:
      "Ready your symptom gist ahead and see instant alert when clinic scan your passport.",
    svg2Title: "Passport & Coverage Ready Anywhere",
    svg2Desc:
      "Keep blood group, genotype, allergy, and verified record ready across clinics.",
    checkerTitle: "Quick Drug & Allergy Check",
    checkerSub:
      "Check sample drug against Adebayo Penicillin allergy wey dey record:",
    safeLabel: "Paracetamol 500mg",
    riskLabel: "Amoxicillin (Penicillin)",
    safeMsg:
      "No allergy clash for Adebayo (O+, AS). Follow correct dosage wey doctor or chemist give.",
    riskMsg:
      "Allergy Warning: Adebayo get Penicillin allergy for record. Ask doctor or pharmacist before you take am.",
  },
  yo: {
    heroLine1: "Ìlera Rẹ.",
    heroLine2: "Ní Ibì Kan.",
    heroBody:
      "O lè fi owó ránṣẹ́ láàárọ̀ ìṣẹ́jú díẹ̀, ṣùgbọ́n nígbà pàjáwìrì ìlera, àwọn dókítà kò sábà mọ ẹ̀yà ẹ̀jẹ̀, genotype, tàbí oògùn tí kò dára fún ẹni náà kíákíá. HealthPad ń kó ìwé ìlera rẹ jọ sí ibi kan tí ó wà ní ààbò.",
    primaryCta: "Ṣẹ̀dá ìwé ìlera rẹ",
    secondaryCta: "Ojú-ìwé olùtọ́jú",
    stat1Val: "< 3s",
    stat1Lbl: "Àyẹ̀wò kíákíá",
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
      "Ara rẹ̀ kò gba Penicillin rárá. Olùbánisọ̀rọ̀: +234 803 000 0000. Ìtàn kíkún wà lábẹ́ PIN.",
    historyTitle: "Ìtàn Ìlera Tí A Fọwọ́ Sí",
    historyBadge: "PIN Ṣí",
    historyBody:
      "• Ìtọ́jú ibà (Oct 2026) — FUOYE Health Centre\n• BP tó kẹ́yìn: 118/76 mmHg · Kò sí oògùn míì lọ́wọ́",
    scanLogNote: "Ìgbàkígbà tí a bá ṣàyẹ̀wò rẹ̀, ìfitónilétí yóò dé lẹ́sẹ̀kẹsẹ̀.",
    mvpEyebrow: "Àwọn Irinṣẹ́ Ìlera Tuntun",
    mvpTitle: "Àwọn irinṣẹ́ ìtọ́jú ojoojúmọ́ nínú ìwé ìlera rẹ.",
    f1Title: "Sọ Bí Ara Rẹ Ṣe Rí Kí O Tó Wọlé",
    f1Desc:
      "Ṣàlàyé bí ara ṣe ń ṣe ọ́ kí o tó rí dókítà kí ó lè rí àkójọ kíákíá.",
    f2Title: "Àyẹ̀wò Oògùn & Ara Kíkà",
    f2Desc:
      "Ṣàyẹ̀wò oògùn pẹ̀lú àkọsílẹ̀ ara kíkà kí o tó lò ó.",
    f3Title: "Ìtumọ̀ Èsì Ìdánwò Ní Èdè Rọrùn",
    f3Desc:
      "Yí èsì ìdánwò àti ìwé àtijọ́ sí àlàyé tí ó yé ni kedere.",
    f4Title: "Ìtọ́jú Ìdílé & Ìfitónilétí",
    f4Desc:
      "Tọ́jú ìdílé kí o sì gba ìfitónilétí lẹ́sẹ̀kẹsẹ̀ tí a bá ṣàyẹ̀wò káàdì rẹ.",
    svg1Title: "Àlàyé Ìtọ́jú & Ìfitónilétí",
    svg1Desc:
      "Pèsè àlàyé àìsàn ṣáájú kí o sì gba ìfitónilétí nígbà àyẹ̀wò.",
    svg2Title: "Ìwé Ìlera Tí Ó Múra Silẹ̀",
    svg2Desc:
      "Pa ẹ̀yà ẹ̀jẹ̀, genotype, ara kíkà, àti àkọsílẹ̀ mọ́ káàkiri ilé-ìwòsàn.",
    checkerTitle: "Àyẹ̀wò Ààbò Oògùn Kíákíá",
    checkerSub:
      "Ṣàyẹ̀wò oògùn pẹ̀lú àkọsílẹ̀ Penicillin ti Adebayo:",
    safeLabel: "Paracetamol 500mg",
    riskLabel: "Amoxicillin (Penicillin)",
    safeMsg:
      "Kò sí ìtakora ara kíkà fún Adebayo (O+, AS). Tẹ̀lé ìwọ̀n oògùn tí a yà sọ́tọ̀.",
    riskMsg:
      "Ìkìlọ̀ Ara Kíkà: Adebayo ní àkọsílẹ̀ Penicillin. Béèrè lọ́wọ́ dókítà tàbí onímọ̀ oògùn.",
  },
  ig: {
    heroLine1: "Ahụ Ike Gị.",
    heroLine2: "N'otu Ebe.",
    heroBody:
      "Ị nwere ike izipu ego n'ime sekọnd ole na ole, ma n'oge ihe mberede ahụike, ndị dọkịta anaghị amakarị otu ọbara gị, genotype, ma ọ bụ ọgwụ nwere ike imerụ gị ahụ ngwa ngwa. HealthPad na-edobe paspọtụ ahụike gị n'otu ebe dị mma.",
    primaryCta: "Mepụta paspọtụ ahụike gị",
    secondaryCta: "Ọ́dụ̀ ndị ọrụ ahụike",
    stat1Val: "< 3s",
    stat1Lbl: "Nyocha ngwa ngwa",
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
      "Ọgwụ Penicillin adịghị mma maka ya ma ọlị. Onye a ga-akpọ: +234 803 000 0000. Akụkọ zuru ezu nọ na PIN.",
    historyTitle: "Akụkọ Ahụike Ekwadoro",
    historyBadge: "PIN Meghere",
    historyBody:
      "• A gwọrọ ịba (Oct 2026) — FUOYE Health Centre\n• BP ikpeazụ: 118/76 mmHg · Enweghị ọgwụ ọzọ ugbu a",
    scanLogNote: "Mgbe ọ bụla a nyochara ya, ị ga-ahụ ọkwa ozugbo.",
    mvpEyebrow: "Ngwa Nlekọta MVP Ọhụrụ",
    mvpTitle: "Ngwa ahụike kwa ụbọchị n'ime paspọtụ gị.",
    f1Title: "Kwuo Ka Ahụ Dị Gị Tupu Ị Hụ Dọkịta",
    f1Desc:
      "Kọwaa ka ahụ dị gị n'okwu mfe tupu ị hụ dọkịta ka o nweta nchịkọta n'oge.",
    f2Title: "Nyocha Ọgwụ & Ihe Na-adịghị Mma",
    f2Desc:
      "Lelee ọgwụ megide ndekọ ihe na-adịghị mma n'ahụ tupu ịṅụ ya.",
    f3Title: "Nkọwa Nsonaazụ Ule N'okwu Mfe",
    f3Desc:
      "Gbanwee nsonaazụ ule na ndetu ochie ka ọ bụrụ nkọwa doro anya.",
    f4Title: "Nlekọta Ezinụlọ & Ọkwa Ozuzo",
    f4Desc:
      "Lekọta ezinụlọ ma nata ọkwa ozugbo mgbe a nyochara paspọtụ gị.",
    svg1Title: "Ntuziaka Nlekọta & Ọkwa Nyocha",
    svg1Desc:
      "Kwadebe nchịkọta mgbaàmà n'oge ma nata ọkwa mgbe a nyochara kaadị gị.",
    svg2Title: "Paspọtụ & Nchebe Dị Njikere",
    svg2Desc:
      "Debe otu ọbara, genotype, na ndekọ kwadoro n'ofe ụlọ ọgwụ.",
    checkerTitle: "Nyocha Nchebe Ọgwụ Ngwa Ngwa",
    checkerSub:
      "Lelee ọgwụ megide ndekọ Penicillin nke Adebayo:",
    safeLabel: "Paracetamol 500mg",
    riskLabel: "Amoxicillin (Penicillin)",
    safeMsg:
      "Enweghị nsogbu maka Adebayo (O+, AS). Soro usoro ọgwụ kwesịrị ekwesị.",
    riskMsg:
      "Ịdọ Aka Ná Ntị: Adebayo nwere ndekọ Penicillin. Jụọ dọkịta ma ọ bụ onye na-ere ọgwụ.",
  },
  ha: {
    heroLine1: "Lafiyarka.",
    heroLine2: "A Wuri Ɗaya.",
    heroBody:
      "Kuna iya tura kuɗi cikin daƙiƙa kaɗan, amma a lokacin gaggawa ta rashin lafiya, likitoci kan rasa sanin rukunin jini, genotype, ko magungunan da ke cutar da mutum da sauri. HealthPad na tattara katin lafiyarka a wuri ɗaya amintacce.",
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
      "Maganin Penicillin ba ya yi masa daɗi kwata-kwata. Wanda za a kira: +234 803 000 0000. Cikakken bayani a rufe yake sai da PIN.",
    historyTitle: "Tarihin Lafiya da Aka Tabbatar",
    historyBadge: "An Buɗe PIN",
    historyBody:
      "• An yi maganin zazzabin cizon sauro (Oct 2026) — FUOYE Health Centre\n• BP na ƙarshe: 118/76 mmHg · Babu wani magani a yanzu",
    scanLogNote: "A duk lokacin da aka duba katinka, za ka sami sanarwa nan take.",
    mvpEyebrow: "Sabbin Kayan Kulawa na MVP",
    mvpTitle: "Kayan lafiya na yau da kullum a cikin katin lafiyarka.",
    f1Title: "Yi Bayani Kafin Ganawa Da Likita",
    f1Desc:
      "Faɗi yadda jikinka yake a sauƙaƙe kafin zuwanka domin likita ya sami taƙaitaccen bayani da wuri.",
    f2Title: "Duba Magani & Rashin Jituwar Jiki",
    f2Desc:
      "Duba magani tare da bayanin rashin jituwar jiki kafin amfani da shi.",
    f3Title: "Fassarar Sakamakon Gwaji Cikin Sauƙi",
    f3Desc:
      "Maida sakamakon gwaji da tsoffin bayanai zuwa bayani mai sauƙi da fahimta.",
    f4Title: "Kula Da Iyali & Sanarwa Nan Take",
    f4Desc:
      "Kula da iyali tare da samun sanarwa nan take idan an duba katinka.",
    svg1Title: "Jagorar Kulawa & Sanarwar Duba",
    svg1Desc:
      "Shirya bayanin alamomi da wuri kuma karɓi sanarwa idan an duba katinka.",
    svg2Title: "Katin Lafiya & Kariya A Shirye",
    svg2Desc:
      "Ajiye rukunin jini, genotype, da ingantattun bayanai a ko'ina.",
    checkerTitle: "Gwada Duba Lafiyar Magani Cikin Sauri",
    checkerSub:
      "Duba misalan magunguna da bayanin Penicillin na Adebayo:",
    safeLabel: "Paracetamol 500mg",
    riskLabel: "Amoxicillin (Penicillin)",
    safeMsg:
      "Babu matsalar rashin jituwa ga Adebayo (O+, AS). A bi ƙa'idar shan magani daidai.",
    riskMsg:
      "Gargaɗin Rashin Jituwa: Adebayo na da bayanin Penicillin. A tambayi likita ko mai magani.",
  },
};

export default function LandingPage() {
  const { language } = useLanguage();
  const t = COPY[language];

  const [previewMode, setPreviewMode] = useState<"emergency" | "full">("emergency");
  const [selectedDrug, setSelectedDrug] = useState<"safe" | "risk">("safe");

  const mvpImageCards = [
    {
      title: t.f1Title,
      desc: t.f1Desc,
      image: "/images/doctor-consultation.jpg",
      icon: <Stethoscope weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
    },
    {
      title: t.f2Title,
      desc: t.f2Desc,
      image: "/images/pharmacy-check.jpg",
      icon: <Pill weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
    },
    {
      title: t.f3Title,
      desc: t.f3Desc,
      image: "/images/lab-test.jpg",
      icon: <FileText weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
    },
    {
      title: t.f4Title,
      desc: t.f4Desc,
      image: "/images/family-care.jpg",
      icon: <UsersThree weight="duotone" className="w-5 h-5 text-[#006EFF]" />,
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-[#0A1628]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-14 sm:pt-14 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <h1 className="text-[40px] sm:text-6xl lg:text-[66px] font-bold tracking-[-0.04em] leading-[1.05] text-[#0A1628]">
              {t.heroLine1}
              <span className="block text-[#006EFF]">{t.heroLine2}</span>
            </h1>

            <p className="text-[15px] sm:text-lg text-[#475569] leading-[1.65] max-w-xl">
              {t.heroBody}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                href="/onboarding"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors shadow-lg shadow-[#006EFF]/20"
              >
                {t.primaryCta}
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
              <Link
                href="/provider/scan"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-[#0A1628] text-sm font-bold hover:border-[#0A1628] transition-colors"
              >
                <QrCode weight="duotone" className="w-5 h-5 text-[#006EFF]" />
                {t.secondaryCta}
              </Link>
            </div>

            {/* Compact Trust Row */}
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

          {/* Right Interactive Passport — Strictly Bounded for Mobile */}
          <div className="lg:col-span-6 w-full max-w-[480px] mx-auto lg:max-w-none">
            <div className="bg-[#0A1628] rounded-[24px] sm:rounded-[32px] p-4 sm:p-7 flex flex-col items-center gap-4 shadow-2xl shadow-[#0A1628]/20">
              {/* Toggle */}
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

              {/* Passport Card */}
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

                {/* Identity + QR */}
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h2 className="text-lg sm:text-xl font-bold text-[#0A1628] truncate">
                      Adebayo Ogunleye
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-[#006EFF]">
                      HP · 8492 2026
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#475569] truncate">
                      DOB: 14 Aug 2001 · Lagos, NG
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-[#64748B]">
                      {t.sampleNote}
                    </p>
                  </div>

                  <div className="p-1.5 sm:p-2 bg-white rounded-xl border border-[#E2E8F0] shrink-0">
                    <QRCodeSVG
                      value="https://healthpad.app/provider/patient/HP-8492-2026"
                      size={72}
                      level="M"
                      fgColor="#0A1628"
                      bgColor="#FFFFFF"
                    />
                  </div>
                </div>

                {/* Vitals Strip */}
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
                      Records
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

      {/* NEW MVP FEATURES, 4 IMAGES & 2 NEW SVGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pb-16 sm:pb-24 space-y-12">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            {t.mvpEyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            {t.mvpTitle}
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {mvpImageCards.map((item) => (
            <div
              key={item.title}
              className="bg-[#F8FAFC] rounded-[22px] p-5 border border-[#E2E8F0] flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-white border border-[#E2E8F0]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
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

        {/* 2 New SVGs */}
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0] flex flex-col justify-between gap-4">
            <div className="h-56 w-full rounded-[16px] bg-white border border-[#E2E8F0] p-4 flex items-center justify-center overflow-hidden">
              <object
                type="image/svg+xml"
                data="/images/multilingual-chat_2.svg"
                aria-label={t.svg1Title}
                className="h-full w-auto max-w-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0A1628]">{t.svg1Title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.svg1Desc}</p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0] flex flex-col justify-between gap-4">
            <div className="h-56 w-full rounded-[16px] bg-white border border-[#E2E8F0] p-4 flex items-center justify-center overflow-hidden">
              <object
                type="image/svg+xml"
                data="/images/offline-card_2.svg"
                aria-label={t.svg2Title}
                className="h-full w-auto max-w-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0A1628]">{t.svg2Title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{t.svg2Desc}</p>
            </div>
          </div>
        </div>

        {/* Quick Allergy Safety Check */}
        <div className="bg-[#F8FAFC] rounded-[22px] p-6 border border-[#E2E8F0]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0A1628]">{t.checkerTitle}</h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">{t.checkerSub}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedDrug("safe")}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  selectedDrug === "safe"
                    ? "bg-[#006EFF] text-white border-[#006EFF]"
                    : "bg-white text-[#0A1628] border-[#CBD5E1]"
                }`}
              >
                {t.safeLabel}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDrug("risk")}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  selectedDrug === "risk"
                    ? "bg-red-600 text-white border-red-600"
                    : "bg-white text-[#0A1628] border-[#CBD5E1]"
                }`}
              >
                {t.riskLabel}
              </button>
            </div>
          </div>

          <div
            className={`mt-4 rounded-xl p-3.5 text-xs sm:text-sm font-medium ${
              selectedDrug === "safe"
                ? "bg-emerald-50 text-emerald-950 border border-emerald-200"
                : "bg-red-50 text-red-950 border border-red-200"
            }`}
          >
            {selectedDrug === "safe" ? t.safeMsg : t.riskMsg}
          </div>
        </div>
      </section>

      {/* THE REALITY SECTION */}
      <section className="bg-[#0A1628] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 space-y-16 sm:space-y-24">
          {/* Block 1: Emergency Room (Landscape Image) */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#6EADFF]">
                The Cost of Fragmented Records
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
                A car accident shouldn&apos;t turn into a guessing game.
              </h2>
              <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed">
                Think about how many lives are lost every year in Nigeria simply
                because an unconscious patient is brought into an emergency ward
                and no one knows their blood group, genotype, chronic
                conditions, or fatal drug allergies.
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                While doctors wait for family members to arrive or run emergency
                blood work from scratch, the golden hour slips away. Your
                medical history shouldn&apos;t be locked inside a paper folder at
                a clinic three states away.
              </p>
              <div className="pt-1">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#6EADFF] hover:text-white transition-colors"
                >
                  Read the full HealthPad story
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 aspect-[16/10] bg-slate-900">
                <img
                  src="/images/emergency-room.jpg"
                  alt="Emergency medical care"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628]/85 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 flex items-center gap-3 bg-[#0A1628]/90 backdrop-blur-md border border-white/15 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                  <ClockCountdown weight="duotone" className="w-6 h-6 sm:w-7 sm:h-7 text-[#6EADFF] shrink-0" />
                  <p className="text-[11px] sm:text-sm text-slate-200 font-medium leading-snug">
                    One QR scan gives emergency responders life-saving vitals in
                    under 3 seconds.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Block 2: Paper Folders vs Unified Standard */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 w-full max-w-xl mx-auto lg:max-w-none">
              <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden border border-white/10 aspect-[4/3] bg-slate-900">
                <img
                  src="/images/paper-folders.jpg"
                  alt="Stacked paper medical folders"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 sm:space-y-5">
              <div className="flex items-center gap-2 text-[#6EADFF]">
                <GlobeHemisphereWest weight="duotone" className="w-5 h-5" />
                <span className="text-xs font-bold tracking-[0.14em] uppercase">
                  Closing Africa&apos;s Infrastructure Gap
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15]">
                Unified health records are standard in the US &amp; UK. Africa
                deserves the same.
              </h2>
              <p className="text-[15px] sm:text-base text-slate-300 leading-relaxed">
                In developed healthcare systems, unified electronic health
                records follow every citizen from primary care to specialist
                hospitals. Across Africa, records are still siloed in physical
                cabinets—forcing patients to pay repeatedly for the same lab
                tests and recite prescriptions from memory.
              </p>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                HealthPad flips the model: instead of waiting decades for every
                hospital to buy expensive legacy software, we put the unified
                record in the patient&apos;s hand—and give clinics a zero-setup
                browser terminal to read and update it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BUILT FOR BOTH SIDES OF CARE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="max-w-2xl space-y-2.5 mb-10">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
            Built Around Real Care
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628]">
            One ecosystem for patients, hospitals, and pharmacies.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#006EFF] flex items-center justify-center text-white">
                <UserCircle weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                For Patients
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Carry your verified medical timeline everywhere. Digitize old
                paper prescriptions with a quick photo, control who sees your
                history with a 4-digit PIN, and get notified the second a
                facility scans your passport.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#006EFF] text-white text-sm font-bold hover:bg-[#0058CC] transition-colors"
            >
              Continue as a patient
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-[#F8FAFC] rounded-[22px] p-6 sm:p-8 border border-[#E2E8F0] flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0A1628] flex items-center justify-center text-white">
                <Hospital weight="duotone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0A1628]">
                For Hospitals, Pharmacies &amp; Insurers
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                No hardware installation required. Open the HealthPad terminal
                in any browser, scan a patient&apos;s QR code for instant
                emergency triage, and log verified diagnoses or prescriptions
                that sync live.
              </p>
            </div>
            <Link
              href="/provider/scan"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-white border-2 border-[#0A1628] text-[#0A1628] text-sm font-bold hover:bg-[#0A1628] hover:text-white transition-colors"
            >
              Open provider terminal
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PRIVACY & CONSENT ARCHITECTURE (Portrait Doctor Photo Framed Cleanly) */}
      <section className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#006EFF]">
                Privacy By Design
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1628] leading-tight">
                Emergency access when seconds count. Strict consent for
                everything else.
              </h2>
              <p className="text-[15px] sm:text-base text-[#475569] leading-relaxed">
                Medical data is deeply personal. HealthPad separates
                life-saving emergency vitals from your private clinical history
                so you never have to trade privacy for safety.
              </p>

              <div className="space-y-3.5 pt-1">
                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <FirstAidKit weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      Tier 1 — Emergency Vitals (Zero Friction)
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Blood group, genotype, severe allergies, and emergency contact.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 bg-white p-4 rounded-2xl border border-[#E2E8F0]">
                  <LockKey weight="duotone" className="w-6 h-6 text-[#006EFF] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0A1628]">
                      Tier 2 — Full Medical Timeline (4-Digit PIN)
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Past diagnoses, lab results, and prescriptions require explicit patient approval.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#006EFF] hover:underline"
                >
                  Explore our security &amp; audit log model
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 w-full max-w-[400px] mx-auto">
              <div className="rounded-[24px] overflow-hidden border border-[#E2E8F0] shadow-xl aspect-[4/5] bg-white">
                <img
                  src="/images/doctor-tablet.jpg"
                  alt="Healthcare provider with digital medical tablet"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="bg-[#006EFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-14 sm:py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <img
              src="/images/logo-white.png"
              alt="HealthPad"
              className="h-6 w-auto object-contain mb-2"
            />
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Take your health story with you.
            </h2>
            <p className="text-sm sm:text-base text-white/90">
              One secure passport. Verified care across every hospital and
              pharmacy.
            </p>
          </div>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#0A1628] text-sm font-bold hover:bg-[#EFF6FF] transition-colors shrink-0 shadow-lg"
          >
            Get started
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
