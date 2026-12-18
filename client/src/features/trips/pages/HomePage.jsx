import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HeroSection, HeroSearchBar, SectionHeading, ActivityCard, StatCounter, LoadingState, ErrorState, EmptyState,
} from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { useReveal } from "../../../hooks/useReveal";
import { asList } from "../../../utils/format";
import { HERO_SLIDES } from "../../../utils/heroSlides";
import { getTrips, getDestinations, getGallery, getReviews } from "../tripsApi";
import { loadSettings } from "../homeData";
import TripCard from "../components/TripCard";
import TripFilterTabs from "../components/TripFilterTabs";
import DestinationCard from "../components/DestinationCard";
import GalleryGrid from "../components/GalleryGrid";
import AboutSection from "../components/AboutSection";
import LeavingSoon from "../components/LeavingSoon";
import ReviewCard from "../components/ReviewCard";
import ReviewForm from "../components/ReviewForm";
import "../trips.css";

const ACTIVITIES = [["⛺", "camping"], ["🧭", "adventure"], ["🚵", "biking"], ["🍲", "culture"], ["🎣", "lakes"], ["🥾", "hiking"]];

// Fades its content in when it scrolls into view (used on card grids).
function Reveal({ children }) {
  const ref = useReveal();
  return <div ref={ref} className="reveal-stagger">{children}</div>;
}

// Sections follow DESIGN_BRIEF.md. Team, FAQ and Contact (Person 2's components) are added to the bottom later.
export default function HomePage() {
  const { t } = useLang();
  const [tab, setTab] = useState("all");
  const [showAllReviews, setShowAllReviews] = useState(false);

  const settings = useAsync(loadSettings, []);
  const trips = useAsync(() => getTrips({}), []);
  const destinations = useAsync(getDestinations, []);
  const gallery = useAsync(getGallery, []);
  const reviews = useAsync(() => getReviews(), []);

  const stats = settings.data?.stats || {};
  const allTrips = asList(trips.data);
  const destList = asList(destinations.data);
  const galleryList = asList(gallery.data);
  const popular = allTrips.filter((x) => !x.isByAir && (tab === "all" || x.tripType === tab)).slice(0, 6);
  const airTrips = allTrips.filter((x) => x.isByAir).slice(0, 3);
  const reviewList = asList(reviews.data);
  const slides = HERO_SLIDES.map((s) => ({ id: s.id, image: s.image, place: t(`slide.${s.id}.place`), region: t(`slide.${s.id}.region`), description: t(`slide.${s.id}.desc`) }));

  return (
    <>
      <HeroSection title={t("hero.title")} slides={slides} dock={<HeroSearchBar />}>
        <Link className="btn-accent" to="/trips">{t("hero.explore")}</Link>
        <Link className="btn-glass" to="/contact">{t("hero.quote")}</Link>
      </HeroSection>

      <LeavingSoon />

      <section className="section" id="offer">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("home.offer.eyebrow")} title={t("home.offer.title")} subtitle={t("home.offer.subtitle")} />
          <Reveal>
            <div className="row g-4">
              {ACTIVITIES.map(([icon, key]) => (
                <div className="col-12 col-md-6 col-lg-4" key={key}>
                  <ActivityCard icon={icon} title={t(`act.${key}`)} description={t(`act.${key}.d`)} />
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {!settings.loading && (
        <section className="stats-strip" aria-label={t("home.stats.label")}>
          <div className="container-site">
            <div className="row g-4">
              <div className="col-6 col-md-3"><StatCounter value={stats.happyTravelers || 0} suffix="+" label={t("home.stats.travelers")} /></div>
              <div className="col-6 col-md-3"><StatCounter value={stats.toursDone || 0} suffix="+" label={t("home.stats.tours")} /></div>
              <div className="col-6 col-md-3"><StatCounter value={stats.positivePercent || 0} suffix="%" label={t("home.stats.positive")} /></div>
              <div className="col-6 col-md-3"><StatCounter value={stats.yearsExperience || 0} label={t("home.stats.years")} /></div>
            </div>
          </div>
        </section>
      )}

      <section className="section" id="popular">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("home.popular.eyebrow")} title={t("home.popular.title")} subtitle={t("home.popular.subtitle")} />
          <div className="tabs-center"><TripFilterTabs active={tab} onChange={setTab} /></div>
          {trips.loading && <LoadingState />}
          {trips.error && <ErrorState message={trips.error} onRetry={trips.reload} />}
          {!trips.loading && !trips.error && popular.length === 0 && <EmptyState message={t("trips.none")} />}
          {popular.length > 0 && (
            <Reveal>
              <div className="row g-4">
                {popular.map((trip) => <div className="col-12 col-md-6 col-lg-4" key={trip._id}><TripCard trip={trip} /></div>)}
              </div>
            </Reveal>
          )}
          <div className="section-actions">
            <Link className="btn btn-primary" to="/trips">{t("home.viewAll")}</Link>
            <Link className="btn btn-outline-primary" to="/contact">{t("home.customize")}</Link>
          </div>
        </div>
      </section>

      {airTrips.length > 0 && (
        <section className="section section-muted" id="by-air">
          <div className="container-site">
            <SectionHeading align="center" eyebrow={t("home.air.eyebrow")} title={t("home.air.title")} subtitle={t("home.air.subtitle")} />
            <Reveal>
              <div className="row g-4">
                {airTrips.map((trip) => <div className="col-12 col-md-6 col-lg-4" key={trip._id}><TripCard trip={trip} /></div>)}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <section className="section" id="destinations">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("home.dest.eyebrow")} title={t("home.dest.title")} subtitle={t("home.dest.subtitle")} />
          {destinations.loading && <LoadingState />}
          {destinations.error && <ErrorState message={destinations.error} onRetry={destinations.reload} />}
          {destList.length > 0 && (
            <Reveal>
              <div className="row g-4">
                {destList.slice(0, 8).map((d) => <div className="col-6 col-lg-3" key={d._id}><DestinationCard destination={d} /></div>)}
              </div>
            </Reveal>
          )}
          <div className="section-actions"><Link className="btn btn-outline-primary" to="/destinations">{t("home.dest.all")}</Link></div>
        </div>
      </section>

      <section className="section section-muted" id="about">
        <div className="container-site"><AboutSection stats={stats} /></div>
      </section>

      <section className="section" id="gallery">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("gallery.eyebrow")} title={t("gallery.title")} subtitle={t("gallery.subtitle")} />
          {gallery.loading && <LoadingState />}
          {gallery.error && <ErrorState message={gallery.error} onRetry={gallery.reload} />}
          {!gallery.loading && !gallery.error && galleryList.length === 0 && <EmptyState message={t("gallery.empty")} />}
          {galleryList.length > 0 && <GalleryGrid images={galleryList.slice(0, 8)} />}
          <div className="section-actions"><Link className="btn btn-outline-primary" to="/gallery">{t("gallery.full")}</Link></div>
        </div>
      </section>

      <section className="section section-muted" id="reviews">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("reviews.eyebrow")} title={t("reviews.title")} />
          {reviews.loading && <LoadingState />}
          {reviews.error && <ErrorState message={reviews.error} onRetry={reviews.reload} />}
          {!reviews.loading && !reviews.error && reviewList.length === 0 && <p className="text-center text-muted">{t("review.none")}</p>}
          {reviewList.length > 0 && (
            <Reveal>
              <div className="row g-4">
                {(showAllReviews ? reviewList : reviewList.slice(0, 3)).map((r) => (
                  <div className="col-12 col-md-6 col-lg-4" key={r._id}><ReviewCard review={r} /></div>
                ))}
              </div>
            </Reveal>
          )}
          {reviewList.length > 3 && (
            <div className="section-actions">
              <button type="button" className="btn btn-outline-primary" onClick={() => setShowAllReviews((v) => !v)}>
                {showAllReviews ? t("reviews.showLess") : t("reviews.showMore")}
              </button>
            </div>
          )}
          <div className="row justify-content-center mt-5">
            <div className="col-12 col-lg-8"><ReviewForm /></div>
          </div>
        </div>
      </section>
    </>
  );
}
