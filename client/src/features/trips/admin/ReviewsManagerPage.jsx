import { useState } from "react";
import DataTable from "../../../admin/DataTable.jsx";
import { LoadingState, ErrorState } from "../../../components/common";
import { useAsync } from "../../../hooks/useAsync";
import { formatDate } from "../../../utils/format";
import { getAdminTrips, getAdminReviews, approveReview, deleteReview } from "../tripsApi";
import "./tripsAdmin.css";

const TABS = [["pending", "Waiting for approval"], ["approved", "Approved"], ["", "All"]];

export default function ReviewsManagerPage() {
  const [status, setStatus] = useState("pending");
  const trips = useAsync(getAdminTrips, []);
  const reviews = useAsync(() => getAdminReviews(status), [status]);
  const [note, setNote] = useState(null);
  const tripName = (id) => (id ? trips.data?.find((t) => t._id === id)?.title || "(deleted trip)" : "General review");

  async function act(fn, okText) {
    try { await fn(); setNote({ type: "success", text: okText }); reviews.reload(); }
    catch (err) { setNote({ type: "danger", text: err.message }); }
  }

  const columns = [
    { key: "rating", label: "Rating", render: (r) => <span className="tadmin-stars" role="img" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> },
    { key: "review", label: "Review", render: (r) => (<><div>{r.comment}</div><div className="tadmin-hint">{r.authorName}{r.authorRole ? ` · ${r.authorRole}` : ""} · {formatDate(r.createdAt)}</div></>) },
    { key: "trip", label: "About", render: (r) => tripName(r.tripId) },
    { key: "status", label: "Status", render: (r) => <span className={`tadmin-badge ${r.isApproved ? "is-good" : "is-warn"}`}>{r.isApproved ? "Approved" : "Pending"}</span> },
    { key: "actions", label: "Actions", render: (r) => (
      <div className="tadmin-actions">
        {r.isApproved
          ? <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => act(() => approveReview(r._id, false), "Review hidden from the website.")}>Hide</button>
          : <button type="button" className="btn btn-sm btn-primary" onClick={() => act(() => approveReview(r._id, true), "Review approved. It now shows on the website.")}>Approve</button>}
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => { if (window.confirm("Delete this review? This cannot be undone.")) act(() => deleteReview(r._id), "Review deleted."); }}>Delete</button>
      </div>
    ) },
  ];

  return (
    <div>
      <div className="tadmin-head"><h1 className="admin-page-title">Reviews</h1></div>
      <div className="tadmin-tabs" role="tablist" aria-label="Review filter">
        {TABS.map(([value, label]) => (
          <button key={label} type="button" role="tab" aria-selected={status === value} className={`btn btn-sm ${status === value ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => { setNote(null); setStatus(value); }}>{label}</button>
        ))}
      </div>
      {note && <div className={`alert alert-${note.type}`} role="status">{note.text}</div>}
      {reviews.loading && <LoadingState />}
      {reviews.error && <ErrorState message={reviews.error} onRetry={reviews.reload} />}
      {reviews.data && (
        <div className="admin-panel">
          <DataTable columns={columns} rows={reviews.data} emptyMessage={status === "pending" ? "No reviews are waiting for approval." : "No reviews here yet."} />
        </div>
      )}
    </div>
  );
}
