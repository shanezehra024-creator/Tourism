// Finds the best answer for a question WITHOUT any AI key: FAQ entries, trips (from the database) or contact info.
// Pure function, no database: give it the data, it gives back { type, score, ... } or { type: "handoff" }.
import { tokenize, STOPWORDS, trigrams, cosine } from "./text.js";
import { withConcepts, REGIONS, CONCEPTS } from "./concepts.js";

const CONCEPT_WORDS = new Set(Object.keys(CONCEPTS));

export const DEFAULT_THRESHOLD = Number(process.env.CHAT_MATCH_THRESHOLD) || 0.38;

const terms = (text) => withConcepts(tokenize(text).filter((t) => !STOPWORDS.has(t)));

// How much each word is worth: rare words count more than common ones (IDF).
function buildIdf(docs) {
  const df = new Map();
  for (const d of docs) for (const t of new Set([...d.q, ...d.a])) df.set(t, (df.get(t) || 0) + 1);
  const n = docs.length + 1;
  // A word none of our answers use (typo, "dog", "umrah") costs little, so it can't sink a good match on its own.
  return (t) => (df.has(t) ? Math.log(1 + n / (1 + df.get(t))) : 0.4);
}

function makeDocs({ faqs = [], trips = [], settings = {} }) {
  const docs = [];
  for (const f of faqs) {
    if (f.isActive === false) continue;
    docs.push({ type: "faq", id: String(f._id ?? f.id), item: f, q: terms(f.question), a: terms(`${f.answer} ${f.category || ""}`), tri: trigrams(f.question) });
  }
  for (const t of trips) {
    if (t.isActive === false) continue;
    const text = `${t.title} ${t.region} ${t.tripType} ${t.category} ${(t.seasons || []).join(" ")} trip package`;
    docs.push({ type: "trip", id: String(t._id ?? t.slug), item: t, q: terms(text), a: terms(`${t.summary || ""} ${(t.activities || []).join(" ")}`), tri: trigrams(t.title) });
  }
  docs.push({ type: "contact", id: "contact", item: settings, q: terms("contact phone number whatsapp email address call"), a: new Set(), tri: trigrams("contact number") });
  return docs;
}

export function findAnswer(question, data, { threshold = DEFAULT_THRESHOLD } = {}) {
  const qTerms = terms(question);
  const qTri = trigrams(question);
  const has = (c) => qTerms.has("#" + c);
  const regions = REGIONS.filter(has);

  // Small talk first: "salam", "thanks" (only when that's basically all the message says).
  const plain = [...qTerms].filter((t) => !t.startsWith("#"));
  if (has("greeting") && plain.length <= 3 && !has("price") && regions.length === 0) return { type: "greeting", score: 1 };
  if (has("thanks") && plain.length <= 3) return { type: "thanks", score: 1 };
  if (qTerms.size === 0) return { type: "handoff", score: 0, reason: "empty" };

  const docs = makeDocs(data);
  const idf = buildIdf(docs);
  const qWeight = [...qTerms].reduce((s, t) => s + idf(t), 0) || 1;

  const scored = docs.map((d) => {
    let hit = 0;
    for (const t of qTerms) {
      if (d.q.has(t)) hit += idf(t);
      else if (d.a.has(t)) hit += 0.5 * idf(t);
    }
    let score = hit / qWeight + 0.25 * cosine(qTri, d.tri);
    if (d.type === "trip") {
      // A trip only wins when the question names its place (or its exact title).
      if (regions.includes(d.item.region)) score += 0.35;
      else score *= 0.25;
    }
    if (d.type === "contact" && has("contact")) score += 0.3;
    return { ...d, score };
  }).sort((a, b) => b.score - a.score);

  // "Which trips do you have?" / "sasta package?" with no place named -> list of trips.
  // Only when the message is about trips in general (no other topic, no unknown words like "umrah").
  const LIST_OK = new Set(["trips", "offer", "cheap", "price", "duration"]);
  const topics = [...qTerms].filter((t) => t.startsWith("#")).map((t) => t.slice(1));
  const leftover = plain.filter((t) => !CONCEPT_WORDS.has(t));
  if (regions.length === 0 && (has("trips") || (has("cheap") && has("price"))) && topics.every((c) => LIST_OK.has(c)) && leftover.length === 0) {
    return { type: "trip_list", score: 0.9, cheapest: has("cheap") };
  }

  // A FAQ must share a topic with the question (not just a stray word like "bring"), unless it is nearly the same sentence.
  for (const d of scored) {
    if (d.type !== "faq") continue;
    const shared = topics.some((c) => c !== "trips" && (d.q.has("#" + c) || d.a.has("#" + c)));
    if (!shared && cosine(qTri, d.tri) < 0.6) d.score = 0;
  }
  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score < threshold) return { type: "handoff", score: best?.score || 0, nearest: best?.id };

  // Two places named ("Hunza or Skardu?") -> show both trips.
  if (best.type === "trip" && regions.length > 1) {
    return { type: "trips", score: best.score, items: scored.filter((d) => d.type === "trip" && regions.includes(d.item.region)).map((d) => d.item) };
  }
  return { type: best.type, id: best.id, score: best.score, item: best.item, asksPrice: has("price"), asksDate: has("date") || has("book") };
}
