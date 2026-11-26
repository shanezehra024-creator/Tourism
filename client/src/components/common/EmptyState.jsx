import { useLang } from "../../hooks/useLang";

export default function EmptyState({ message }) {
  const { t } = useLang();
  return (
    <div className="state-box">
      <div className="state-icon" aria-hidden="true">🏔️</div>
      <p>{message || t("common.empty")}</p>
    </div>
  );
}
