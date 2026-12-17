import { Link } from "react-router-dom";
import { useLang } from "../../hooks/useLang";

// All props are optional; the defaults are obviously fake placeholders (SHARED.md: real values live in Settings).
export default function Footer({
  brandName,
  phone = "+92 300 0000000",
  email = "hello@example.com",
  address,
  socials = {},
}) {
  const { t } = useLang();
  const brand = brandName || t("brand.name");
  const addr = address || t("footer.address");
  const links = Object.entries(socials).filter(([, url]) => url);
  return (
    <footer className="footer-main">
      <div className="container-site">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <h3>{brand}</h3>
            <p className="footer-blurb">{t("footer.blurb")}</p>
            {links.length > 0 && (
              <div className="footer-socials">
                {links.map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noopener noreferrer">{name}</a>
                ))}
              </div>
            )}
          </div>
          <div className="col-6 col-lg-2">
            <h3>{t("footer.explore")}</h3>
            <ul>
              <li><Link to="/about">{t("nav.about")}</Link></li>
              <li><Link to="/trips">{t("nav.packages")}</Link></li>
              <li><Link to="/gallery">{t("nav.gallery")}</Link></li>
              <li><Link to="/faq">{t("footer.faq")}</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-3">
            <h3>{t("footer.popular")}</h3>
            <ul>
              {["hunza", "skardu", "swat", "naran"].map((r) => (
                <li key={r}><Link to={`/trips?region=${r}`}>{t(`region.${r}`)}</Link></li>
              ))}
            </ul>
          </div>
          <div className="col-12 col-lg-3">
            <h3>{t("footer.contact")}</h3>
            <ul>
              <li>{phone}</li>
              <li>{email}</li>
              <li>{addr}</li>
            </ul>
          </div>
        </div>
        <p className="footer-bottom">© {new Date().getFullYear()} {brand}. {t("footer.rights")}</p>
      </div>
    </footer>
  );
}
