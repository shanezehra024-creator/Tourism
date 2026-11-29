import { useState } from "react";
import DataTable from "../../../admin/DataTable.jsx";
import ImageUploader from "../../../admin/ImageUploader.jsx";
import { LoadingState, ErrorState } from "../../../components/common";
import { useAsync } from "../../../hooks/useAsync";
import { REGIONS } from "../../../utils/constants";
import { resolveImageUrl } from "../../../services/uploadApi";
import { getAdminGallery, saveGalleryImage, deleteGalleryImage } from "../tripsApi";
import "./tripsAdmin.css";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export default function GalleryAdmin() {
  const { data, loading, error, reload } = useAsync(getAdminGallery, []);
  const [edit, setEdit] = useState(null); // photo being edited
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState(null);

  // The uploader is used only to pick files: every new photo becomes its own gallery entry.
  async function addPhotos(urls) {
    try {
      for (const url of urls) await saveGalleryImage({ url, caption: "", region: "", isActive: true });
      setNote({ type: "success", text: `${urls.length} photo${urls.length === 1 ? "" : "s"} added. Add captions below if you like.` });
      reload();
    } catch (err) { setNote({ type: "danger", text: err.message }); }
  }
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveGalleryImage({ _id: edit._id, caption: edit.caption, region: edit.region, isActive: edit.isActive });
      setEdit(null); setNote({ type: "success", text: "Photo saved." }); reload();
    } catch (err) { setNote({ type: "danger", text: err.message }); }
    setSaving(false);
  }
  async function remove(row) {
    try { await deleteGalleryImage(row._id); setNote({ type: "success", text: "Photo deleted." }); reload(); }
    catch (err) { setNote({ type: "danger", text: err.message }); }
  }

  const columns = [
    { key: "url", label: "Photo", render: (g) => <img className="tadmin-thumb" src={resolveImageUrl(g.url)} alt={g.caption || ""} /> },
    { key: "caption", label: "Caption", render: (g) => g.caption || <span className="tadmin-hint">No caption</span> },
    { key: "region", label: "Region", render: (g) => cap(g.region) || "—" },
    { key: "isActive", label: "Status", render: (g) => <span className={`tadmin-badge ${g.isActive ? "is-good" : "is-warn"}`}>{g.isActive ? "Shown" : "Hidden"}</span> },
  ];

  return (
    <div>
      <div className="tadmin-head"><h2 className="h4 m-0">Gallery</h2></div>
      {note && <div className={`alert alert-${note.type}`} role="status">{note.text}</div>}
      <section className="tadmin-section">
        <ImageUploader images={[]} onChange={addPhotos} max={6} label="Add photos to the gallery" />
      </section>
      {edit && (
        <form className="tadmin-section" onSubmit={submit}>
          <h2>Edit photo</h2>
          <div className="row g-3">
            <div className="col-12 col-md-6"><label className="form-label" htmlFor="g-cap">Caption</label>
              <input id="g-cap" className="form-control" maxLength={200} value={edit.caption} onChange={(e) => setEdit({ ...edit, caption: e.target.value })} /></div>
            <div className="col-6 col-md-3"><label className="form-label" htmlFor="g-reg">Region</label>
              <select id="g-reg" className="form-select" value={edit.region} onChange={(e) => setEdit({ ...edit, region: e.target.value })}>
                <option value="">None</option>{REGIONS.map((r) => <option key={r} value={r}>{cap(r)}</option>)}</select></div>
            <div className="col-6 col-md-3 d-flex align-items-end"><div className="form-check mb-2">
              <input id="g-act" type="checkbox" className="form-check-input" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />
              <label className="form-check-label" htmlFor="g-act">Shown on the website</label></div></div>
          </div>
          <div className="tadmin-actions mt-3">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save photo"}</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </form>
      )}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="admin-panel">
          <DataTable columns={columns} rows={data} emptyMessage="No photos yet. Add some above." onDelete={remove}
            onEdit={(g) => { setNote(null); setEdit({ _id: g._id, caption: g.caption || "", region: g.region || "", isActive: g.isActive !== false }); }} />
        </div>
      )}
    </div>
  );
}
