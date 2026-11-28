import { useCallback, useEffect, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/common";
import DataTable from "../../../admin/DataTable.jsx";
import { getKnowledge, saveKnowledgeEntry, deleteKnowledgeEntry } from "../contentApi.js";
import "../content.css";

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "planning", label: "Planning" },
  { value: "booking", label: "Booking" },
  { value: "pricing", label: "Pricing" },
  { value: "safety", label: "Safety and weather" },
];
const EMPTY = { question: "", answer: "", category: "general", isActive: true };

// Admin page /admin/knowledge (owner: Person 2). These entries power the public FAQ page AND the chat.
export default function KnowledgeEditorPage() {
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(null); // null = form closed
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      setEntries(await getKnowledge());
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setField = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function handleSave(e) {
    e.preventDefault();
    setFormError("");
    if (!form.question.trim()) return setFormError("Write the question.");
    if (!form.answer.trim()) return setFormError("Write the answer.");
    setIsSaving(true);
    try {
      await saveKnowledgeEntry(form);
      setForm(null);
      setMessage(form._id ? "Question updated." : "Question added.");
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
      await deleteKnowledgeEntry(row._id);
      setMessage("Question deleted.");
      await load();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  const columns = [
    { key: "question", label: "Question", render: (row) => <div className="faq-question-cell">{row.question}</div> },
    { key: "category", label: "Topic", render: (row) => <span className="faq-chip">{row.category}</span> },
    { key: "isActive", label: "Shown", render: (row) => <span className={`faq-chip${row.isActive ? "" : " faq-chip-off"}`}>{row.isActive ? "Yes" : "Hidden"}</span> },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="admin-page-title mb-0">FAQs</h1>
        {!form && <button type="button" className="btn btn-primary" onClick={() => { setMessage(""); setFormError(""); setForm({ ...EMPTY }); }}>Add a question</button>}
      </div>
      <p className="text-muted">These questions appear on your FAQ page, and the chat assistant answers from them. Keep the answers short and accurate.</p>

      {message && <div className="mb-3 text-success" role="status">{message}</div>}

      {form && (
        <form className="admin-panel mb-4" onSubmit={handleSave} aria-label={form._id ? "Edit question" : "Add question"}>
          <h2 className="h5 mb-3">{form._id ? "Edit question" : "New question"}</h2>
          <label htmlFor="kb-question" className="form-label">Question</label>
          <input id="kb-question" className="form-control mb-3" maxLength={300} value={form.question} onChange={setField("question")} />
          <label htmlFor="kb-answer" className="form-label">Answer</label>
          <textarea id="kb-answer" className="form-control mb-3" rows={4} maxLength={2000} value={form.answer} onChange={setField("answer")} />
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label htmlFor="kb-category" className="form-label">Topic</label>
              <select id="kb-category" className="form-select" value={form.category} onChange={setField("category")}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6 d-flex align-items-end">
              <div className="form-check form-switch">
                <input id="kb-active" className="form-check-input" type="checkbox" role="switch" checked={form.isActive} onChange={setField("isActive")} />
                <label htmlFor="kb-active" className="form-check-label">Show on the website and in the chat</label>
              </div>
            </div>
          </div>
          {formError && <div className="admin-alert-error mb-3" role="alert">{formError}</div>}
          <button type="submit" className="btn btn-primary me-2" disabled={isSaving}>{isSaving ? "Saving..." : "Save"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
        </form>
      )}

      {isLoading ? <LoadingState message="Loading questions..." />
        : loadError ? <ErrorState message={loadError} onRetry={load} />
        : <DataTable columns={columns} rows={entries} emptyMessage="No questions yet. Add the first one." onEdit={(row) => { setMessage(""); setFormError(""); setForm({ ...row }); }} onDelete={handleDelete} />}
    </div>
  );
}
