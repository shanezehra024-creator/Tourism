import { useState } from "react";
import {
  PageHeader, SectionHeading, HeroSection, LoadingState, EmptyState, ErrorState, ActivityCard, StatCounter,
} from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { calculatePricePerPerson } from "../../../utils/pricing";
import { formatPKR } from "../../../utils/format";

const COLOURS = [
  "--color-primary", "--color-primary-hover", "--color-primary-soft", "--color-secondary", "--color-accent", "--color-accent-hover",
  "--color-bg", "--color-bg-muted", "--color-surface", "--color-text", "--color-text-muted", "--color-border",
  "--color-success", "--color-warning", "--color-danger",
];
const TEXT_SIZES = ["--text-xs", "--text-sm", "--text-base", "--text-lg", "--text-xl", "--text-2xl", "--text-3xl"];

function Block({ title, children }) {
  return <section className="guide-block"><h2>{title}</h2>{children}</section>;
}

// Live page showing every token and common component, so both developers see the same design language.
export default function StyleGuidePage() {
  const { lang, t } = useLang();
  const [showError, setShowError] = useState(true);
  const sampleTrip = { basePricePerPerson: 28000, sharedCost: 60000 }; // SHARED.md example: group of 4 = 43,000

  return (
    <>
      <PageHeader title="Style guide" subtitle={`Tokens, type, buttons and shared components. Current language: ${lang}.`} />
      <div className="container-site section">

        <Block title="Colours (tokens.css)">
          <div className="swatch-grid">
            {COLOURS.map((name) => (
              <div key={name}>
                <div className="swatch" style={{ background: `var(${name})` }} />
                <div className="swatch-name">{name}</div>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Typography">
          <h1>Heading one, Fraunces</h1>
          <h2>Heading two</h2>
          <h3>Heading three</h3>
          <p>Body text in Figtree. Fares, itineraries and answers should read comfortably at this size on a phone.</p>
          {TEXT_SIZES.map((name) => <div key={name} style={{ fontSize: `var(${name})` }}>{name}</div>)}
          <p lang="ur" dir="rtl">یہ اردو متن کا نمونہ ہے۔ ہنزہ اور سکردو کے ٹورز۔</p>
        </Block>

        <Block title="Buttons">
          <div className="d-flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary">Primary</button>
            <button type="button" className="btn-accent">Accent (blush)</button>
            <button type="button" className="btn btn-outline-primary">Outline</button>
            <button type="button" className="btn btn-primary" disabled>Disabled</button>
          </div>
        </Block>

        <Block title="Section heading, activity cards, stats">
          <SectionHeading eyebrow="What we offer" title="Pick how you want to travel" subtitle="Every trip is planned around your group size." />
          <div className="row g-4 mb-5">
            {[["⛺", "Tent camping", "Sleep under the stars beside a glacier lake."],
              ["🥾", "Mountain hiking", "Day walks and multi-day treks with local guides."],
              ["🚵", "Mountain biking", "Ride quiet valley roads and mountain tracks."]].map(([icon, title, description]) => (
              <div className="col-12 col-md-4" key={title}><ActivityCard icon={icon} title={title} description={description} /></div>
            ))}
          </div>
          <div className="row g-4">
            <div className="col-6 col-md-3"><StatCounter value={3500} suffix="+" label="Happy travelers" /></div>
            <div className="col-6 col-md-3"><StatCounter value={420} label="Tours done" /></div>
            <div className="col-6 col-md-3"><StatCounter value={98} suffix="%" label="Positive reviews" /></div>
            <div className="col-6 col-md-3"><StatCounter value={9} label="Years of experience" /></div>
          </div>
        </Block>

        <Block title="Hero (compact version)">
          <div className="rounded-4 overflow-hidden">
            <HeroSection compact tag="Hunza, Gilgit-Baltistan" title="Walk where the mountains begin" subtitle="Small-group trips across northern Pakistan.">
              <button type="button" className="btn btn-primary">Explore packages</button>
              <button type="button" className="btn-accent">Get quote</button>
            </HeroSection>
          </div>
        </Block>

        <Block title="Loading, empty and error states">
          <LoadingState />
          <EmptyState message="No trips match these filters." />
          {showError
            ? <ErrorState message="We could not load the trips." onRetry={() => setShowError(false)} />
            : <button type="button" className="btn btn-outline-primary" onClick={() => setShowError(true)}>Show error again</button>}
        </Block>

        <Block title="Motion (all timings from tokens)">
          <div className="row g-4">
            <div className="col-12 col-md-4"><div className="motion-demo hover-card">Hover me: card lifts</div></div>
            <div className="col-12 col-md-4"><div className="motion-demo d-flex align-items-center gap-3"><div className="pulse-dot anim-pulse" />Pulse ring</div></div>
            <div className="col-12 col-md-4"><div className="motion-demo">Typing <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" /></div></div>
          </div>
        </Block>

        <Block title="Utilities check (pricing and i18n)">
          <p>Base 28,000 + shared 60,000, group of 4 = <strong>{formatPKR(calculatePricePerPerson(sampleTrip, 4))}</strong> (expected Rs. 43,000).
            Group of 10 = <strong>{formatPKR(calculatePricePerPerson(sampleTrip, 10))}</strong> (expected Rs. 34,000).</p>
          <p>t("nav.bookNow") = <strong>{t("nav.bookNow")}</strong></p>
        </Block>
      </div>
    </>
  );
}
