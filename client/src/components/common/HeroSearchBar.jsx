import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLang } from "../../hooks/useLang";
import { REGIONS } from "../../utils/constants";
import { MIN_GROUP_SIZE, MAX_GROUP_SIZE } from "../../utils/pricing";

const SEASONS = ["spring", "summer", "autumn", "winter"];
const GROUP_SIZES = Array.from({ length: MAX_GROUP_SIZE - MIN_GROUP_SIZE + 1 }, (_, i) => MIN_GROUP_SIZE + i);

// Place / Season / Group size -> opens /trips with the filters from SHARED.md (region, season).
// groupSize is passed along too so the trip pages can pre-fill the price calculator later.
export default function HeroSearchBar() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [region, setRegion] = useState("");
  const [season, setSeason] = useState("");
  const [groupSize, setGroupSize] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (region) params.set("region", region);
    if (season) params.set("season", season);
    if (groupSize) params.set("groupSize", groupSize);
    const query = params.toString();
    navigate({ pathname: "/trips", search: query ? `?${query}` : "" });
  };

  return (
    <form className="hero-dock" role="search" onSubmit={onSubmit}>
      <div className="hero-field">
        <label htmlFor="hero-place">{t("search.place")}</label>
        <select id="hero-place" value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">{t("search.anywhere")}</option>
          {REGIONS.map((r) => <option key={r} value={r}>{t(`region.${r}`)}</option>)}
        </select>
      </div>
      <div className="hero-field">
        <label htmlFor="hero-season">{t("search.season")}</label>
        <select id="hero-season" value={season} onChange={(e) => setSeason(e.target.value)}>
          <option value="">{t("search.anySeason")}</option>
          {SEASONS.map((s) => <option key={s} value={s}>{t(`season.${s}`)}</option>)}
        </select>
      </div>
      <div className="hero-field">
        <label htmlFor="hero-group">{t("search.group")}</label>
        <select id="hero-group" value={groupSize} onChange={(e) => setGroupSize(e.target.value)}>
          <option value="">{t("search.anySize")}</option>
          {GROUP_SIZES.map((n) => <option key={n} value={n}>{n} {t("search.people")}</option>)}
        </select>
      </div>
      <button type="submit" className="btn btn-primary">{t("search.button")}</button>
    </form>
  );
}
