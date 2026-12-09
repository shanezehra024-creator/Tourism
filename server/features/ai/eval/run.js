// Scores the no-key search on the 40-message test set. Used by the test and by scripts/evalChat.mjs.
import { findAnswer } from "../retrieval.js";
import { detectLanguage } from "../text.js";
import * as data from "./fixtures.js";
import testset from "./testset.js";
import holdout from "./holdout.js";

export function label(r) {
  if (r.type === "faq") return r.id;
  if (r.type === "trip") return `trip:${r.item.region}`;
  if (r.type === "trips") return `trips:${r.items.map((t) => t.region).join(",")}`;
  return r.type;
}

export function evaluate({ threshold, set = testset } = {}) {
  const rows = set.map((t) => {
    const r = findAnswer(t.q, data, threshold ? { threshold } : {});
    const got = label(r);
    const lang = detectLanguage(t.q);
    // order of places in "trips:a,b" doesn't matter
    const norm = (s) => (s.startsWith("trips:") ? "trips:" + s.slice(6).split(",").sort().join(",") : s);
    return { ...t, got, score: Number(r.score.toFixed(2)), ok: norm(got) === norm(t.expect), langOk: lang === t.lang, detected: lang };
  });
  const by = (l) => rows.filter((r) => r.lang === l);
  const pct = (xs, k = "ok") => Math.round((100 * xs.filter((x) => x[k]).length) / Math.max(xs.length, 1));
  return { rows, accuracy: pct(rows), languageAccuracy: pct(rows, "langOk"), byLanguage: { en: pct(by("en")), "roman-ur": pct(by("roman-ur")), ur: pct(by("ur")) } };
}

export { testset, holdout };
