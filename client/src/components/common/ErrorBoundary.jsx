import { Component } from "react";

// Catches a crash inside the page and shows a message instead of a blank white screen.
// Wrap the routes with it:  <ErrorBoundary resetKey={location.key}> ... </ErrorBoundary>
// (resetKey: when it changes, for example on navigation, the boundary tries again.)
// It deliberately uses no translations or context, so it still works if those are what broke.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // no translation context here on purpose (it may be what broke), so read the page language directly
    const ur = typeof document !== "undefined" && document.documentElement.lang === "ur";
    const text = ur
      ? { title: "اس صفحے پر کچھ خرابی ہو گئی", body: "براہ کرم دوبارہ کوشش کریں۔ اگر مسئلہ برقرار رہے تو ڈویلپرز کو بتائیں کہ آپ کیا کر رہے تھے۔", reload: "صفحہ دوبارہ لوڈ کریں" }
      : { title: "Something went wrong on this page", body: "Please try again. If it keeps happening, tell the developers what you were doing.", reload: "Reload the page" };
    return (
      <section className="state-box is-error" role="alert" style={{ minHeight: "60vh", justifyContent: "center" }}>
        <div className="state-icon" aria-hidden="true">⚠️</div>
        <h1 style={{ fontSize: "var(--text-xl)" }}>{text.title}</h1>
        <p>{text.body}</p>
        {import.meta.env.DEV && (
          <pre style={{ maxWidth: "min(90vw, 60rem)", whiteSpace: "pre-wrap", textAlign: "start", color: "var(--color-text)" }}>
            {String(error?.stack || error?.message || error)}
          </pre>
        )}
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{text.reload}</button>
      </section>
    );
  }
}
