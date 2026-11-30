import { useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import "./admin.css";

// One entry per admin page. Add a line here when a new admin page exists.
const NAV_ITEMS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/requests", label: "Booking requests" },
  { to: "/admin/trips", label: "Trips" },
  { to: "/admin/departures", label: "Departures" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/content", label: "Destinations & gallery" },
  { to: "/admin/notice", label: "Notice banner" },
  { to: "/admin/knowledge", label: "FAQs" },
  { to: "/admin/team", label: "Team" },
  { to: "/admin/settings", label: "Settings" },
];

export default function AdminLayout() {
  const { user, logoutUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false); // sidebar on phones

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${isOpen ? " is-open" : ""}`}>
        <div className="admin-brand">Northern Trails</div>
        <nav className="admin-nav" aria-label="Admin menu">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) => `admin-nav-link${isActive ? " is-active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="admin-nav-link mt-auto">View website</Link>
      </aside>

      {isOpen && <div className="admin-backdrop" onClick={() => setIsOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="btn btn-outline-secondary d-lg-none"
            onClick={() => setIsOpen(true)}
            aria-label="Open menu"
          >
            Menu
          </button>
          <div className="admin-topbar-user ms-auto">
            <span className="admin-user-name">{user?.name}</span>
            <span className="admin-role-chip">{user?.role}</span>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={logoutUser}>
              Log out
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
