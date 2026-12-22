import { useLang } from "../../../hooks/useLang";
import { calculatePricePerPerson, MIN_GROUP_SIZE, MAX_GROUP_SIZE, peopleLabel } from "../../../utils/pricing";
import { formatPKR } from "../../../utils/format";
import "../trips.css";

const TABLE_SIZES = [1, 2, 4, 6, 8, 10, 12];

// props: trip, groupSize, onGroupSizeChange(number)
export default function PriceCalculator({ trip, groupSize, onGroupSizeChange }) {
  const { t } = useLang();
  const price = calculatePricePerPerson(trip, groupSize);
  return (
    <div className="price-calc">
      <label htmlFor="group-range" className="form-label">
        {t("detail.groupSize")}: <strong>{peopleLabel(groupSize, t)}</strong>
      </label>
      <input
        id="group-range" type="range" className="form-range"
        min={MIN_GROUP_SIZE} max={MAX_GROUP_SIZE} step="1" value={groupSize}
        onChange={(e) => onGroupSizeChange(Number(e.target.value))}
      />
      <div className="price-calc-result">
        <div>
          <div className="trip-card-from">{t("trips.perPerson")}</div>
          <div key={price} className="price-calc-big anim-price-pop">{formatPKR(price)}</div>
        </div>
        <div>
          <div className="trip-card-from">{t("detail.total")}</div>
          <div key={price * groupSize} className="price-calc-total anim-price-pop">{formatPKR(price * groupSize)}</div>
        </div>
      </div>
      <p className="price-calc-note">{t("detail.priceNote")}</p>
      <table className="price-table">
        <caption>{t("detail.table")}</caption>
        <tbody>
          {TABLE_SIZES.map((n) => (
            <tr key={n} className={n === groupSize ? "is-current" : ""}>
              <th scope="row">{peopleLabel(n, t)}</th>
              <td>{formatPKR(calculatePricePerPerson(trip, n))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
