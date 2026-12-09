// Chatbot tests, no database and no AI key needed.  npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { tokenize, detectLanguage, normalizeText, STOPWORDS } from "../features/ai/text.js";
import { findAnswer } from "../features/ai/retrieval.js";
import { buildReply } from "../features/ai/replies.js";
import { inventedNumbers, replyIsSafe } from "../features/ai/guardrails.js";
import { callModel } from "../features/ai/provider.js";
import { evaluate, holdout } from "../features/ai/eval/run.js";
import * as data from "../features/ai/eval/fixtures.js";

test("plural and singular match (old bug: 'prices' -> 'pric')", () => {
  assert.deepEqual(tokenize("prices places families trips"), tokenize("price place family trip"));
});

test("'offer' is no longer thrown away as a stopword", () => {
  assert.ok(!STOPWORDS.has(tokenize("offer")[0]));
});

test("Urdu spellings and digits are unified", () => {
  assert.equal(normalizeText("۵۰,۰۰۰"), "50000");
  assert.equal(normalizeText("كيا"), normalizeText("کیا"));
});

test("language detection", () => {
  assert.equal(detectLanguage("What is the price of the Hunza trip?"), "en");
  assert.equal(detectLanguage("Hunza ka package kitne ka hai?"), "roman-ur");
  assert.equal(detectLanguage("ہنزہ کا پیکج کتنے کا ہے؟"), "ur");
  assert.equal(detectLanguage("please log in"), "en"); // "log" used to count as Roman Urdu
});

test("40-message test set: at least 95% (it was tuned on this set)", () => {
  const r = evaluate();
  const misses = r.rows.filter((x) => !x.ok).map((x) => `${x.q} -> ${x.got}`);
  assert.ok(r.accuracy >= 95, `accuracy ${r.accuracy}%: ${misses.join(" | ")}`);
  assert.ok(r.languageAccuracy >= 95);
});

test("held-out set (never tuned on): at least 85%", () => {
  assert.ok(evaluate({ set: holdout }).accuracy >= 85);
});

test("unknown questions are handed off, not guessed", () => {
  for (const q of ["Do you sell iPhones?", "Can I bring my dog on the trip?", "kya aap Umrah ka package bhi karwate hain?"]) {
    assert.equal(findAnswer(q, data).type, "handoff", q);
  }
});

test("trip replies take price, date and seats from the data, in the visitor's language", () => {
  const m = findAnswer("Hunza ka package kitne ka hai?", data);
  const reply = buildReply(m, { lang: "roman-ur", settings: data.settings, nextDeparture: () => data.departures[0], trips: data.trips });
  assert.match(reply, /PKR 45,000/);
  assert.match(reply, /6 seats baqi/);
  assert.match(reply, /fi banda/);
});

test("hand-off reply offers WhatsApp in Urdu", () => {
  const reply = buildReply({ type: "handoff" }, { lang: "ur", settings: data.settings });
  assert.match(reply, /ٹیم/);
  assert.match(reply, /wa\.me\/923001234567/);
});

test("guardrail rejects invented numbers and 'booking confirmed'", () => {
  const facts = "Hunza Valley 5 Days: PKR 45,000 per person. Next departure: 10 Apr 2027 (6 seats left)";
  assert.deepEqual(inventedNumbers("Hunza is PKR 45000 for 5 days, 6 seats left on 10 Apr 2027.", facts), []);
  assert.deepEqual(inventedNumbers("Hunza is PKR 40,000 per person.", facts), ["40000"]);
  assert.equal(replyIsSafe("Great news, your booking is confirmed!", facts), false);
  assert.equal(replyIsSafe("Send a booking request and the team will confirm it.", facts), true);
});

test("model call sends the key in a header and reads the reply", async () => {
  const saved = { fetch: globalThis.fetch, key: process.env.AI_API_KEY };
  process.env.AI_API_KEY = "test-key";
  let seen;
  globalThis.fetch = async (url, opts) => {
    seen = { url, opts };
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Ji, Hunza trip PKR 45,000 hai." }] } }] }), { status: 200 });
  };
  try {
    const r = await callModel({ system: "s", prompt: "p" });
    assert.equal(r.text, "Ji, Hunza trip PKR 45,000 hai.");
    assert.equal(seen.opts.headers["x-goog-api-key"], "test-key");
    assert.ok(!seen.url.includes("test-key"), "key must not be in the URL");
  } finally {
    globalThis.fetch = saved.fetch;
    if (saved.key === undefined) delete process.env.AI_API_KEY; else process.env.AI_API_KEY = saved.key;
  }
});
