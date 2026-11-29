import { useState } from "react";
import DataTable from "../../../admin/DataTable.jsx";
import ImageUploader from "../../../admin/ImageUploader.jsx";
import { LoadingState, ErrorState } from "../../../components/common";
import { useAsync } from "../../../hooks/useAsync";
import { REGIONS } from "../../../utils/constants";
import { resolveImageUrl } from "../../../services/uploadApi";
import { getAdminDestinations, saveDestination, deleteDestination } from "../tripsApi";
import "./tripsAdmin.css";

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const BLANK = { name: "", slug: "", region: "hunza", tagline: "", highlights: "", image: "" };

export default function DestinationsAdmin() {
  const { data, loading, error, reload } = useAsync(getAdminDestinations, []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState(null);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) });

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) return setNote({ type: "danger", text: "Please enter a name." });
    setSaving(true);
    try {
      await saveDestination({
        ...(form._id ? { _id: form._id } : {}),
        name: form.name, slug: form.slug, region: form.region, tagline: form.tagline, image: form.image,
        highlights: form.highlights.split("\n").map((s) => s.trim()).filter(Boolean),
      });
      setForm(null); setNote({ type: "success", text: "Destination saved." }); reload();
    } catch (err) { setNote({ type: "danger", text: err.message }); }
    setSaving(false);
  }
  async function remove(row) {
    try { await deleteDestination(row._id); setNote({ type: "success", text: "Destination deleted." }); reload(); }
    catch (err) { setNote({ type: "danger", text: err.message }); }
  }

  const columns = [
    { key: "image", label: "", render: (d) => (d.image ? <img className="tadmin-thumb" src={resolveImageUrl(d.image)} alt="" /> : <div className="tadmin-thumb" aria-hidden="true" />) },
    { key: "name", label: "Destination", render: (d) => <strong>{d.name}</strong> },
    { key: "region", label: "Region", render: (d) => cap(d.region) },
    { key: "tagline", label: "Tagline" },
  ];

  return (
    <div>
      <div className="tadmin-head">
        <h2 className="h4 m-0">Destinations</h2>
        {!form && <button type="button" className="btn btn-primary" onClick={() => { setNote(null); setForm({ ...BLANK }); }}>+ Add a destination</button>}
      </div>
      {note && <div className={`alert alert-${note.type}`} role="status">{note.text}</div>}
      {form && (
        <form className="tadmin-section" onSubmit={submit} noValidate>
          <h2>{form._id ? "Edit destination" : "New destination"}</h2>
          <div className="row g-3">
            <div className="col-12 col-md-5"><label className="form-label" htmlFor="ds-name">Name</label><input id="ds-name" className="form-control" maxLength={100} {...text("name")} /></div>
            <div className="col-6 col-md-3"><label className="form-label" htmlFor="ds-region">Region</label>
              <select id="ds-region" className="form-select" {...text("region")}>{REGIONS.map((r) => <option key={r} value={r}>{cap(r)}</option>)}</select></div>
            <div className="col-6 col-md-4"><label className="form-label" htmlFor="ds-slug">Web address (slug)</label><input id="ds-slug" className="form-control" placeholder="made from the name if empty" {...text("slug")} /></div>
            <div className="col-12"><label className="form-label" htmlFor="ds-tag">Tagline</label><input id="ds-tag" className="form-control" maxLength={200} {...text("tagline")} /></div>
            <div className="col-12 col-md-6"><label className="form-label" htmlFor="ds-high">Highlights (one per line, up to 3 show on the card)</label><textarea id="ds-high" className="form-control" rows={4} {...text("highlights")} /></div>
            <div className="col-12 col-md-6"><ImageUploader images={form.image ? [form.image] : []} onChange={(v) => set("image", v[v.length - 1] || "")} max={1} label="Photo" /></div>
          </div>
          <div className="tadmin-actions mt-3">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save destination"}</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="admin-panel">
          <DataTable columns={columns} rows={data} emptyMessage="No destinations yet." onDelete={remove}
            onEdit={(d) => { setNote(null); setForm({ _id: d._id, name: d.name, slug: d.slug || "", region: d.region, tagline: d.tagline || "", highlights: (d.highlights || []).join("\n"), image: d.image || "" }); }} />
        </div>
      )}
    </div>
  );
}
