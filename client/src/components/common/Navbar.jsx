import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useLang } from "../../hooks/useLang";
import { NAV_REGIONS, TRIP_TYPES } from "../../utils/constants";
import "../../styles/layout.css";
import SeatsTicker from "../../features/trips/components/SeatsTicker";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";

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

// The menu links, used in the bar on laptops and in the side panel on phones.
function MenuItems() {
  const { t } = useLang();
  return (
    <ul className="nav-list">
      <li><NavLink end className="nav-link-main" to="/">{t("nav.home")}</NavLink></li>
      <li><NavLink className="nav-link-main" to="/about">{t("nav.about")}</NavLink></li>
      <Dropdown label={t("nav.packages")} items={PACKAGE_LINKS} />
      <Dropdown label={t("nav.destinations")} items={DESTINATION_LINKS} />
      <li><NavLink className="nav-link-main" to="/gallery">{t("nav.gallery")}</NavLink></li>
      <li><Link className="nav-link-main" to="/#reviews">{t("nav.reviews")}</Link></li>
      <li><NavLink className="nav-link-main" to="/contact">{t("nav.contact")}</NavLink></li>
    </ul>
  );
}

function Tools() {
  const { t } = useLang();
  return (
    <div className="nav-tools">
      <LanguageToggle />
      <ThemeToggle />
      <Link className="btn btn-primary" to="/contact">{t("nav.bookNow")}</Link>
    </div>
  );
}

export default function Navbar({ brandName }) {
  const { t } = useLang();
  const brand = brandName || t("brand.name");
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuOpenRef = useRef(false);
  const toggleRef = useRef(null);
  const closeRef = useRef(null);
  menuOpenRef.current = menuOpen;

  // The bar slides away when you scroll down and comes back when you scroll up (or are near the top).
  useEffect(() => {
    let lastY = window.scrollY;
    let waiting = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      if (y < 80) setHidden(false);
      else if (y > lastY + 4 && !menuOpenRef.current) setHidden(true);   // scrolling down
      else if (y < lastY - 4) setHidden(false);                           // scrolling up
      lastY = y;
      waiting = false;
    };
    const onScroll = () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setMenuOpen(false); setHidden(false); }, [location.key]);
  // lets sticky bars on a page (like the trip section links) move up into the freed space
  useEffect(() => { document.documentElement.dataset.navHidden = hidden ? "true" : "false"; }, [hidden]);

  // Side panel on phones: Escape closes it, the page behind does not scroll, focus goes in and comes back out.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    const onResize = () => { if (window.innerWidth >= 992) setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const toggle = toggleRef.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = "";
      toggle?.focus();
    };
  }, [menuOpen]);

  return (
    <>
      <header className={`navbar-main ${scrolled ? "is-scrolled" : ""} ${hidden ? "is-hidden" : ""}`} onFocusCapture={() => setHidden(false)}>
        <SeatsTicker />
        <div className="navbar-pill">
          <div className="navbar-inner">
            <Link to="/" className="navbar-brand-main">{brand}</Link>
            <button
              ref={toggleRef}
              type="button"
              className="nav-toggle-btn"
              aria-label={t("nav.menu")}
              aria-expanded={menuOpen}
              aria-controls="nav-drawer"
              onClick={() => setMenuOpen(true)}
            >
              <span aria-hidden="true">☰</span>
            </button>
            <nav className="nav-panel" aria-label={t("nav.main")}>
              <MenuItems />
              <Tools />
            </nav>
          </div>
        </div>
      </header>

      {menuOpen && createPortal(
        <div className="nav-drawer-root">
          <div className="nav-backdrop" onClick={() => setMenuOpen(false)} />
          <aside id="nav-drawer" className="nav-drawer" role="dialog" aria-modal="true" aria-label={t("nav.menu")}>
            <div className="nav-drawer-head">
              <span className="navbar-brand-main">{brand}</span>
              <button ref={closeRef} type="button" className="icon-btn" aria-label={t("nav.close")} onClick={() => setMenuOpen(false)}>
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <MenuItems />
            <Tools />
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}
