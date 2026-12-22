import { useId, useState } from "react";
import * as pricing from "../../../utils/pricing.js";
import { createTripRequest } from "../bookingsApi.js";
import { validateRequestForm, buildPayload, MIN_GROUP, MAX_GROUP } from "../validation.js";
import "../bookings.css";

// Uses Person 1's formula from utils/pricing.js (SHARED.md). The fallback only runs if that file changes shape.
const calcPrice =
  pricing.calculatePricePerPerson ??
  pricing.default ??
  ((trip, size) => Math.round((trip.basePricePerPerson + (trip.sharedCost || 0) / size) / 500) * 500);

const formatRs = (n) => `Rs. ${Number(n).toLocaleString("en-US")}`;
const formatDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const GROUP_OPTIONS = Array.from({ length: MAX_GROUP - MIN_GROUP + 1 }, (_, i) => MIN_GROUP + i);

// Two modes:
//   Trip page:     <TripRequestForm trip={trip} departures={departures} onSubmitted={...} />
//   Contact page:  <TripRequestForm />   (optionally trips={[...]} to show an "interested in" dropdown)
export default function TripRequestForm({ trip, departures = [], trips = [], onSubmitted, defaultGroupSize = 4 }) {
  const uid = useId();
  const id = (name) => `${uid}-${name}`;
  const hasTrip = Boolean(trip);

  const [values, setValues] = useState({
    customerName: "", phone: "", email: "", groupSize: String(defaultGroupSize),
    departureId: "", budgetPerPerson: "", notes: "", interestedTripId: "", website: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const groupSize = Number(values.groupSize);
  const perPerson = hasTrip && Number.isInteger(groupSize) ? calcPrice(trip, groupSize) : 0;
  const bookableDepartures = departures.filter((d) => d.status !== "closed");

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");

    const found = validateRequestForm(values, { hasTrip });
    const chosen = bookableDepartures.find((d) => d._id === values.departureId);
    if (hasTrip && chosen && chosen.seatsLeft < groupSize) {
      found.departureId = `Only ${chosen.seatsLeft} seat${chosen.seatsLeft === 1 ? "" : "s"} left on that date. Choose fewer people or another date.`;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setIsSubmitting(true);
    try {
      const interestedTrip = trips.find((t) => t._id === values.interestedTripId);
      const saved = await createTripRequest(buildPayload(values, { trip, interestedTrip }));
      setSubmitted(saved);
      onSubmitted?.(saved);
    } catch (err) {
      setSubmitError(err.message || "Something went wrong. Please try again or WhatsApp us.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="booking-success" role="status">
        <h3>Request sent</h3>
        <p className="text-muted">
          Thank you, {values.customerName.trim()}.{" "}
          {hasTrip ? `We have your request for ${trip.title}. ` : ""}
          We will contact you on {values.phone.trim()} to confirm. Your seats are not reserved until we confirm.
        </p>
        <button type="button" className="btn btn-outline-secondary" onClick={() => window.location.reload()}>
          Send another request
        </button>
      </div>
    );
  }

  const invalid = (field) => (errors[field] ? " is-invalid" : "");
  const feedback = (field) => errors[field] && <div className="invalid-feedback">{errors[field]}</div>;

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={hasTrip ? "Request this trip" : "Contact us"}>
      {hasTrip && (
        <div className="booking-price-box" aria-live="polite">
          <div>
            <div className="booking-price-main">{formatRs(perPerson)} per person</div>
            <div className="booking-price-note">
              {formatRs(perPerson * groupSize)} total for {groupSize}. Final price is confirmed by our team.
            </div>
          </div>
        </div>
      )}

      <div className="row g-3">
        <div className="col-12 col-md-6">
          <label htmlFor={id("name")} className="form-label">Your name</label>
          <input id={id("name")} className={`form-control${invalid("customerName")}`} value={values.customerName}
            onChange={set("customerName")} autoComplete="name" />
          {feedback("customerName")}
        </div>
        <div className="col-12 col-md-6">
          <label htmlFor={id("phone")} className="form-label">Phone / WhatsApp</label>
          <input id={id("phone")} type="tel" className={`form-control${invalid("phone")}`} value={values.phone}
            onChange={set("phone")} autoComplete="tel" placeholder="0300 1234567" />
          {feedback("phone")}
        </div>
        <div className="col-12">
          <label htmlFor={id("email")} className="form-label">Email <span className="text-muted">(optional)</span></label>
          <input id={id("email")} type="email" className={`form-control${invalid("email")}`} value={values.email}
            onChange={set("email")} autoComplete="email" />
          {feedback("email")}
        </div>

        {hasTrip && (
          <>
            <div className="col-12 col-md-4">
              <label htmlFor={id("group")} className="form-label">People</label>
              <select id={id("group")} className={`form-select${invalid("groupSize")}`} value={values.groupSize} onChange={set("groupSize")}>
                {GROUP_OPTIONS.map((n) => <option key={n} value={n}>{n === 1 ? "1 (solo)" : n}</option>)}
              </select>
              {feedback("groupSize")}
            </div>
            <div className="col-12 col-md-8">
              <label htmlFor={id("departure")} className="form-label">Departure date</label>
              <select id={id("departure")} className={`form-select${invalid("departureId")}`} value={values.departureId} onChange={set("departureId")}>
                <option value="">Not sure yet / flexible</option>
                {bookableDepartures.map((d) => {
                  const isFull = d.status === "full" || d.seatsLeft === 0;
                  return (
                    <option key={d._id} value={d._id} disabled={isFull}>
                      {formatDate(d.startDate)} ({isFull ? "Full" : `${d.seatsLeft} seats left`})
                    </option>
                  );
                })}
              </select>
              {feedback("departureId")}
            </div>
            <div className="col-12">
              <label htmlFor={id("budget")} className="form-label">
                Budget per person in Rs. <span className="text-muted">(optional)</span>
              </label>
              <input id={id("budget")} type="number" min="0" className={`form-control${invalid("budgetPerPerson")}`}
                value={values.budgetPerPerson} onChange={set("budgetPerPerson")} />
              {feedback("budgetPerPerson")}
            </div>
          </>
        )}

        {!hasTrip && trips.length > 0 && (
          <div className="col-12">
            <label htmlFor={id("interest")} className="form-label">Interested in <span className="text-muted">(optional)</span></label>
            <select id={id("interest")} className="form-select" value={values.interestedTripId} onChange={set("interestedTripId")}>
              <option value="">Not sure yet</option>
              {trips.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
            </select>
          </div>
        )}

        <div className="col-12">
          <label htmlFor={id("notes")} className="form-label">
            {hasTrip ? "Anything we should know?" : "Your message"} <span className="text-muted">(optional)</span>
          </label>
          <textarea id={id("notes")} rows={4} className={`form-control${invalid("notes")}`} value={values.notes} onChange={set("notes")} />
          {feedback("notes")}
        </div>
      </div>

      {/* Spam trap: people never see or fill this */}
      <div className="hp-field" aria-hidden="true">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} /></label>
      </div>

      {submitError && <div className="admin-alert-error mt-3" role="alert">{submitError}</div>}

      <button type="submit" className="btn btn-primary mt-4" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : hasTrip ? "Request this trip" : "Send message"}
      </button>
      {hasTrip && <p className="booking-price-note mt-3 mb-0">This is a request, not a confirmed booking. We reply to confirm availability.</p>}
    </form>
  );
}
