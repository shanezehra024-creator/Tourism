import { useSearchParams } from "react-router-dom";
import { PageHeader, LoadingState, ErrorState, EmptyState } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { CATEGORIES, REGIONS, SEASONS } from "../../../utils/constants";
import { asList } from "../../../utils/format";
import { getTrips } from "../tripsApi";
import TripCard from "../components/TripCard";
import TripFilterTabs from "../components/TripFilterTabs";
import "../trips.css";

const FILTER_KEYS = ["region", "tripType", "category", "season", "maxPrice", "minDays", "maxDays", "isByAir", "sort"];
const SORTS = ["featured", "price_asc", "price_desc", "duration_asc", "duration_desc", "newest"];

// /trips — every filter lives in the URL (?region=hunza&season=summer), so links and the hero search bar work.
export default function TripsPage() {
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || ""]));
  const groupSize = params.get("groupSize") || "";

  const { data: rawTrips, loading, error, reload } = useAsync(() => getTrips(filters), [key]);
  const trips = rawTrips ? asList(rawTrips) : null;

  const setFilter = (name, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };
  const reset = () => setParams(groupSize ? { groupSize } : {}, { replace: true });
  const hasFilters = FILTER_KEYS.some((k) => filters[k]);

  return (
    <>
      <PageHeader title={t("trips.title")} subtitle={t("trips.subtitle")} />
      <section className="section">
        <div className="container-site">
          <div className="filter-panel">
            <TripFilterTabs active={filters.tripType || "all"} onChange={(v) => setFilter("tripType", v === "all" ? "" : v)} />
            <div className="row g-3 mt-1 align-items-end">
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label" htmlFor="f-region">{t("filter.region")}</label>
                <select id="f-region" className="form-select" value={filters.region} onChange={(e) => setFilter("region", e.target.value)}>
                  <option value="">{t("filter.anyRegion")}</option>
                  {REGIONS.map((r) => <option key={r} value={r}>{t(`region.${r}`)}</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label" htmlFor="f-category">{t("filter.category")}</label>
                <select id="f-category" className="form-select" value={filters.category} onChange={(e) => setFilter("category", e.target.value)}>
                  <option value="">{t("filter.anyCategory")}</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-2">
                <label className="form-label" htmlFor="f-season">{t("filter.season")}</label>
                <select id="f-season" className="form-select" value={filters.season} onChange={(e) => setFilter("season", e.target.value)}>
                  <option value="">{t("filter.anySeason")}</option>
                  {SEASONS.map((s) => <option key={s} value={s}>{t(`season.${s}`)}</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-2">
                <label className="form-label" htmlFor="f-sort">{t("filter.sort")}</label>
                <select id="f-sort" className="form-select" value={filters.sort || "featured"} onChange={(e) => setFilter("sort", e.target.value === "featured" ? "" : e.target.value)}>
                  {SORTS.map((s) => <option key={s} value={s}>{t(`sort.${s}`)}</option>)}
                </select>
              </div>
              <div className="col-12 col-lg-2">
                <div className="form-check mb-2">
                  <input id="f-air" type="checkbox" className="form-check-input" checked={filters.isByAir === "true"} onChange={(e) => setFilter("isByAir", e.target.checked ? "true" : "")} />
                  <label className="form-check-label" htmlFor="f-air">{t("filter.byAir")}</label>
                </div>
              </div>
            </div>
            {hasFilters && <button type="button" className="btn btn-outline-primary mt-3" onClick={reset}>{t("trips.reset")}</button>}
          </div>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {!loading && !error && trips && trips.length === 0 && <EmptyState message={t("trips.none")} />}
          {!loading && !error && trips && trips.length > 0 && (
            <>
              <p className="results-count" role="status">{trips.length} {t("trips.count")}</p>
              <div className="row g-4">
                {trips.map((trip) => (
                  <div className="col-12 col-md-6 col-lg-4" key={trip._id}>
                    <TripCard trip={trip} groupSize={groupSize} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
