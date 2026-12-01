import { Link, useLocation } from "react-router-dom";
import { getStoredToken } from "../../../services/authApi.js";
import "../adminShortcut.css";

// A small link on every public page that leads to the owner dashboard.
// Logged in: a green "Dashboard" button. Logged out: a quiet "Owner login" link. Hidden inside the admin.
export default function AdminShortcut() {
  const isAdmin = useLocation().pathname.startsWith("/admin");
  if (isAdmin) return null;
  const isLoggedIn = Boolean(getStoredToken());
  return (
    <Link to="/admin" className={`admin-shortcut${isLoggedIn ? " is-logged-in" : ""}`}>
      {isLoggedIn ? "Dashboard" : "Owner login"}
    </Link>
  );
}
