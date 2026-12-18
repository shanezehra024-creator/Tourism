import { useLang } from "../../../hooks/useLang";
import { fill, shortDate, bookedPercent } from "../../../utils/seats";
import { LOW_SEATS, useNextDeparture } from "../departuresContext";

// Summit Night: live seat line on a trip card. "Hurry up, only 4 seats left" when the next date is nearly full.
export default function SeatAlert({ tripId }) {
  const { t, lang } = useLang();
  const next = useNextDeparture(tripId);
  if (!next) return null;
  const hot = next.seatsLeft <= LOW_SEATS;
  return (
    <div className={`seat-alert ${hot ? "is-hot" : ""}`}>
      <p className="seat-alert-text">
        {hot ? fill(t("seats.hurry"), { n: next.seatsLeft }) : fill(t("seats.left"), { n: next.seatsLeft, date: shortDate(next.startDate, lang) })}
      </p>
      <div className="seat-meter" aria-hidden="true"><span style={{ "--fill": `${bookedPercent(next)}%` }} /></div>
    </div>
  );
}
