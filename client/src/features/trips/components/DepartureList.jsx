import { useLang } from "../../../hooks/useLang";
import { formatDate } from "../../../utils/format";
import { fill, bookedPercent } from "../../../utils/seats";
import { LOW_SEATS } from "../departuresContext";
import "../trips.css";

// props: departures (from GET /api/departures). Seats are only READ here; the server changes them.
// Summit Night: nearly full dates get a pulsing "Hurry up, only X seats left" badge and a seat bar.
export default function DepartureList({ departures }) {
  const { t, lang } = useLang();
  if (!departures || departures.length === 0) return <p className="text-muted">{t("detail.noDates")}</p>;
  return (
    <ul className="departure-list">
      {departures.map((d) => {
        const isFull = d.status === "full" || d.seatsLeft <= 0;
        const isLow = !isFull && d.seatsLeft <= LOW_SEATS;
        return (
          <li key={d._id} className={`departure-item ${isLow ? "is-low" : ""}`}>
            <div className="departure-main">
              <strong>{formatDate(d.startDate, lang)}</strong>
              {!isFull && <div className={`seat-meter ${isLow ? "is-hot" : ""}`} aria-hidden="true"><span style={{ "--fill": `${bookedPercent(d)}%` }} /></div>}
            </div>
            <span className={`seat-badge ${isFull ? "is-full" : isLow ? "is-low" : ""}`}>
              {isFull ? t("detail.full") : isLow ? fill(t("seats.hurry"), { n: d.seatsLeft }) : `${d.seatsLeft} ${t("detail.seatsLeft")}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
