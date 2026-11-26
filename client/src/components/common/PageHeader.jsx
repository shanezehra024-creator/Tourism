// Top band for inner pages (Trips list, Gallery, About...). The navbar is solid on these pages.
export default function PageHeader({ title, subtitle }) {
  return (
    <header className="page-header">
      <div className="container-site">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </header>
  );
}
