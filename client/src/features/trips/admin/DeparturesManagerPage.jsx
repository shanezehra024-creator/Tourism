import { useState } from "react";
import DataTable from "../../../admin/DataTable.jsx";
import { LoadingState, ErrorState } from "../../../components/common";
import { useAsync } from "../../../hooks/useAsync";
import { formatDate } from "../../../utils/format";
import { getAdminTrips, getAdminDepartures, saveDeparture, deleteDeparture } from "../tripsApi";
import "./tripsAdmin.css";

const dateInput = (iso) => (iso ? String(iso).slice(0, 10) : "");
const BLANK = { tripId: "", startDate: "", totalSeats: 12, status: "open" };

export default function DeparturesManagerPage() {
  const trips = useAsync(getAdminTrips, []);
  const departures = useAsync(getAdminDepartures, []);
  const [form, setForm] = useState(null); // null = hidden, otherwise the departure being added / edited
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState(null);
  const tripName = (id) => trips.data?.find((t) => t._id === id)?.title || "(deleted trip)";
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.tripId) return setNote({ type: "danger", text: "Please choose a trip." });
    if (!form.startDate) return setNote({ type: "danger", text: "Please choose a start date." });
    setSaving(true);
    try {
      await saveDeparture({ ...form, totalSeats: Number(form.totalSeats) });
      setForm(null); setNote({ type: "success", text: "Departure saved." }); departures.reload();
    } catch (err) { setNote({ type: "danger", text: err.message }); }
    setSaving(false);
  }
  async function remove(row) {
    try { await deleteDeparture(row._id); setNote({ type: "success", text: "Departure deleted." }); departures.reload(); }
    catch (err) { setNote({ type: "danger", text: err.message }); }
  }

  const columns = [
    { key: "trip", label: "Trip", render: (d) => <strong>{tripName(d.tripId)}</strong> },
    { key: "startDate", label: "Starts", render: (d) => formatDate(d.startDate) },
    { key: "seats", label: "Seats left", render: (d) => `${d.seatsLeft} of ${d.totalSeats}` },
    { key: "status", label: "Status", render: (d) => (
      <span className={`tadmin-badge ${d.status === "open" ? "is-good" : d.status === "full" ? "is-warn" : "is-bad"}`}>{d.status}</span>
    ) },
  ];

  return (
    <div>
      <div className="tadmin-head">
        <h1 className="admin-page-title">Departures</h1>
        {!form && <button type="button" className="btn btn-primary" onClick={() => { setNote(null); setForm({ ...BLANK }); }}>+ Add a date</button>}
      </div>
      {note && <div className={`alert alert-${note.type}`} role="status">{note.text}</div>}

      {form && (
        <form className="tadmin-section" onSubmit={submit} noValidate>
          <h2>{form._id ? "Edit departure" : "New departure"}</h2>
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="form-label" htmlFor="d-trip">Trip</label>
              <select id="d-trip" className="form-select" value={form.tripId} disabled={Boolean(form._id)} onChange={(e) => set("tripId", e.target.value)}>
                <option value="">Choose a trip…</option>
                {(trips.data || []).map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label" htmlFor="d-date">Start date</label>
              <input id="d-date" type="date" className="form-control" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label" htmlFor="d-seats">Total seats</label>
              <input id="d-seats" type="number" min="1" max="500" className="form-control" value={form.totalSeats} onChange={(e) => set("totalSeats", e.target.value)} />
            </div>
            <div className="col-12 col-md-2">
              <label className="form-label" htmlFor="d-status">Status</label>
              <select id="d-status" className="form-select" value={form.status === "closed" ? "closed" : "open"} onChange={(e) => set("status", e.target.value)}>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="col-12 tadmin-hint">
              Seats left go down automatically when you approve a booking request, and a date shows as Full when no seats are left. Closing a date hides it from visitors.
            </div>
          </div>
          <div className="tadmin-actions mt-3">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save date"}</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {(trips.loading || departures.loading) && <LoadingState />}
      {(trips.error || departures.error) && <ErrorState message={trips.error || departures.error} onRetry={() => { trips.reload(); departures.reload(); }} />}
      {departures.data && trips.data && (
        <div className="admin-panel">
          <DataTable
            columns={columns} rows={departures.data} emptyMessage="No dates yet. Add one so visitors can pick a departure."
            onEdit={(d) => { setNote(null); setForm({ _id: d._id, tripId: d.tripId, startDate: dateInput(d.startDate), totalSeats: d.totalSeats, status: d.status }); }}
            onDelete={remove}
          />
        </div>
      )}
    </div>
  );
}
