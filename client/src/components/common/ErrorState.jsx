import { useLang } from "../../hooks/useLang";

export default function ErrorState({ message, onRetry }) {
  const { t } = useLang();
  return (
    <div className="state-box is-error" role="alert">
      <div className="state-icon" aria-hidden="true">⚠️</div>
      <p>{message || t("common.error")}</p>
      {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>{t("common.retry")}</button>}
    </div>
  );
}
