import { useState } from "react";
import { useLang } from "../../../hooks/useLang";
import { createReview } from "../tripsApi";
import "../trips.css";

const EMPTY = { authorName: "", authorRole: "", rating: 0, comment: "" };

// props: tripId (optional), onSubmitted(). New reviews are saved as "pending" until the owner approves them.
export default function ReviewForm({ tripId, onSubmitted }) {
  const { t } = useLang();
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState({ sending: false, error: "", done: false });
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const fail = (message) => setStatus({ sending: false, error: message, done: false });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.authorName.trim()) return fail(t("review.errName"));
    if (!form.rating) return fail(t("review.errRating"));
    if (!form.comment.trim()) return fail(t("review.errComment"));
    setStatus({ sending: true, error: "", done: false });
    try {
      await createReview({ ...form, tripId });
      setForm(EMPTY);
      setStatus({ sending: false, error: "", done: true });
      onSubmitted?.();
    } catch (err) {
      fail(err.message);
    }
  };

  if (status.done) return <div className="alert alert-success" role="status">{t("review.thanks")}</div>;

  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <h3>{t("review.write")}</h3>
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <label className="form-label" htmlFor="rv-name">{t("review.name")}</label>
          <input id="rv-name" className="form-control" maxLength={100} value={form.authorName} onChange={(e) => set("authorName", e.target.value)} />
        </div>
        <div className="col-12 col-md-6">
          <label className="form-label" htmlFor="rv-role">{t("review.role")}</label>
          <input id="rv-role" className="form-control" maxLength={100} value={form.authorRole} onChange={(e) => set("authorRole", e.target.value)} />
        </div>
        <div className="col-12">
          <span className="form-label d-block">{t("review.rating")}</span>
          <div className="star-input" role="radiogroup" aria-label={t("review.rating")}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n} type="button" role="radio" aria-checked={form.rating === n} aria-label={`${n}`}
                className={`star-btn ${n <= form.rating ? "is-on" : ""}`} onClick={() => set("rating", n)}
              >★</button>
            ))}
          </div>
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="rv-comment">{t("review.comment")}</label>
          <textarea id="rv-comment" className="form-control" rows={4} maxLength={1000} value={form.comment} onChange={(e) => set("comment", e.target.value)} />
        </div>
      </div>
      {status.error && <p className="review-error" role="alert">{status.error}</p>}
      <button type="submit" className="btn btn-primary mt-3" disabled={status.sending}>
        {status.sending ? t("review.sending") : t("review.submit")}
      </button>
    </form>
  );
}
