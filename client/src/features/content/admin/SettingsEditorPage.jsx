import { useEffect, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/common";
import { getSettings, saveSettings } from "../contentApi.js";
import { clearSettingsCache } from "../useSettings.js";
import "../content.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/;
const STAT_FIELDS = [
  { key: "happyTravelers", label: "Happy travelers" },
  { key: "toursDone", label: "Tours completed" },
  { key: "positivePercent", label: "Positive reviews (%)" },
  { key: "yearsExperience", label: "Years of experience" },
];

// "0300 1234567" or "+92 300 1234567" -> "923001234567" (what WhatsApp links need)
const toWhatsAppDigits = (value) => {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("0") ? "92" + digits.slice(1) : digits;
};

const fromServer = (s) => ({
  businessName: s.businessName || "", tagline: s.tagline || "", phone: s.phone || "", whatsapp: s.whatsapp || "",
  email: s.email || "", address: s.address || "",
  instagram: s.socials?.instagram || "", facebook: s.socials?.facebook || "", tiktok: s.socials?.tiktok || "",
  stats: Object.fromEntries(STAT_FIELDS.map(({ key }) => [key, String(s.stats?.[key] ?? 0)])),
});

// Admin page /admin/settings (owner: Person 2)
export default function SettingsEditorPage() {
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  async function load() {
    setLoadError("");
    try {
      setForm(fromServer(await getSettings()));
    } catch (err) {
      setLoadError(err.message);
    }
  }
  useEffect(() => { load(); }, []);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setStat = (key) => (e) => setForm((f) => ({ ...f, stats: { ...f.stats, [key]: e.target.value } }));

  function validate(f) {
    const found = {};
    if (!f.businessName.trim()) found.businessName = "Enter your business name.";
    if (f.whatsapp && !/^[0-9]{10,15}$/.test(f.whatsapp)) found.whatsapp = "Use digits only with the country code, like 923001234567.";
    if (f.email.trim() && !EMAIL_RE.test(f.email.trim())) found.email = "Enter a valid email address.";
    for (const key of ["instagram", "facebook", "tiktok"]) {
      if (f[key].trim() && !URL_RE.test(f[key].trim())) found[key] = "The link must start with http:// or https://";
    }
    for (const { key } of STAT_FIELDS) {
      const n = Number(f.stats[key]);
      if (f.stats[key] === "" || !Number.isInteger(n) || n < 0) found[key] = "Enter a whole number.";
    }
    if (!found.positivePercent && Number(f.stats.positivePercent) > 100) found.positivePercent = "A percentage cannot be more than 100.";
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError("");
    setSavedMessage("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setIsSaving(true);
    try {
      const saved = await saveSettings({
        businessName: form.businessName, tagline: form.tagline, phone: form.phone, whatsapp: form.whatsapp,
        email: form.email, address: form.address,
        socials: { instagram: form.instagram, facebook: form.facebook, tiktok: form.tiktok },
        stats: Object.fromEntries(STAT_FIELDS.map(({ key }) => [key, Number(form.stats[key])])),
      });
      clearSettingsCache();
      setForm(fromServer(saved));
      setSavedMessage("Saved. Your website will show the new details.");
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!form) return <LoadingState message="Loading your settings..." />;

  const cls = (field) => `form-control${errors[field] ? " is-invalid" : ""}`;
  const feedback = (field) => errors[field] && <div className="invalid-feedback">{errors[field]}</div>;

  return (
    <div>
      <h1 className="admin-page-title">Settings</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="admin-panel mb-4">
          <h2 className="settings-section-title">Your business</h2>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="s-name" className="form-label">Business name</label>
              <input id="s-name" className={cls("businessName")} value={form.businessName} onChange={set("businessName")} maxLength={100} />
              {feedback("businessName")}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="s-tagline" className="form-label">Tagline</label>
              <input id="s-tagline" className="form-control" value={form.tagline} onChange={set("tagline")} maxLength={200} />
            </div>
          </div>
        </div>

        <div className="admin-panel mb-4">
          <h2 className="settings-section-title">How customers reach you</h2>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="s-phone" className="form-label">Phone</label>
              <input id="s-phone" className="form-control" value={form.phone} onChange={set("phone")} placeholder="+92 300 1234567" />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="s-whatsapp" className="form-label">WhatsApp number</label>
              <input id="s-whatsapp" className={cls("whatsapp")} value={form.whatsapp} onChange={set("whatsapp")}
                onBlur={() => setForm((f) => ({ ...f, whatsapp: toWhatsAppDigits(f.whatsapp) }))} placeholder="0300 1234567" />
              <div className="form-text">We tidy it into the format WhatsApp needs (digits only, with 92 at the start).</div>
              {feedback("whatsapp")}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="s-email" className="form-label">Email</label>
              <input id="s-email" type="email" className={cls("email")} value={form.email} onChange={set("email")} />
              {feedback("email")}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="s-address" className="form-label">Office address</label>
              <input id="s-address" className="form-control" value={form.address} onChange={set("address")} maxLength={200} />
            </div>
          </div>
        </div>

        <div className="admin-panel mb-4">
          <h2 className="settings-section-title">Social media links</h2>
          <div className="row g-3">
            {["instagram", "facebook", "tiktok"].map((key) => (
              <div className="col-12 col-md-4" key={key}>
                <label htmlFor={`s-${key}`} className="form-label settings-capitalize">{key}</label>
                <input id={`s-${key}`} className={cls(key)} value={form[key]} onChange={set(key)} placeholder="https://..." />
                {feedback(key)}
              </div>
            ))}
          </div>
        </div>

        <div className="admin-panel mb-4">
          <h2 className="settings-section-title">Numbers shown on your home page</h2>
          <div className="row g-3">
            {STAT_FIELDS.map(({ key, label }) => (
              <div className="col-6 col-md-3" key={key}>
                <label htmlFor={`s-${key}`} className="form-label">{label}</label>
                <input id={`s-${key}`} type="number" min="0" className={cls(key)} value={form.stats[key]} onChange={setStat(key)} />
                {feedback(key)}
              </div>
            ))}
          </div>
        </div>

        {saveError && <div className="admin-alert-error mb-3" role="alert">{saveError}</div>}
        {savedMessage && <div className="mb-3 text-success" role="status">{savedMessage}</div>}
        <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? "Saving..." : "Save settings"}</button>
      </form>
    </div>
  );
}
