import "./admin.css";

// A number with a label, used on the dashboard overview.
// <StatCard label="New requests" value={12} />   optional: hint="this week"
export default function StatCard({ label, value, hint }) {
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-label">{label}</div>
      <div className="admin-stat-value">{value}</div>
      {hint && <div className="admin-stat-hint">{hint}</div>}
    </div>
  );
}
