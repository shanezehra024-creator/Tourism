import { useLang } from "../../hooks/useLang";

// Required props: title, subtitle, backgroundImage. Optional: tag (location chip), compact, children (buttons / search bar).
export default function HeroSection({ title, subtitle, backgroundImage, tag, compact = false, children }) {
  const { t } = useLang();
  return (
    <section className={`hero ${compact ? "is-compact" : ""}`}>
      <div
        className="hero-bg anim-hero-zoom"
        style={backgroundImage ? { backgroundImage: `url(${backgroundImage})` } : undefined}
        aria-hidden="true"
      />
      <div className="hero-scrim" aria-hidden="true" />
      <div className="container-site hero-content">
        {tag && <p className="hero-tag anim-fade-up">📍 {tag}</p>}
        <h1 className="hero-title anim-fade-up">{title}</h1>
        {subtitle && <p className="hero-subtitle anim-fade-up">{subtitle}</p>}
        {children && <div className="hero-actions anim-fade-up">{children}</div>}
      </div>
      {!compact && <div className="hero-scroll anim-scroll-bob" aria-hidden="true">{t("common.scroll")} ↓</div>}
    </section>
  );
}
