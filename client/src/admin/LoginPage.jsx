import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import "./admin.css";

export default function LoginPage() {
  const { user, loginUser } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // After login, go back to the page they were trying to open (or the overview)
  const goTo = location.state?.from?.pathname || "/admin";
  if (user) return <Navigate to={goTo} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setIsSubmitting(true);
    try {
      await loginUser(email.trim(), password);
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <h1 className="admin-login-title">Northern Trails</h1>
        <p className="text-muted mb-4">Sign in to manage trips, bookings and content.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="admin-email" className="form-label">Email</label>
          <input
            id="admin-email"
            type="email"
            className="form-control mb-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
          />

          <label htmlFor="admin-password" className="form-label">Password</label>
          <input
            id="admin-password"
            type="password"
            className="form-control mb-3"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          {error && <div className="admin-alert-error mb-3" role="alert">{error}</div>}

          <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {import.meta.env.DEV && (
          <p className="admin-login-hint">Demo login: admin@northerntrails.pk / admin123</p>
        )}
      </div>
    </div>
  );
}
