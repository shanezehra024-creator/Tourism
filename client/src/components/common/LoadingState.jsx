import { useLang } from "../../hooks/useLang";

// Skeleton shimmer instead of a blank screen.
export default function LoadingState({ message }) {
  const { t } = useLang();
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="skeleton-row" aria-hidden="true">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
      <span>{message || t("common.loading")}</span>
    </div>
  );
}
