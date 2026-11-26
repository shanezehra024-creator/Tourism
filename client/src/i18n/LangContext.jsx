import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import en from "./en";
import ur from "./ur";

const dictionaries = { en, ur };
export const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem("lang") === "ur" ? "ur" : "en"; } catch { return "en"; }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    try { localStorage.setItem("lang", lang); } catch { /* ignore */ }
  }, [lang]);

  const setLang = useCallback((next) => setLangState(next === "ur" ? "ur" : "en"), []);
  // Falls back to English, then to the key itself, so a missing translation never breaks a page.
  const t = useCallback((key) => dictionaries[lang][key] ?? dictionaries.en[key] ?? key, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
