// WhatsApp (WAHA) tests, no database, no WAHA, no phone needed.  npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import { handleEvent, _test } from "../features/whatsapp/bot.js";
import { wahaEnabled, botEnabled, chatIdFor } from "../features/whatsapp/config.js";
import { sendText } from "../features/whatsapp/api.js";
import { whatsappCustomerStatus, whatsappOwnerNewRequest, customerStatusText } from "../features/whatsapp/notify.js";
import { listen } from "./helpers.js";

const config = { url: "http://waha.test", apiKey: "k", session: "default", ownerNumber: "923000000000", notifyCustomers: true, bot: true, webhookKey: "secret", handoffHours: 12, timeoutMs: 1000 };

let n = 0;
const msg = (payload = {}, over = {}) => ({
  event: "message", session: "default",
  payload: { id: `m${++n}`, from: `9231100000${n % 10}${n}@c.us`, fromMe: false, body: "How much is Hunza?", timestamp: Math.floor(Date.now() / 1000), hasMedia: false, ...payload },
  ...over,
});

function fakes(answer = { reply: "Hunza is from 50,000 per person.", handedOff: false, language: "en" }) {
  const calls = { replies: [], alerts: [], hooks: [] };
  return {
    calls,
    deps: {
      config,
      answerFn: async () => answer,
      reply: async (chatId, text) => calls.replies.push({ chatId, text }),
      markRead: () => {},
      alertOwner: (x) => calls.alerts.push(x),
      hook: (x) => calls.hooks.push(x),
      wasOurs: () => false,
    },
  };
}

test("off unless configured", () => {
  assert.equal(wahaEnabled({ url: "" }), false);
  assert.equal(wahaEnabled({ url: "http://localhost:3000" }), true);
  assert.equal(botEnabled({ ...config, webhookKey: "" }), false, "bot needs the webhook key");
  assert.equal(botEnabled({ ...config, bot: false }), false);
  assert.equal(botEnabled(config), true);
});

test("phone numbers become WhatsApp chat ids", () => {
  assert.equal(chatIdFor("0300-1234567"), "923001234567@c.us");
  assert.equal(chatIdFor("+92 300 1234567"), "923001234567@c.us");
  assert.equal(chatIdFor("12"), "");
});

test("bot answers a customer", async () => {
  const { calls, deps } = fakes();
  const e = msg();
  const r = await handleEvent(e, deps);
  assert.equal(r.action, "answered");
  assert.deepEqual(calls.replies[0], { chatId: e.payload.from, text: "Hunza is from 50,000 per person." });
  assert.equal(calls.hooks[0].channel, "whatsapp");
  assert.equal(calls.alerts.length, 0);
});

test("no answer -> reply, alert owner, then stay quiet in that chat", async () => {
  const { calls, deps } = fakes({ reply: "I've passed your question to our team.", handedOff: true, language: "en" });
  const from = "923119999999@c.us";
  const r = await handleEvent(msg({ from, body: "Can I bring my parrot?" }), deps);
  assert.equal(r.action, "handoff");
  assert.equal(calls.alerts[0].chatId, from);
  assert.equal(calls.hooks[0].answered, false);
  const again = await handleEvent(msg({ from, body: "hello?" }), deps);
  assert.equal(again.why, "team is handling it");
  assert.equal(calls.replies.length, 1);
});

test("asking for a person hands over right away (English and Roman Urdu)", async () => {
  for (const body of ["I want to talk to a human", "kisi insaan se baat karni hai"]) {
    const { calls, deps } = fakes();
    const r = await handleEvent(msg({ body }), deps);
    assert.equal(r.action, "handoff", body);
    assert.equal(calls.alerts.length, 1);
  }
});

test("voice note or picture goes to the team", async () => {
  const { calls, deps } = fakes();
  const r = await handleEvent(msg({ body: "", hasMedia: true }), deps);
  assert.equal(r.action, "handoff");
  assert.equal(calls.alerts.length, 1);
});

test("team typing from the phone makes the bot step back", async () => {
  const { calls, deps } = fakes();
  const customer = "923117777777@c.us";
  const r = await handleEvent(msg({ fromMe: true, from: "923000000001@c.us", to: customer, body: "Hi, Ali here" }, { event: "message.any" }), deps);
  assert.equal(r.action, "team-took-over");
  assert.equal((await handleEvent(msg({ from: customer }), deps)).why, "team is handling it");
  assert.equal(calls.replies.length, 0);
});

test("the bot's own messages don't silence it", async () => {
  const { deps } = fakes();
  deps.wasOurs = () => true;
  const r = await handleEvent(msg({ fromMe: true, to: "923116666666@c.us" }, { event: "message.any" }), deps);
  assert.equal(r.action, "ignored");
  assert.equal(_test.quietUntil.has("923116666666@c.us"), false);
});

test("ignores groups, channels, status, the owner, old and repeated messages", async () => {
  const { calls, deps } = fakes();
  for (const e of [
    msg({ from: "1203630@g.us" }),
    msg({ from: "status@broadcast" }),
    msg({ from: "111@newsletter" }),
    msg({ from: "923000000000@c.us" }),
    msg({ timestamp: Math.floor(Date.now() / 1000) - 3600 }),
    msg({}, { event: "session.status" }),
    msg({}, { session: "other" }),
  ]) assert.equal((await handleEvent(e, deps)).action, "ignored");
  const dup = msg({ id: "dup-1" });
  await handleEvent(dup, deps);
  await handleEvent({ ...dup, event: "message.any" }, deps);
  assert.equal(calls.replies.length, 1);
});

test("if the bot breaks, the owner still hears about it", async () => {
  const { calls, deps } = fakes();
  deps.answerFn = async () => { throw new Error("db down"); };
  const r = await handleEvent(msg(), deps);
  assert.equal(r.action, "error");
  assert.equal(calls.alerts.length, 1);
});

const request = {
  status: "approved", customerName: "Ayesha", phone: "0300 1234567", groupSize: 2,
  trip: { title: "Hunza Valley" }, departure: { startDateText: "12 May 2027" }, business: { name: "Northern Trails" },
  estimatedPricePerPerson: 50000, estimatedTotal: 100000, adminUrl: "http://localhost:5173/admin", whatsappLink: "https://wa.me/923001234567",
};

test("customer gets a WhatsApp on approved/declined only", async () => {
  const sent = [];
  const send = async (chatId, text) => sent.push({ chatId, text });
  assert.equal((await whatsappCustomerStatus(request, { send, config })).sent, true);
  assert.equal(sent[0].chatId, "923001234567@c.us");
  assert.match(sent[0].text, /Hunza Valley on 12 May 2027 for 2 people has been approved/);
  assert.match(customerStatusText({ ...request, status: "declined" }), /can't confirm/);
  assert.equal((await whatsappCustomerStatus({ ...request, status: "contacted" }, { send, config })).sent, false);
  assert.equal((await whatsappCustomerStatus(request, { send, config: { ...config, notifyCustomers: false } })).sent, false);
  assert.equal((await whatsappCustomerStatus(request, { send, config: { ...config, url: "" } })).sent, false);
  assert.equal(sent.length, 1);
});

test("owner alert for a new request, and WAHA being down never throws", async () => {
  const sent = [];
  await whatsappOwnerNewRequest(request, { send: async (c, t) => sent.push({ c, t }), config });
  assert.equal(sent[0].c, "923000000000@c.us");
  assert.match(sent[0].t, /New booking request[\s\S]*Ayesha[\s\S]*Rs\. 100,000 total/);
  const r = await whatsappOwnerNewRequest(request, { send: async () => { throw new Error("WAHA down"); }, config });
  assert.equal(r.sent, false);
});

test("sendText calls WAHA with the api key and session", async () => {
  const got = [];
  const waha = http.createServer((req, res) => {
    let b = ""; req.on("data", (c) => (b += c));
    req.on("end", () => { got.push({ url: req.url, key: req.headers["x-api-key"], body: JSON.parse(b) }); res.end('{"id":"x"}'); });
  });
  await new Promise((r) => waha.listen(0, "127.0.0.1", r));
  try {
    await sendText("923001234567@c.us", "hello", { config: { ...config, url: `http://127.0.0.1:${waha.address().port}` } });
    assert.deepEqual(got[0], { url: "/api/sendText", key: "k", body: { session: "default", chatId: "923001234567@c.us", text: "hello" } });
  } finally { waha.closeAllConnections(); waha.close(); }
});

test("webhook is closed when off, and needs the right key", async () => {
  const keep = { ...process.env };
  const { default: routes } = await import("../features/whatsapp/routes.js");
  const app = express(); app.use(express.json()); app.use("/api", routes);
  const srv = await listen(app);
  try {
    delete process.env.WAHA_URL;
    assert.equal((await fetch(`${srv.base}/api/whatsapp/webhook`, { method: "POST" })).status, 404);
    assert.deepEqual((await (await fetch(`${srv.base}/api/whatsapp/status`)).json()).data, { enabled: false });
    Object.assign(process.env, { WAHA_URL: "http://127.0.0.1:9", WAHA_WEBHOOK_KEY: "right" });
    const post = (key) => fetch(`${srv.base}/api/whatsapp/webhook?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "session.status" }) });
    assert.equal((await post("wrong")).status, 401);
    assert.equal((await post("right")).status, 200);
    const status = (await (await fetch(`${srv.base}/api/whatsapp/status`)).json()).data;
    assert.equal(status.connected, false);
    assert.equal(status.status, "WAHA_NOT_REACHABLE");
    assert.equal(status.wahaUrl, "http://127.0.0.1:9");
  } finally {
    srv.close();
    for (const k of ["WAHA_URL", "WAHA_WEBHOOK_KEY"]) if (k in keep) process.env[k] = keep[k]; else delete process.env[k];
  }
});

test("status page names the real problem", async () => {
  const { whyNot } = await import("../features/whatsapp/routes.js");
  assert.equal(whyNot({ status: 401 }), "WAHA_WRONG_API_KEY");
  assert.equal(whyNot({ status: 404 }), "WAHA_SESSION_MISSING");
  assert.equal(whyNot({ status: 500 }), "WAHA_ERROR_500");
  assert.equal(whyNot({ name: "TimeoutError" }), "WAHA_TIMEOUT");
  assert.equal(whyNot(new TypeError("fetch failed")), "WAHA_NOT_REACHABLE");
});
