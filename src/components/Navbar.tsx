"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Globe } from "lucide-react";
import { useLanguage, LANGUAGE_OPTIONS, AppLanguage } from "@/context/LanguageContext";

const NAV_TEXT: Record<
  AppLanguage,
  {
    about: string;
    howItWorks: string;
    privacy: string;
    login: string;
    getStarted: string;
    languageLabel: string;
  }
> = {
  en: {
    about: "Why HealthPad",
    howItWorks: "How it works",
    privacy: "Privacy",
    login: "Log in",
    getStarted: "Get started",
    languageLabel: "Language",
  },
  pcm: {
    about: "Why HealthPad Dey",
    howItWorks: "How E Dey Work",
    privacy: "Your Privacy",
    login: "Log in",
    getStarted: "Start now",
    languageLabel: "Language",
  },
  yo: {
    about: "Ìtàn HealthPad",
    howItWorks: "Bí Ó Ṣe Ń Ṣiṣẹ́",
    privacy: "Ààbò Rẹ",
    login: "Wọlé",
    getStarted: "Bẹ̀rẹ̀",
    languageLabel: "Èdè",
  },
  ig: {
    about: "Maka HealthPad",
    howItWorks: "Otu O Si Arụ Ọrụ",
    privacy: "Nzuzo Gị",
    login: "Banye",
    getStarted: "Malite",
    languageLabel: "Asụsụ",
  },
  ha: {
    about: "Dalilin HealthPad",
    howItWorks: "Yadda Yake Aiki",
    privacy: "Sirrinka",
    login: "Shiga",
    getStarted: "Fara yanzu",
    languageLabel: "Harshe",
  },
};

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { language, setLanguage } = useLanguage();
  const labels = NAV_TEXT[language];

  const navLinks = [
    { href: "/about", label: labels.about },
    { href: "/how-it-works", label: labels.howItWorks },
    { href: "/privacy", label: labels.privacy },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E7E7E7]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 h-16 sm:h-20 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center shrink-0">
          <img
            src="/images/logo-blue.png"
            alt="HealthPad"
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname === link.href
                  ? "text-[#006EFF]"
                  : "text-[#101010] hover:text-[#006EFF]"
              }`}
            >
              {link.label}
            </Link>
          ))}

          {/* Language Selector in Navbar */}
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-semibold text-[#0A1628] cursor-pointer hover:border-[#006EFF] transition-colors">
            <Globe className="w-3.5 h-3.5 text-[#006EFF]" />
            <span className="sr-only">{labels.languageLabel}</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              aria-label={labels.languageLabel}
              className="bg-transparent text-xs font-semibold text-[#0A1628] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <Link
            href="/login"
            className="text-sm font-semibold text-[#101010] hover:text-[#006EFF] transition-colors whitespace-nowrap"
          >
            {labels.login}
          </Link>

          <Link
            href="/onboarding"
            className="px-5 py-2.5 rounded-full bg-[#006EFF] text-white text-sm font-semibold hover:bg-[#0058CC] transition-colors whitespace-nowrap"
          >
            {labels.getStarted}
          </Link>
        </nav>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-semibold text-[#0A1628]">
            <Globe className="w-3.5 h-3.5 text-[#006EFF]" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              aria-label={labels.languageLabel}
              className="bg-transparent text-xs font-semibold text-[#0A1628] focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="p-2 -mr-1 rounded-lg text-[#101010] hover:bg-[#EFF6FF] transition-colors"
            aria-label="Toggle navigation"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden bg-white border-b border-[#E7E7E7] px-5 pt-2 pb-6 space-y-4">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`text-base font-semibold py-2.5 ${
                  pathname === link.href ? "text-[#006EFF]" : "text-[#101010]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="text-base font-semibold py-2.5 text-[#101010]"
            >
              {labels.login}
            </Link>
          </div>
          <Link
            href="/onboarding"
            onClick={() => setOpen(false)}
            className="block w-full text-center px-6 py-3.5 rounded-full bg-[#006EFF] text-white text-sm font-semibold hover:bg-[#0058CC] transition-colors"
          >
            {labels.getStarted}
          </Link>
        </div>
      )}
    </header>
  );
}
