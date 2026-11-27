import { Link } from "react-router-dom";
import { HeroSection, HeroSearchBar } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { HERO_SLIDES } from "../../../utils/heroSlides";

// Day 2: the sections below the hero (activities, stats, popular tours, destinations, reviews...) are added here.
export default function HomePage() {
  const { t } = useLang();
  return (
    <HeroSection title={t("hero.title")} slides={HERO_SLIDES} dock={<HeroSearchBar />}>
      <Link className="btn-accent" to="/trips">{t("hero.explore")}</Link>
      <Link className="btn-glass" to="/contact">{t("hero.quote")}</Link>
    </HeroSection>
  );
}
