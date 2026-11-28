import { useCallback, useEffect, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/common";
import DataTable from "../../../admin/DataTable.jsx";
import { getTripRequests, updateRequestStatus } from "../bookingsApi.js";
import "../bookings.css";

const FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "contacted", label: "Contacted" },
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];

// Which buttons each status offers (approving takes seats, leaving "approved" gives them back)
const NEXT_STATUSES = {
  pending: ["contacted", "approved", "declined"],
  contacted: ["approved", "declined"],
  approved: ["declined"],
  declined: ["pending"],
};
const BUTTON_LABEL = { contacted: "Mark contacted", approved: "Approve", declined: "Decline", pending: "Reopen" };
const BUTTON_CLASS = { approved: "btn-success", declined: "btn-outline-danger", contacted: "btn-outline-secondary", pending: "btn-outline-secondary" };

const formatDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const formatRs = (n) => `Rs. ${Number(n).toLocaleString("en-US")}`;
const toWhatsApp = (phone) => {
  const digits = String(phone).replace(/\D/g, "");
  return digits.startsWith("0") ? "92" + digits.slice(1) : digits;
};

// Admin page /admin/requests (owner: Person 2)
export default function RequestsManagerPage() {
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (filter) => {
    setIsLoading(true);
    setLoadError("");
    try {
      setRows(await getTripRequests(filter));
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(status); }, [status, load]);

  async function changeStatus(row, newStatus) {
    if (row.status === "approved" && newStatus !== "approved" && !window.confirm("This releases the seats back to the departure. Continue?")) return;
    setActionError("");
    setBusyId(row._id);
    try {
      await updateRequestStatus(row._id, newStatus);
      await load(status);
    } catch (err) {
      setActionError(err.message); // e.g. "Not enough seats: 5 left, this request needs 6."
    } finally {
      setBusyId(null);
    }
  }

  const columns = [
    {
      key: "customer", label: "Customer",
      render: (row) => (
        <div>
          <strong>{row.customerName}</strong>
          <div className="small text-muted">{row.phone}{row.email ? ` · ${row.email}` : ""}</div>
          {row.notes && <div className="request-customer-notes" title={row.notes}>{row.notes}</div>}
        </div>
      ),
    },
    { key: "trip", label: "Trip", render: (row) => row.trip?.title || "General enquiry" },
    {
      key: "date", label: "Departure",
      render: (row) => row.departure
        ? <>{formatDate(row.departure.startDate)}<div className="small text-muted">{row.departure.seatsLeft} of {row.departure.totalSeats} seats left</div></>
        : "—",
    },
    { key: "groupSize", label: "People" },
    { key: "price", label: "Est. per person", render: (row) => (row.estimatedPricePerPerson ? formatRs(row.estimatedPricePerPerson) : "—") },
    { key: "status", label: "Status", render: (row) => <span className={`status-chip status-${row.status}`}>{row.status}</span> },
    { key: "createdAt", label: "Received", render: (row) => formatDate(row.createdAt) },
    {
      key: "actions", label: "Actions",
      render: (row) => (
        <div className="request-actions">
          {NEXT_STATUSES[row.status].map((next) => (
            <button key={next} type="button" className={`btn btn-sm ${BUTTON_CLASS[next]}`}
              disabled={busyId === row._id} onClick={() => changeStatus(row, next)}>
              {BUTTON_LABEL[next]}
            </button>
          ))}
          <a className="btn btn-sm btn-outline-secondary" target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/${toWhatsApp(row.phone)}`}>WhatsApp</a>
        </div>
      ),
    },
  ];

  return (
    <div>
      <h1 className="admin-page-title">Booking requests</h1>

      <div className="request-filters" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" onClick={() => setStatus(f.value)}
            className={`btn btn-sm ${status === f.value ? "btn-primary" : "btn-outline-secondary"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {actionError && <div className="admin-alert-error mb-3" role="alert">{actionError}</div>}

      {isLoading ? <LoadingState message="Loading requests..." />
        : loadError ? <ErrorState message={loadError} onRetry={() => load(status)} />
        : <DataTable columns={columns} rows={rows} emptyMessage="No requests here yet." />}
    </div>
  );
}
