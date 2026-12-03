import { useLang } from "../../../hooks/useLang";
import { TRIP_TYPES } from "../../../utils/constants";
import "../trips.css";

// props: active ("all" or a tripType), onChange(value)
export default function TripFilterTabs({ active = "all", onChange }) {
  const { t } = useLang();
  const tabs = [{ value: "all", label: t("filter.all") }, ...TRIP_TYPES.map((v) => ({ value: v, label: t(`type.${v}`) }))];
  return (
    <div className="filter-tabs" role="tablist" aria-label={t("filter.type")}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={active === tab.value}
          className={`filter-tab ${active === tab.value ? "is-active" : ""}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.value !== "all" && <span className={`tab-dot dot-${tab.value}`} aria-hidden="true" />}
          {tab.label}
        </button>
      ))}
    </div>
  );
}
