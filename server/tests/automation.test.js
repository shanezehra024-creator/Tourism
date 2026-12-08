// No database needed.  Run:  npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { notifyAutomation, toWhatsAppNumber, whatsAppLink, isAfterHours, eventPath } from "../utils/automation.js";
import automationRoutes from "../features/automation/automationRoutes.js";
import { fakeN8n, listen } from "./helpers.js";

const saved = { ...process.env };
after(() => { process.env = saved; });

test("event names become webhook paths", () => {
  assert.equal(eventPath("request.created"), "request-created");
  assert.equal(eventPath("request.status_changed"), "request-status-changed");
});

test("does nothing (and does not throw) when N8N_WEBHOOK_URL is not set", async () => {
  delete process.env.N8N_WEBHOOK_URL;
  const r = await notifyAutomation("request.created", { a: 1 });
  assert.equal(r.sent, false);
});

test("POSTs JSON with the secret header to the event's path", async () => {
  const n8n = await fakeN8n("ok");
  process.env.N8N_WEBHOOK_URL = n8n.url + "/";
  process.env.N8N_SECRET = "s3cret-value";
  const r = await notifyAutomation("request.created", { customerName: "Ali" }, { businessId: "main" });
  n8n.close();
  assert.equal(r.sent, true);
  assert.equal(n8n.calls.length, 1);
  assert.equal(n8n.calls[0].path, "/webhook/northern-trails/request-created");
  assert.equal(n8n.calls[0].headers["x-n8n-secret"], "s3cret-value");
  assert.equal(n8n.calls[0].body.event, "request.created");
  assert.equal(n8n.calls[0].body.businessId, "main");
  assert.equal(n8n.calls[0].body.data.customerName, "Ali");
});

test("unknown events are ignored", async () => {
  const n8n = await fakeN8n("ok");
  process.env.N8N_WEBHOOK_URL = n8n.url;
  const r = await notifyAutomation("hack.everything", {});
  n8n.close();
  assert.equal(r.sent, false);
  assert.equal(n8n.calls.length, 0);
});

test("n8n slow: gives up after the timeout, never throws", async () => {
  const n8n = await fakeN8n("slow");
  process.env.N8N_WEBHOOK_URL = n8n.url;
  process.env.N8N_TIMEOUT_MS = "300";
  const t = Date.now();
  const r = await notifyAutomation("review.created", {});
  n8n.close();
  delete process.env.N8N_TIMEOUT_MS;
  assert.equal(r.sent, false);
  assert.ok(Date.now() - t < 1500, "should stop waiting quickly");
});

test("n8n down or erroring: resolves with sent=false, never throws", async () => {
  process.env.N8N_WEBHOOK_URL = "http://127.0.0.1:9/webhook/x"; // nothing listens on port 9
  assert.equal((await notifyAutomation("chat.handoff", {})).sent, false);
  const n8n = await fakeN8n("error");
  process.env.N8N_WEBHOOK_URL = n8n.url;
  const r = await notifyAutomation("chat.handoff", {});
  n8n.close();
  assert.deepEqual([r.sent, r.status], [false, 500]);
});

test("Pakistani phone numbers become WhatsApp numbers", () => {
  assert.equal(toWhatsAppNumber("0300-1234567"), "923001234567");
  assert.equal(toWhatsAppNumber("+92 300 1234567"), "923001234567");
  assert.equal(toWhatsAppNumber("3001234567"), "923001234567");
  assert.equal(toWhatsAppNumber("0092 300 1234567"), "923001234567");
  assert.match(whatsAppLink("03001234567", "Hi Ali"), /^https:\/\/wa\.me\/923001234567\?text=Hi%20Ali$/);
  assert.equal(whatsAppLink(""), "");
});

test("after-hours check uses Pakistan time", () => {
  process.env.BUSINESS_HOURS = "9-21";
  assert.equal(isAfterHours(new Date("2026-12-08T05:00:00Z")), false); // 10:00 PKT
  assert.equal(isAfterHours(new Date("2026-12-08T17:00:00Z")), true); // 22:00 PKT
  assert.equal(isAfterHours(new Date("2026-12-08T23:30:00Z")), true); // 04:30 PKT
});

// ---------- service token (requests are refused before any database call) ----------
let api;
before(async () => {
  const app = express();
  app.use("/api/automation", automationRoutes);
  api = await listen(app);
});
after(() => api?.close());

const GOOD = "x".repeat(40);

test("automation API is shut when no token is configured", async () => {
  delete process.env.N8N_SERVICE_TOKEN;
  const r = await fetch(`${api.base}/api/automation/summary`, { headers: { Authorization: `Bearer ${GOOD}` } });
  assert.equal(r.status, 503);
});

test("a short token in .env does not switch the API on", async () => {
  process.env.N8N_SERVICE_TOKEN = "short";
  const r = await fetch(`${api.base}/api/automation/summary`, { headers: { Authorization: "Bearer short" } });
  assert.equal(r.status, 503);
});

test("missing or wrong token is refused", async () => {
  process.env.N8N_SERVICE_TOKEN = GOOD;
  assert.equal((await fetch(`${api.base}/api/automation/summary`)).status, 401);
  const r = await fetch(`${api.base}/api/automation/summary`, { headers: { Authorization: `Bearer ${"y".repeat(40)}` } });
  assert.equal(r.status, 401);
  const body = await r.json();
  assert.deepEqual(Object.keys(body).sort(), ["message", "success"]);
});

test("the token is read-only: POST/PATCH/DELETE are refused even with the right key", async () => {
  process.env.N8N_SERVICE_TOKEN = GOOD;
  for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
    const r = await fetch(`${api.base}/api/automation/requests`, { method, headers: { Authorization: `Bearer ${GOOD}` } });
    assert.equal(r.status, 405, method);
  }
});
