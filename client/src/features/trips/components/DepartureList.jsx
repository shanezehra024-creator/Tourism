import { useLang } from "../../../hooks/useLang";
import { formatDate } from "../../../utils/format";
import "../trips.css";

// props: departures (from GET /api/departures). Seats are only READ here; the server changes them.
export default function DepartureList({ departures }) {
  const { t, lang } = useLang();
  if (!departures || departures.length === 0) return <p className="text-muted">{t("detail.noDates")}</p>;
  return (
    <ul className="departure-list">
      {departures.map((d) => {
        const isFull = d.status === "full" || d.seatsLeft <= 0;
        const isLow = !isFull && d.seatsLeft <= 3;
        return (
          <li key={d._id} className="departure-item">
            <strong>{formatDate(d.startDate, lang)}</strong>
            <span className={`seat-badge ${isFull ? "is-full" : isLow ? "is-low" : ""}`}>
              {isFull ? t("detail.full") : `${d.seatsLeft} ${t("detail.seatsLeft")}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
