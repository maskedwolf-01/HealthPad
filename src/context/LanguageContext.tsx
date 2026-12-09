"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type AppLanguage = "en" | "pcm" | "yo" | "ig" | "ha";

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string; native: string }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "pcm", label: "Pidgin", native: "Naijá Pidgin" },
  { code: "yo", label: "Yorùbá", native: "Èdè Yorùbá" },
  { code: "ig", label: "Igbo", native: "Asụsụ Igbo" },
  { code: "ha", label: "Hausa", native: "Harshen Hausa" },
];

interface LanguageContextType {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("en");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("healthpad_lang") : null;
    if (saved && ["en", "pcm", "yo", "ig", "ha"].includes(saved)) {
      setLanguageState(saved as AppLanguage);
    }
  }, []);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("healthpad_lang", lang);
      document.documentElement.lang = lang;
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
