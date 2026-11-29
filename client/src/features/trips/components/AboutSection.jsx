import { SectionHeading } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import "../trips.css";

// props: stats (optional { happyTravelers }) for the floating badge. Put a photo at public/images/about-1.jpg.
export default function AboutSection({ stats }) {
  const { t } = useLang();
  const pillars = [["🛡️", "about.safety"], ["⚖️", "about.prices"], ["🧭", "about.guides"]];
  return (
    <div className="row g-5 align-items-center">
      <div className="col-12 col-lg-5">
        <div className="about-media">
          <div className="about-img" style={{ backgroundImage: "url(/images/about-1.jpg), var(--gradient-slide-2)" }} role="img" aria-label={t("about.eyebrow")} />
          {stats?.happyTravelers > 0 && (
            <div className="about-badge">
              <strong>{Number(stats.happyTravelers).toLocaleString("en-US")}+</strong>
              <span>{t("about.badge")}</span>
            </div>
          )}
        </div>
      </div>
      <div className="col-12 col-lg-7">
        <SectionHeading eyebrow={t("about.eyebrow")} title={t("about.title")} />
        <p>{t("about.p1")}</p>
        <p className="mb-4">{t("about.p2")}</p>
        {pillars.map(([icon, key]) => (
          <div className="pillar" key={key}>
            <span className="pillar-icon" aria-hidden="true">{icon}</span>
            <div><h3>{t(key)}</h3><p>{t(`${key}.d`)}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
