import { useEffect, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/common";
import { getNotice, saveNotice } from "../contentApi.js";
import "../content.css";

const MAX_LENGTH = 300;

// Admin page /admin/notice (owner: Person 2). The owner writes a road/weather notice once and
// it shows as a banner on every public page until it is switched off.
export default function NoticeEditorPage() {
  const [message, setMessage] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  async function load() {
    setIsLoading(true);
    setLoadError("");
    try {
      const notice = await getNotice();
      setMessage(notice.message || "");
      setIsActive(Boolean(notice.isActive));
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setIsLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError("");
    setSavedMessage("");
    if (isActive && !message.trim()) {
      setSaveError("Write a message before turning the notice on.");
      return;
    }
    setIsSaving(true);
    try {
      const saved = await saveNotice(message.trim(), isActive);
      setMessage(saved.message);
      setIsActive(saved.isActive);
      setSavedMessage(saved.isActive ? "Saved. The banner is now live on the website." : "Saved. The banner is switched off.");
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return <LoadingState message="Loading the notice..." />;
  if (loadError) return <ErrorState message={loadError} onRetry={load} />;

  return (
    <div>
      <h1 className="admin-page-title">Notice banner</h1>
      <div className="admin-panel">
        <p className="text-muted">
          Use this for road closures, weather warnings or special offers. It appears at the top of every page on your
          website until you turn it off.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="notice-message" className="form-label">Message</label>
          <textarea id="notice-message" className="form-control" rows={3} maxLength={MAX_LENGTH} value={message}
            onChange={(e) => setMessage(e.target.value)} placeholder="e.g. Babusar Top is closed today. Check with us before you travel." />
          <div className="small text-muted mt-1 mb-3">{message.length} / {MAX_LENGTH}</div>

          <div className="form-check form-switch mb-4">
            <input id="notice-active" className="form-check-input" type="checkbox" role="switch" checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="notice-active" className="form-check-label">Show this banner on the website</label>
          </div>

          {message.trim() && (
            <div className="mb-4">
              <div className="small text-muted mb-2">Preview</div>
              <div className="notice-preview">{message.trim()}</div>
            </div>
          )}

          {saveError && <div className="admin-alert-error mb-3" role="alert">{saveError}</div>}
          {savedMessage && <div className="mb-3 text-success" role="status">{savedMessage}</div>}

          <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? "Saving..." : "Save notice"}</button>
        </form>
      </div>
    </div>
  );
}
