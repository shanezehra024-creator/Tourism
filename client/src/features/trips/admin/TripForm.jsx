import { useState } from "react";
import ImageUploader from "../../../admin/ImageUploader.jsx";
import { REGIONS, TRIP_TYPES, CATEGORIES } from "../../../utils/constants";
import { calculatePricePerPerson } from "../../../utils/pricing";
import { formatPKR } from "../../../utils/format";
import { saveTrip } from "../tripsApi";
import "./tripsAdmin.css";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lines = (a) => (a || []).join("\n");
const splitLines = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);

const EMPTY = {
  title: "", slug: "", region: "hunza", tripType: "adventure", category: "friends", durationDays: 3,
  basePricePerPerson: 0, sharedCost: 0, seasons: "", summary: "", overview: "",
  itinerary: [], inclusions: "", exclusions: "", activities: "", faqs: [], images: [],
  isByAir: false, isFeatured: false, isActive: true,
};

function toForm(trip) {
  if (!trip) return EMPTY;
  return {
    ...EMPTY, ...trip,
    seasons: (trip.seasons || []).join(", "),
    inclusions: lines(trip.inclusions), exclusions: lines(trip.exclusions), activities: lines(trip.activities),
    itinerary: (trip.itinerary || []).map((d) => ({ title: d.title || "", description: d.description || "" })),
    faqs: (trip.faqs || []).map((f) => ({ question: f.question || "", answer: f.answer || "" })),
    images: trip.images || [],
  };
}

function toPayload(f, id) {
  return {
    ...(id ? { _id: id } : {}),
    title: f.title.trim(), slug: f.slug.trim(), region: f.region, tripType: f.tripType, category: f.category,
    durationDays: Number(f.durationDays), basePricePerPerson: Number(f.basePricePerPerson), sharedCost: Number(f.sharedCost || 0),
    seasons: f.seasons.split(",").map((s) => s.trim()).filter(Boolean),
    summary: f.summary, overview: f.overview,
    itinerary: f.itinerary.map((d, i) => ({ day: i + 1, title: d.title, description: d.description })),
    inclusions: splitLines(f.inclusions), exclusions: splitLines(f.exclusions), activities: splitLines(f.activities),
    faqs: f.faqs, images: f.images, isByAir: f.isByAir, isFeatured: f.isFeatured, isActive: f.isActive,
  };
}

// A list of small rows (days of the itinerary, FAQs) the owner can add, reorder and remove.
function Repeater({ label, items, fields, onChange, addLabel }) {
  const update = (i, key, value) => onChange(items.map((it, idx) => (idx === i ? { ...it, [key]: value } : it)));
  const remove = (i) => onChange(items.filter((_, idx) => idx !== i));
  const move = (i, delta) => {
    const j = i + delta;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => onChange([...items, Object.fromEntries(fields.map((f) => [f.key, ""]))]);
  return (
    <div>
      <div className="form-label">{label}</div>
      {items.map((item, i) => (
        <div className="repeater-row" key={i}>
          <div className="repeater-num">{i + 1}</div>
          <div className="repeater-fields">
            {fields.map((f) =>
              f.multiline ? (
                <textarea key={f.key} className="form-control" rows={3} aria-label={f.label} placeholder={f.label} value={item[f.key]} onChange={(e) => update(i, f.key, e.target.value)} />
              ) : (
                <input key={f.key} className="form-control" aria-label={f.label} placeholder={f.label} value={item[f.key]} onChange={(e) => update(i, f.key, e.target.value)} />
              )
            )}
          </div>
          <div className="repeater-actions">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">↓</button>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(i)} aria-label="Remove">✕</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-sm btn-outline-primary" onClick={add}>{addLabel}</button>
    </div>
  );
}

// props: trip (null = new), onSaved(), onCancel()
export default function TripForm({ trip, onSaved, onCancel }) {
  const [form, setForm] = useState(() => toForm(trip));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) });
  const check = (key) => ({ checked: form[key], onChange: (e) => set(key, e.target.checked) });

  const preview = { basePricePerPerson: Number(form.basePricePerPerson) || 0, sharedCost: Number(form.sharedCost) || 0 };

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) return setError("Please enter a trip title.");
    if (!(Number(form.durationDays) >= 1)) return setError("Duration must be at least 1 day.");
    if (!(Number(form.basePricePerPerson) >= 0) || form.basePricePerPerson === "") return setError("Please enter the base price per person.");
    setSaving(true);
    setError("");
    try {
      await saveTrip(toPayload(form, trip?._id));
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="tadmin-head">
        <h1 className="admin-page-title">{trip ? `Edit: ${trip.title}` : "Add a trip"}</h1>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Back to list</button>
      </div>

      <section className="tadmin-section">
        <h2>Basics</h2>
        <div className="row g-3">
          <div className="col-12 col-md-8">
            <label className="form-label" htmlFor="t-title">Title</label>
            <input id="t-title" className="form-control" maxLength={150} {...text("title")} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-slug">Web address (slug)</label>
            <input id="t-slug" className="form-control" placeholder="made from the title if empty" {...text("slug")} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-region">Region</label>
            <select id="t-region" className="form-select" {...text("region")}>{REGIONS.map((r) => <option key={r} value={r}>{cap(r)}</option>)}</select>
          </div>
          <div className="col-6 col-md-4">
            <label className="form-label" htmlFor="t-type">Trip type</label>
            <select id="t-type" className="form-select" {...text("tripType")}>{TRIP_TYPES.map((r) => <option key={r} value={r}>{cap(r)}</option>)}</select>
          </div>
          <div className="col-6 col-md-4">
            <label className="form-label" htmlFor="t-cat">Travel style</label>
            <select id="t-cat" className="form-select" {...text("category")}>{CATEGORIES.map((r) => <option key={r} value={r}>{cap(r)}</option>)}</select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-days">Days</label>
            <input id="t-days" type="number" min="1" max="60" className="form-control" {...text("durationDays")} />
          </div>
          <div className="col-12 col-md-8">
            <label className="form-label" htmlFor="t-seasons">Best seasons (comma separated)</label>
            <input id="t-seasons" className="form-control" placeholder="summer, autumn" {...text("seasons")} />
          </div>
          <div className="col-12 d-flex flex-wrap gap-4">
            <div className="form-check"><input id="t-active" type="checkbox" className="form-check-input" {...check("isActive")} /><label className="form-check-label" htmlFor="t-active">Active (shown on the website)</label></div>
            <div className="form-check"><input id="t-feat" type="checkbox" className="form-check-input" {...check("isFeatured")} /><label className="form-check-label" htmlFor="t-feat">Featured (shown first)</label></div>
            <div className="form-check"><input id="t-air" type="checkbox" className="form-check-input" {...check("isByAir")} /><label className="form-check-label" htmlFor="t-air">By-air package</label></div>
          </div>
        </div>
      </section>

      <section className="tadmin-section">
        <h2>Price</h2>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="t-base">Base price per person (Rs.)</label>
            <input id="t-base" type="number" min="0" className="form-control" {...text("basePricePerPerson")} />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="t-shared">Shared cost for the whole group (Rs.)</label>
            <input id="t-shared" type="number" min="0" className="form-control" {...text("sharedCost")} />
            <div className="tadmin-hint mt-1">Vehicle, guide and other costs that are split between everyone in the group.</div>
          </div>
          <div className="col-12">
            <div className="tadmin-price">
              Visitors will see: <strong>from {formatPKR(calculatePricePerPerson(preview, 12))}</strong> per person (group of 12),{" "}
              {formatPKR(calculatePricePerPerson(preview, 4))} for a group of 4, {formatPKR(calculatePricePerPerson(preview, 2))} for 2.
            </div>
          </div>
        </div>
      </section>

      <section className="tadmin-section">
        <h2>Description</h2>
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label" htmlFor="t-summary">Short summary (shown on the card)</label>
            <textarea id="t-summary" className="form-control" rows={2} maxLength={500} {...text("summary")} />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor="t-overview">Overview (shown on the trip page)</label>
            <textarea id="t-overview" className="form-control" rows={5} {...text("overview")} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-inc">What's included (one per line)</label>
            <textarea id="t-inc" className="form-control" rows={6} {...text("inclusions")} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-exc">Not included (one per line)</label>
            <textarea id="t-exc" className="form-control" rows={6} {...text("exclusions")} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label" htmlFor="t-act">Activities (one per line)</label>
            <textarea id="t-act" className="form-control" rows={6} {...text("activities")} />
          </div>
        </div>
      </section>

      <section className="tadmin-section">
        <h2>Itinerary</h2>
        <Repeater label="Days, in order" items={form.itinerary} onChange={(v) => set("itinerary", v)} addLabel="+ Add a day"
          fields={[{ key: "title", label: "Day title (e.g. Drive to Hunza)" }, { key: "description", label: "What happens that day", multiline: true }]} />
      </section>

      <section className="tadmin-section">
        <h2>Photos</h2>
        <ImageUploader images={form.images} onChange={(v) => set("images", v)} max={8} label="Trip photos (the first one is the cover)" />
      </section>

      <section className="tadmin-section">
        <h2>Questions about this trip</h2>
        <Repeater label="FAQs" items={form.faqs} onChange={(v) => set("faqs", v)} addLabel="+ Add a question"
          fields={[{ key: "question", label: "Question" }, { key: "answer", label: "Answer", multiline: true }]} />
      </section>

      {error && <div className="admin-alert-error" role="alert">{error}</div>}
      <div className="tadmin-sticky-save">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save trip"}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
