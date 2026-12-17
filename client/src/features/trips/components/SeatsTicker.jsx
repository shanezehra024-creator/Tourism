import { Link } from "react-router-dom";
import { useLang } from "../../../hooks/useLang";
import { fill, shortDate } from "../../../utils/seats";
import { LOW_SEATS, useUpcoming } from "../departuresContext";

// Summit Night: the lime "Hurry up" strip above the navbar. Shows only departures that are nearly full.
export default function SeatsTicker() {
  const { t, lang } = useLang();
  const { list } = useUpcoming();
  const hot = list.filter((d) => d.seatsLeft <= LOW_SEATS).slice(0, 8);
  if (hot.length === 0) return null;
  const items = hot.map((d) => ({
    key: d._id,
    to: `/trips/${d.trip.slug}`,
    text: fill(t("ticker.item"), { trip: d.trip.title, date: shortDate(d.startDate, lang), n: d.seatsLeft }),
  }));
  return (
    <aside className="seats-ticker" aria-label={t("ticker.label")}>
      <div className="seats-ticker-track">
        {[0, 1].map((copy) => (
          <ul key={copy} className="seats-ticker-list" aria-hidden={copy === 1 ? "true" : undefined}>
            {items.map((it) => (
              <li key={it.key}><Link to={it.to} tabIndex={copy === 1 ? -1 : undefined}>{it.text}</Link></li>
            ))}
          </ul>
        ))}
      </div>
    </aside>
  );
}
