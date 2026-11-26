import { useContext } from "react";
import { LangContext } from "../i18n/LangContext";

// Returns { lang, setLang, t }. Languages: "en" and "ur". t("nav.home") -> translated text.
export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside <LangProvider> (it is set up in App.jsx).");
  return ctx;
}
