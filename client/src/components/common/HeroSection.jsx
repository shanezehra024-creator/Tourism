import { useEffect, useState } from "react";
import { useLang } from "../../hooks/useLang";
import { useSlideshow } from "../../hooks/useSlideshow";
import SummitRidges from "./SummitRidges";

// Contract props (SHARED.md): title, subtitle, backgroundImage.
// Optional extras: tag (location chip), compact, children (buttons),
//   slides   = [{ id, image, place, region, description }]  -> photo slideshow with changing captions
//   interval = milliseconds each photo stays (default 5000)
//   dock     = a node shown at the bottom of the hero (the search bar)
// The slideshow pauses while the visitor hovers or focuses inside the hero, and has its own pause button.
export default function HeroSection({ title, subtitle, backgroundImage, tag, compact = false, slides, dock, interval = 5000, children }) {
  const { t } = useLang();
  const hasSlides = Array.isArray(slides) && slides.length > 0;
  const [userPaused, setUserPaused] = useState(false);
  const [engaged, setEngaged] = useState(false); // mouse over or focus inside the hero
  const paused = userPaused || engaged;
  const { index, goTo } = useSlideshow(hasSlides ? slides.length : 0, interval, paused);

  // Restart the dot's progress bar together with the timer whenever playback resumes.
  const [runId, setRunId] = useState(0);
  useEffect(() => { if (!paused) setRunId((r) => r + 1); }, [paused]);

  const slideProps = hasSlides
    ? {
        style: { "--slide-interval": `${interval}ms` },
        onMouseEnter: () => setEngaged(true),
        onMouseLeave: () => setEngaged(false),
        onFocus: () => setEngaged(true),
        onBlur: () => setEngaged(false),
      }
    : {};

  return (
    <section className={`hero ${compact ? "is-compact" : ""} ${hasSlides ? "is-slides" : ""} ${paused ? "is-paused" : ""}`} {...slideProps}>
      {hasSlides ? (
        <div className="hero-slides" aria-hidden="true">
          {slides.map((s, i) => (
            <div
              key={s.id || i}
              className={`hero-slide anim-hero-zoom ${i === index ? "is-active" : ""}`}
              style={{ backgroundImage: `url(${s.image}), var(--gradient-slide-${(i % 4) + 1})` }}
            />
          ))}
        </div>
      ) : (
        <div
          className="hero-bg anim-hero-zoom"
          style={{ backgroundImage: backgroundImage ? `url(${backgroundImage}), var(--gradient-slide-1)` : "var(--gradient-slide-1)" }}
          aria-hidden="true"
        />
      )}
      <div className="hero-scrim" aria-hidden="true" />
      <SummitRidges />

      <div className="container-site hero-content">
        {hasSlides ? (
          <>
            <h1 className="visually-hidden">{title}</h1>
            <div className="hero-caps">
              {slides.map((s, i) => (
                <div key={s.id || i} className={`hero-cap ${i === index ? "is-active" : ""}`} aria-hidden={i !== index}>
                  <p className="hero-place">{s.place}</p>
                  {s.description && <p className="hero-subtitle">{s.description}</p>}
                  {s.region && <p className="hero-where">{s.region}</p>}
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {tag && <p className="hero-tag anim-fade-up">📍 {tag}</p>}
            <h1 className="hero-title anim-fade-up">{title}</h1>
            {subtitle && <p className="hero-subtitle anim-fade-up">{subtitle}</p>}
          </>
        )}
        {children && <div className="hero-actions anim-fade-up">{children}</div>}
        {hasSlides && slides.length > 1 && (
          <div className="hero-dots">
            {slides.map((s, i) => (
              <button
                key={`${s.id || i}-${runId}`}
                type="button"
                className={`hero-dot ${i === index ? "is-active" : ""}`}
                aria-label={`${t("hero.slide")} ${i + 1}: ${s.place}`}
                aria-current={i === index}
                onClick={() => goTo(i)}
              />
            ))}
            <button
              type="button"
              className="hero-pause"
              aria-pressed={userPaused}
              aria-label={userPaused ? t("hero.play") : t("hero.pause")}
              onClick={() => setUserPaused((p) => !p)}
            >
              {userPaused ? (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z" fill="currentColor" /></svg>
              )}
            </button>
          </div>
        )}
      </div>

      {dock && <div className="hero-dock-wrap">{dock}</div>}
      {!compact && !hasSlides && <div className="hero-scroll anim-scroll-bob" aria-hidden="true">{t("common.scroll")} ↓</div>}
    </section>
  );
}
