// `icon` is an emoji string or a React node (no icon library is installed).
export default function ActivityCard({ title, description, icon }) {
  return (
    <article className="activity-card hover-card">
      {icon && <div className="activity-icon" aria-hidden="true">{icon}</div>}
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  );
}
