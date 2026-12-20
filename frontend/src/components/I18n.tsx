"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGE_COOKIE, LOCALE, Language, MESSAGES, Messages } from "@/lib/i18n";

interface I18n {
  language: Language;
  t: Messages;
  setLanguage: (l: Language) => void;
}

const I18nContext = createContext<I18n>({ language: "sr", t: MESSAGES.sr, setLanguage: () => {} });

export const useI18n = () => useContext(I18nContext);

const ONE_YEAR = 60 * 60 * 24 * 365;

/** initial: the language the server read from the cookie. */
export function I18nProvider({ initial, children }: { initial: Language; children: React.ReactNode }) {
  const router = useRouter();
  const [language, setState] = useState(initial);
  const setLanguage = useCallback((l: Language) => {
    document.cookie = `${LANGUAGE_COOKIE}=${l}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    document.documentElement.lang = LOCALE[l]; // api.ts sends this to the server, so set it before anything reloads
    setState(l);
    router.refresh(); // the page title comes from the server
  }, [router]);
  const value = useMemo(() => ({ language, t: MESSAGES[language], setLanguage }), [language, setLanguage]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
