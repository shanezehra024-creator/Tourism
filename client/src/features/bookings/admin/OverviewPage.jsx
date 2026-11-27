import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorState, LoadingState } from "../../../components/common";
import StatCard from "../../../admin/StatCard.jsx";
import { getStats } from "../bookingsApi.js";
import "../bookings.css";

// Admin page /admin (owner: Person 2)
export default function OverviewPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setStats(await getStats());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return <LoadingState message="Loading your numbers..." />;

  return (
    <div>
      <h1 className="admin-page-title">Overview</h1>

      {stats.newRequests > 0 && (
        <div className="admin-panel mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <span>You have <strong>{stats.newRequests}</strong> new request{stats.newRequests === 1 ? "" : "s"} waiting.</span>
          <Link to="/admin/requests" className="btn btn-primary btn-sm">Review requests</Link>
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-4"><StatCard label="New requests" value={stats.newRequests} hint="waiting for a reply" /></div>
        <div className="col-6 col-lg-4"><StatCard label="Approved requests" value={stats.approvedRequests} /></div>
        <div className="col-6 col-lg-4"><StatCard label="Total requests" value={stats.totalRequests} /></div>
        <div className="col-6 col-lg-4"><StatCard label="Seats sold" value={stats.seatsSold} hint="upcoming departures" /></div>
        <div className="col-6 col-lg-4"><StatCard label="Seats still free" value={stats.seatsLeft} hint="upcoming departures" /></div>
        <div className="col-6 col-lg-4"><StatCard label="Reviews to approve" value={stats.pendingReviews} /></div>
      </div>

      <div className="admin-panel">
        <h2 className="h5 mb-3">Most requested trips</h2>
        {stats.topTrips.length === 0 ? (
          <p className="text-muted mb-0">No requests yet.</p>
        ) : (
          <ol className="mb-0">
            {stats.topTrips.map((t) => (
              <li key={t.tripId}>{t.title} <span className="text-muted">({t.requests} request{t.requests === 1 ? "" : "s"})</span></li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
