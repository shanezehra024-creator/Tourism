import { EmptyState } from "../components/common";
import "./admin.css";

// Simple table used by every manager page.
//
// columns: [{ key: "title", label: "Title" },
//           { key: "price", label: "Price", render: (row) => `Rs. ${row.basePricePerPerson}` }]
// rows:    array of objects from the API
// onEdit(row), onDelete(row): optional. The buttons only appear if you pass them.
export default function DataTable({ columns, rows, onEdit, onDelete, rowKey = "_id", emptyMessage = "Nothing here yet." }) {
  if (!rows || rows.length === 0) return <EmptyState message={emptyMessage} />;

  const hasActions = Boolean(onEdit || onDelete);

  function handleDelete(row) {
    if (window.confirm("Delete this item? This cannot be undone.")) onDelete(row);
  }

  return (
    <div className="admin-table-wrap table-responsive">
      <table className="table admin-table align-middle mb-0">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">{col.label}</th>
            ))}
            {hasActions && <th scope="col" className="text-end">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>
              ))}
              {hasActions && (
                <td className="text-end admin-row-actions">
                  {onEdit && (
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onEdit(row)}>
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(row)}>
                      Delete
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
