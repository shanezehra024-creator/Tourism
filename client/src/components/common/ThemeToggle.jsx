import { useTheme } from "../../hooks/useTheme";
import { useLang } from "../../hooks/useLang";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLang();
  return (
    <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={t("theme.toggle")} title={t("theme.toggle")}>
      <span aria-hidden="true">{theme === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
