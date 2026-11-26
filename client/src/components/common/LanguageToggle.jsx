import { useLang } from "../../hooks/useLang";

export default function LanguageToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <button type="button" className="icon-btn" onClick={() => setLang(lang === "en" ? "ur" : "en")} aria-label={t("lang.toggle")} title={t("lang.toggle")}>
      {lang === "en" ? "اردو" : "EN"}
    </button>
  );
}
