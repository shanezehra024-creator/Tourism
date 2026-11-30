import { useCallback, useEffect, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/common";
import DataTable from "../../../admin/DataTable.jsx";
import ImageUploader from "../../../admin/ImageUploader.jsx";
import { resolveImageUrl } from "../../../services/uploadApi.js";
import { getTeam, saveTeamMember, deleteTeamMember } from "../contentApi.js";
import "../content.css";

const EMPTY = { name: "", role: "", bio: "", photo: "" };

// Admin page /admin/team (owner: Person 2). The people shown in "Meet the team" on the website.
export default function TeamEditorPage() {
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      setMembers(await getTeam());
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const open = (member) => { setMessage(""); setFormError(""); setForm(member); };

  async function handleSave(e) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) return setFormError("Enter the person's name.");
    setIsSaving(true);
    try {
      await saveTeamMember(form);
      setMessage(form._id ? "Team member updated." : "Team member added.");
      setForm(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(row) {
    setMessage("");
    try {
      await deleteTeamMember(row._id);
      setMessage("Team member removed.");
      await load();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  const columns = [
    {
      key: "photo", label: "Photo",
      render: (row) => row.photo
        ? <img className="team-thumb" src={resolveImageUrl(row.photo)} alt="" />
        : <span className="team-thumb team-photo-fallback d-inline-flex" aria-hidden="true">{row.name.charAt(0).toUpperCase()}</span>,
    },
    { key: "name", label: "Name" },
    { key: "role", label: "Role" },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="admin-page-title mb-0">Team</h1>
        {!form && <button type="button" className="btn btn-primary" onClick={() => open({ ...EMPTY })}>Add a team member</button>}
      </div>

      {message && <div className="mb-3 text-success" role="status">{message}</div>}

      {form && (
        <form className="admin-panel mb-4" onSubmit={handleSave} aria-label={form._id ? "Edit team member" : "Add team member"}>
          <h2 className="h5 mb-3">{form._id ? "Edit team member" : "New team member"}</h2>
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label htmlFor="tm-name" className="form-label">Name</label>
              <input id="tm-name" className="form-control" maxLength={100} value={form.name} onChange={set("name")} />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="tm-role" className="form-label">Role</label>
              <input id="tm-role" className="form-control" maxLength={100} value={form.role} onChange={set("role")} placeholder="e.g. Senior Mountain Guide" />
            </div>
            <div className="col-12">
              <label htmlFor="tm-bio" className="form-label">Short bio</label>
              <textarea id="tm-bio" className="form-control" rows={3} maxLength={500} value={form.bio} onChange={set("bio")} />
            </div>
            <div className="col-12">
              <ImageUploader label="Photo" max={1} images={form.photo ? [form.photo] : []}
                onChange={(images) => setForm((f) => ({ ...f, photo: images[0] || "" }))} />
            </div>
          </div>
          {formError && <div className="admin-alert-error mb-3" role="alert">{formError}</div>}
          <button type="submit" className="btn btn-primary me-2" disabled={isSaving}>{isSaving ? "Saving..." : "Save"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
        </form>
      )}

      {isLoading ? <LoadingState message="Loading the team..." />
        : loadError ? <ErrorState message={loadError} onRetry={load} />
        : <DataTable columns={columns} rows={members} emptyMessage="No team members yet." onEdit={(row) => open({ ...row })} onDelete={handleDelete} />}
    </div>
  );
}
