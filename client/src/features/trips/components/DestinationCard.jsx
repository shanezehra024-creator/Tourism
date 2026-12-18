import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../../../hooks/useLang";
import "../trips.css";
import { resolveImageUrl } from "../../../services/uploadApi";

// props: destination ({ slug, name, tagline, image, highlights, region }). Opens the trips for that region.
export default function DestinationCard({ destination }) {
  const { t } = useLang();
  const [failed, setFailed] = useState(false);
  const d = destination;
  return (
    <article className="dest-card hover-card">
      <Link to={`/trips?region=${d.region}`} className="dest-card-link" aria-label={`${d.name}: ${t("dest.explore")}`}>
        <div className="dest-card-media hover-card-media">
          {d.image && !failed ? (
            <img src={resolveImageUrl(d.image)} alt="" loading="lazy" onError={() => setFailed(true)} />
          ) : (
            <div className="trip-card-fallback" aria-hidden="true" />
          )}
          <div className="dest-card-scrim" aria-hidden="true" />
          <div className="dest-card-text">
            <h3>{d.name}</h3>
            {d.tagline && <p>{d.tagline}</p>}
            {d.highlights?.length > 0 && (
              <div className="dest-chips">
                {d.highlights.slice(0, 3).map((h) => <span key={h} className="dest-chip">{h}</span>)}
              </div>
            )}
            <span className="dest-explore">{t("dest.explore")} <span className="arrow" aria-hidden="true">→</span></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
