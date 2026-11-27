// Placeholder shown until a real admin page replaces it in AdminRoutes.jsx
export default function ComingSoonPage({ title, owner }) {
  return (
    <div>
      <h1 className="admin-page-title">{title}</h1>
      <div className="admin-panel">
        <p className="mb-0 text-muted">
          This screen is not built yet{owner ? ` (${owner})` : ""}. It will appear here.
        </p>
      </div>
    </div>
  );
}
