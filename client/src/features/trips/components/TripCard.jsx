import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../../../hooks/useLang";
import { calculatePricePerPerson, peopleLabel } from "../../../utils/pricing";
import { formatPKR } from "../../../utils/format";
import "../trips.css";
import { resolveImageUrl } from "../../../services/uploadApi";
import SeatAlert from "./SeatAlert";

// props: trip (from GET /api/trips), groupSize (optional: shows the price for that group instead of "From")
export default function TripCard({ trip, groupSize }) {
  const { t } = useLang();
  const [imageFailed, setImageFailed] = useState(false);
  const image = trip.images?.[0];
  const size = Number(groupSize) || 0;
  const price = size ? calculatePricePerPerson(trip, size) : trip.fromPrice ?? calculatePricePerPerson(trip, 12);
  const to = `/trips/${trip.slug}${size ? `?groupSize=${size}` : ""}`;

  return (
    <article className="trip-card hover-card">
      <Link to={to} className="trip-card-link" aria-label={trip.title}>
        <div className="trip-card-media hover-card-media">
          {image && !imageFailed ? (
            <img src={resolveImageUrl(image)} alt={trip.title} loading="lazy" onError={() => setImageFailed(true)} />
          ) : (
            <div className="trip-card-fallback" aria-hidden="true" />
          )}
          <div className="trip-card-badges">
            <span className={`trip-badge type-${trip.tripType}`}>{t(`type.${trip.tripType}`)}</span>
            {trip.isByAir && <span className="trip-badge is-air">{t("trips.byAir")}</span>}
          </div>
        </div>
        <div className="trip-card-body">
          <p className="trip-card-meta">{t(`region.${trip.region}`)} · {trip.durationDays} {t("trips.days")}</p>
          <h3 className="trip-card-title">{trip.title}</h3>
          {trip.summary && <p className="trip-card-summary">{trip.summary}</p>}
          <SeatAlert tripId={trip._id} />
          <div className="trip-card-footer">
            <div>
              {!size && <span className="trip-card-from">{t("trips.from")} </span>}
              <strong className="trip-card-price">{formatPKR(price)}</strong>{" "}
              <span className="trip-card-from">
                {t("trips.perPerson")}{size ? ` · ${peopleLabel(size, t)}` : ""}
              </span>
            </div>
            <span className="trip-card-cta">{t("trips.view")} <span className="arrow" aria-hidden="true">→</span></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
