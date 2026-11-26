import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useLang } from "../../hooks/useLang";
import { NAV_REGIONS, TRIP_TYPES } from "../../utils/constants";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";

const HERO_PATHS = ["/"]; // pages that start with a full-screen hero: navbar is transparent there

const PACKAGE_LINKS = [
  { to: "/trips", labelKey: "nav.allTours" },
  ...TRIP_TYPES.map((type) => ({ to: `/trips?tripType=${type}`, labelKey: `type.${type}` })),
];
const DESTINATION_LINKS = NAV_REGIONS.map((region) => ({ to: `/trips?region=${region}`, labelKey: `region.${region}` }));

function Dropdown({ label, items }) {
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  const location = useLocation();
  useEffect(() => setOpen(false), [location.key]);

  const canHover = () => window.matchMedia("(hover: hover)").matches;
  return (
    <li
      className={`nav-dropdown ${open ? "is-open" : ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        className="nav-link-main"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(e) => { if (!(canHover() && e.detail > 0)) setOpen((o) => !o); }}
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      <ul className="nav-dropdown-menu">
        {items.map((item) => (
          <li key={item.to}><Link className="nav-link-main" to={item.to}>{t(item.labelKey)}</Link></li>
        ))}
      </ul>
    </li>
  );
}

export default function Navbar({ brandName = "Northern Trails" }) {
  const { t } = useLang();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMenuOpen(false), [location.key]);

  const solid = scrolled || menuOpen || !HERO_PATHS.includes(location.pathname);

  return (
    <header className={`navbar-main ${solid ? "is-scrolled" : ""}`}>
      <div className="container-site navbar-inner">
        <Link to="/" className="navbar-brand-main">{brandName}</Link>
        <button
          type="button"
          className="nav-toggle-btn"
          aria-label={t("nav.menu")}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
        </button>
        <nav id="main-nav" className={`nav-panel ${menuOpen ? "is-open" : ""}`} aria-label="Main">
          <ul className="nav-list">
            <li><NavLink end className="nav-link-main" to="/">{t("nav.home")}</NavLink></li>
            <li><NavLink className="nav-link-main" to="/about">{t("nav.about")}</NavLink></li>
            <Dropdown label={t("nav.packages")} items={PACKAGE_LINKS} />
            <Dropdown label={t("nav.destinations")} items={DESTINATION_LINKS} />
            <li><NavLink className="nav-link-main" to="/gallery">{t("nav.gallery")}</NavLink></li>
            <li><Link className="nav-link-main" to="/#reviews">{t("nav.reviews")}</Link></li>
            <li><NavLink className="nav-link-main" to="/contact">{t("nav.contact")}</NavLink></li>
          </ul>
          <div className="nav-tools">
            <LanguageToggle />
            <ThemeToggle />
            <Link className="btn-accent" to="/contact">{t("nav.bookNow")}</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
