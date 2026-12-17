import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../../../hooks/useLang";
import { calculatePricePerPerson } from "../../../utils/pricing";
import { formatPKR } from "../../../utils/format";
import { fill, shortDate, bookedPercent } from "../../../utils/seats";
import { resolveImageUrl } from "../../../services/uploadApi";
import { LOW_SEATS, useUpcoming } from "../departuresContext";

const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

// Ticks every second (every minute when the visitor asked for reduced motion).
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let id;
    const start = () => { clearInterval(id); id = setInterval(() => setNow(Date.now()), mq?.matches ? 60000 : 1000); };
    start();
    mq?.addEventListener?.("change", start);
    return () => { clearInterval(id); mq?.removeEventListener?.("change", start); };
  }, []);
  return now;
}

function SoonCard({ d }) {
  const { t, lang } = useLang();
  const [imageFailed, setImageFailed] = useState(false);
  const trip = d.trip;
  const image = trip.images?.[0];
  const hot = d.seatsLeft <= LOW_SEATS;
  const price = trip.fromPrice ?? calculatePricePerPerson(trip, 12);
  const pct = bookedPercent(d);
  return (
    <article className="soon-card">
      <div className="soon-card-media">
        {image && !imageFailed
          ? <img src={resolveImageUrl(image)} alt={trip.title} loading="lazy" onError={() => setImageFailed(true)} />
          : <div className="trip-card-fallback" aria-hidden="true" />}
        <span className="soon-date">{shortDate(d.startDate, lang)}</span>
        {hot && <span className="hurry-badge">{fill(t("seats.hurryShort"), { n: d.seatsLeft })}</span>}
      </div>
      <div className="soon-card-body">
        <h3>{trip.title}</h3>
        <p className="soon-meta">{trip.durationDays} {t("trips.days")} · {t("trips.from")} <strong>{formatPKR(price)}</strong></p>
        <div className="soon-seats">
          <span className={hot ? "is-hot" : ""}>{fill(t(hot ? "seats.of" : "seats.ofPlain"), { n: d.seatsLeft, total: d.totalSeats })}</span>
          <span>{fill(t("seats.booked"), { p: pct })}</span>
        </div>
        <div className={`seat-meter ${hot ? "is-hot" : ""}`} aria-hidden="true"><span style={{ "--fill": `${pct}%` }} /></div>
        <Link className="btn btn-outline-primary soon-cta" to={`/trips/${trip.slug}`}>{t("soon.hold")}</Link>
      </div>
    </article>
  );
}

// Summit Night: "Leaving soon" section with a live countdown and seat bars, from GET /api/departures.
export default function LeavingSoon() {
  const { t } = useLang();
  const { list } = useUpcoming();
  const now = useNow();
  const soon = list.slice(0, 4);
  if (soon.length === 0) return null;

  const ms = Math.max(0, new Date(soon[0].startDate).getTime() - now);
  const clock = [
    ["time.days", Math.floor(ms / 86400000)],
    ["time.hrs", Math.floor(ms / 3600000) % 24],
    ["time.min", Math.floor(ms / 60000) % 60],
    ["time.sec", Math.floor(ms / 1000) % 60],
  ];

  return (
    <section className="section leaving-soon" id="leaving-soon">
      <div className="container-site">
        <div className="soon-head">
          <div>
            <p className="soon-eyebrow">{t("soon.eyebrow")}</p>
            <h2>{t("soon.title")}</h2>
          </div>
          <div className="soon-clock" role="timer" aria-label={t("soon.next")}>
            <span className="soon-clock-label">{t("soon.next")}</span>
            {clock.map(([key, v]) => (
              <span key={key} className="soon-clock-cell"><b>{pad(v)}</b><small>{t(key)}</small></span>
            ))}
          </div>
        </div>
        <div className="soon-grid">
          {soon.map((d) => <SoonCard key={d._id} d={d} />)}
        </div>
      </div>
    </section>
  );
}
