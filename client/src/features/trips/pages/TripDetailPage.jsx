import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { HeroSection, LoadingState, ErrorState } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { calculatePricePerPerson, MIN_GROUP_SIZE, MAX_GROUP_SIZE, peopleLabel } from "../../../utils/pricing";
import { formatDate, formatPKR } from "../../../utils/format";
import { getTripBySlug, getDepartures, getReviews } from "../tripsApi";
import PriceCalculator from "../components/PriceCalculator";
import DepartureList from "../components/DepartureList";
import ReviewCard from "../components/ReviewCard";
import ReviewForm from "../components/ReviewForm";
import "../trips.css";
import { resolveImageUrl } from "../../../services/uploadApi";

// The booking form belongs to Person 2 (features/bookings). If their file exists we use it,
// otherwise a plain "contact us" box shows, so this page works either way.
const requestForms = import.meta.glob("../../bookings/components/TripRequestForm.jsx", { eager: true });
const TripRequestForm = Object.values(requestForms)[0]?.default;

const SECTIONS = [
  ["overview", "detail.overview"], ["itinerary", "detail.itinerary"], ["included", "detail.included"],
  ["pricing", "detail.pricing"], ["dates", "detail.dates"], ["reviews", "detail.reviews"], ["request", "detail.request"],
];

export default function TripDetailPage() {
  const { slug } = useParams();
  const { t, lang } = useLang();
  const seasonLabel = (s) => { const k = `season.${String(s).toLowerCase()}`; const label = t(k); return label === k ? s : label; }; // "summer" -> its translation
  const [params] = useSearchParams();
  const [groupSize, setGroupSize] = useState(
    Math.min(MAX_GROUP_SIZE, Math.max(MIN_GROUP_SIZE, Number(params.get("groupSize")) || 4))
  );

  const { data: trip, loading, error, reload } = useAsync(() => getTripBySlug(slug), [slug]);
  const { data: departures } = useAsync(() => (trip ? getDepartures(trip._id) : Promise.resolve([])), [trip?._id]);
  const { data: reviews } = useAsync(() => (trip ? getReviews(trip._id) : Promise.resolve([])), [trip?._id]);

  if (loading) return <section className="section page-offset"><div className="container-site"><LoadingState /></div></section>;
  if (error || !trip) {
    return (
      <section className="section page-offset">
        <div className="container-site">
          <ErrorState message={error} onRetry={reload} />
          <div className="text-center"><Link className="btn btn-outline-primary" to="/trips">{t("detail.backToTrips")}</Link></div>
        </div>
      </section>
    );
  }

  const pricePerPerson = calculatePricePerPerson(trip, groupSize);
  const nextDeparture = (departures || []).find((d) => d.status === "open" && d.seatsLeft > 0);
  const paragraphs = (trip.overview || trip.summary || "").split(/\n+/).filter(Boolean);

  return (
    <>
      <HeroSection
        compact
        title={trip.title}
        subtitle={`${t("trips.from")} ${formatPKR(trip.fromPrice)} ${t("trips.perPerson")}`}
        backgroundImage={resolveImageUrl(trip.images?.[0])}
        tag={`${t(`region.${trip.region}`)} · ${trip.durationDays} ${t("trips.days")}`}
      />

      <nav className="detail-nav" aria-label={t("detail.sections")}>
        <div className="container-site detail-nav-inner">
          {SECTIONS.map(([id, key]) => <a key={id} href={`#${id}`}>{t(key)}</a>)}
        </div>
      </nav>

      <div className="container-site section">
        <div className="row g-5">
          <div className="col-12 col-lg-8">
            <section id="overview" className="detail-section">
              <h2>{t("detail.overview")}</h2>
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
              <div className="detail-chips">
                <span className="chip">{t(`type.${trip.tripType}`)}</span>
                <span className="chip">{t(`cat.${trip.category}`)}</span>
                <span className="chip">{trip.durationDays} {t("trips.days")}</span>
                {trip.isByAir && <span className="chip">{t("trips.byAir")}</span>}
                {(trip.seasons || []).map((s) => <span className="chip" key={s}>{seasonLabel(s)}</span>)}
              </div>
              {trip.activities?.length > 0 && (
                <>
                  <h3 className="detail-sub">{t("detail.activities")}</h3>
                  <div className="detail-chips">{trip.activities.map((a) => <span className="chip" key={a}>{a}</span>)}</div>
                </>
              )}
            </section>

            {trip.itinerary?.length > 0 && (
              <section id="itinerary" className="detail-section">
                <h2>{t("detail.itinerary")}</h2>
                {trip.itinerary.map((d, i) => (
                  <details className="day-item" key={d.day ?? i} open={i === 0}>
                    <summary><span className="day-num">{t("detail.day")} {d.day}</span> {d.title}</summary>
                    <p>{d.description}</p>
                  </details>
                ))}
              </section>
            )}

            {(trip.inclusions?.length > 0 || trip.exclusions?.length > 0) && (
              <section id="included" className="detail-section">
                <div className="row g-4">
                  <div className="col-12 col-md-6">
                    <h2>{t("detail.included")}</h2>
                    <ul className="inc-list is-yes">{(trip.inclusions || []).map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                  <div className="col-12 col-md-6">
                    <h2>{t("detail.notIncluded")}</h2>
                    <ul className="inc-list is-no">{(trip.exclusions || []).map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                </div>
              </section>
            )}

            <section id="pricing" className="detail-section">
              <h2>{t("detail.pricing")}</h2>
              <PriceCalculator trip={trip} groupSize={groupSize} onGroupSizeChange={setGroupSize} />
            </section>

            <section id="dates" className="detail-section">
              <h2>{t("detail.dates")}</h2>
              <DepartureList departures={departures} />
            </section>

            {trip.faqs?.length > 0 && (
              <section id="faq" className="detail-section">
                <h2>{t("detail.faq")}</h2>
                {trip.faqs.map((f, i) => (
                  <details className="day-item" key={i}>
                    <summary>{f.question}</summary>
                    <p>{f.answer}</p>
                  </details>
                ))}
              </section>
            )}

            <section id="reviews" className="detail-section">
              <h2>{t("detail.reviews")}</h2>
              {reviews && reviews.length > 0 ? (
                <div className="row g-3 mb-4">
                  {reviews.map((r) => <div className="col-12 col-md-6" key={r._id}><ReviewCard review={r} /></div>)}
                </div>
              ) : <p className="text-muted">{t("review.none")}</p>}
              <ReviewForm tripId={trip._id} />
            </section>

            <section id="request" className="detail-section">
              <h2>{t("detail.request")}</h2>
              {TripRequestForm ? (
                <TripRequestForm trip={trip} departures={departures || []} onSubmitted={() => {}} />
              ) : (
                <>
                  <p>{t("detail.requestFallback")}</p>
                  <Link className="btn btn-primary" to="/contact">{t("detail.contactUs")}</Link>
                </>
              )}
            </section>
          </div>

          <aside className="col-12 col-lg-4">
            <div className="book-card">
              <div className="trip-card-from">{t("trips.perPerson")} · {peopleLabel(groupSize, t)}</div>
              <div className="price-calc-big">{formatPKR(pricePerPerson)}</div>
              <p className="book-card-total">{t("detail.total")}: <strong>{formatPKR(pricePerPerson * groupSize)}</strong></p>
              {nextDeparture && (
                <p className="book-card-next">{t("detail.nextDate")}: <strong>{formatDate(nextDeparture.startDate, lang)}</strong> ({nextDeparture.seatsLeft} {t("detail.seatsLeft")})</p>
              )}
              <a className="btn btn-primary w-100" href="#request">{t("detail.requestCta")}</a>
              <a className="book-card-link" href="#pricing">{t("detail.groupSize")}</a>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
