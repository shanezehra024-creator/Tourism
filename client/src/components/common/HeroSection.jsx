import { useLang } from "../../hooks/useLang";
import { useSlideshow } from "../../hooks/useSlideshow";

// Contract props (SHARED.md): title, subtitle, backgroundImage.
// Optional extras: tag, compact, children (buttons),
//   slides = [{ id, image, place, region, description }]  -> photo slideshow with changing captions
//   dock   = a node shown at the bottom of the hero (the search bar)
export default function HeroSection({ title, subtitle, backgroundImage, tag, compact = false, slides, dock, children }) {
  const { t } = useLang();
  const hasSlides = Array.isArray(slides) && slides.length > 0;
  const { index, goTo } = useSlideshow(hasSlides ? slides.length : 0);

  return (
    <section className={`hero ${compact ? "is-compact" : ""} ${hasSlides ? "is-slides" : ""}`}>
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
                key={s.id || i}
                type="button"
                className={`hero-dot ${i === index ? "is-active" : ""}`}
                aria-label={`${t("hero.slide")} ${i + 1}: ${s.place}`}
                aria-current={i === index}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        )}
      </div>

      {dock && <div className="hero-dock-wrap">{dock}</div>}
      {!compact && !hasSlides && <div className="hero-scroll anim-scroll-bob" aria-hidden="true">{t("common.scroll")} ↓</div>}
    </section>
  );
}
