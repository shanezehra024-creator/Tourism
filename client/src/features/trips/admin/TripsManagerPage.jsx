import { useState } from "react";
import DataTable from "../../../admin/DataTable.jsx";
import { LoadingState, ErrorState } from "../../../components/common";
import { useAsync } from "../../../hooks/useAsync";
import { formatPKR } from "../../../utils/format";
import { resolveImageUrl } from "../../../services/uploadApi";
import { getAdminTrips, deleteTrip } from "../tripsApi";
import TripForm from "./TripForm.jsx";
import "./tripsAdmin.css";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export default function TripsManagerPage() {
  const { data: trips, loading, error, reload } = useAsync(getAdminTrips, []);
  const [editing, setEditing] = useState(null); // null = the list, {} = new trip, a trip = editing it
  const [note, setNote] = useState(null);       // { type: "success" | "danger", text }

  async function remove(row) {
    try { await deleteTrip(row._id); setNote({ type: "success", text: `"${row.title}" was deleted.` }); reload(); }
    catch (err) { setNote({ type: "danger", text: err.message }); }
  }

  if (editing) {
    return (
      <TripForm
        trip={editing._id ? editing : null}
        onCancel={() => setEditing(null)}
        onSaved={() => { setEditing(null); setNote({ type: "success", text: "Trip saved." }); reload(); }}
      />
    );
  }

  const columns = [
    { key: "cover", label: "", render: (t) => (t.images?.[0] ? <img className="tadmin-thumb" src={resolveImageUrl(t.images[0])} alt="" /> : <div className="tadmin-thumb" aria-hidden="true" />) },
    { key: "title", label: "Trip", render: (t) => <strong>{t.title}</strong> },
    { key: "region", label: "Region", render: (t) => cap(t.region) },
    { key: "tripType", label: "Type", render: (t) => cap(t.tripType) },
    { key: "durationDays", label: "Days" },
    { key: "fromPrice", label: "From", render: (t) => formatPKR(t.fromPrice) },
    { key: "status", label: "Status", render: (t) => (
      <>
        <span className={`tadmin-badge ${t.isActive ? "is-good" : "is-warn"}`}>{t.isActive ? "Active" : "Hidden"}</span>{" "}
        {t.isFeatured && <span className="tadmin-badge">Featured</span>}
      </>
    ) },
  ];

  return (
    <div>
      <div className="tadmin-head">
        <h1 className="admin-page-title">Trips</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>+ Add a trip</button>
      </div>
      {note && <div className={`alert alert-${note.type}`} role="status">{note.text}</div>}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {trips && (
        <div className="admin-panel">
          <DataTable columns={columns} rows={trips} onEdit={setEditing} onDelete={remove} emptyMessage="No trips yet. Add your first one." />
        </div>
      )}
    </div>
  );
}
