// Chatwoot team alerts (replaces Telegram). A fake Chatwoot server, no account or database needed.  npm test
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { sendTeamAlert, alertsEnabled, alertsMode, ALERTS_INBOX_NAME, ALERTS_CONTACT, _resetForTests } from "../features/chatwoot/alerts.js";
import automationRoutes from "../features/automation/routes.js";
import { listen } from "./helpers.js";

// Minimal fake of the Chatwoot API. opts: { inboxes, canCreateInbox, contactExists }
function fakeChatwoot(opts = {}) {
  const calls = [];
  const state = { inboxes: opts.inboxes || [{ id: 1, name: "Website", channel_type: "Channel::WebWidget", website_token: "wt" }], nextConv: 100, tokens: 0 };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const json = body ? JSON.parse(body) : null;
      calls.push({ method: req.method, path: req.url, token: req.headers.api_access_token, body: json });
      const send = (code, data) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(data)); };
      const p = req.url.replace(/^\/api\/v1/, "");
      if (p.startsWith("/accounts") === false && p.startsWith("/profile") === false && p.startsWith("/widget/")) {
        if (!req.url.includes("website_token=wt")) return send(404, { error: "no inbox" });
        if (p.startsWith("/widget/config")) return send(200, { website_channel_config: { auth_token: `tok-${++state.tokens}` } });
        if (p.startsWith("/widget/conversations")) {
          if (!/^tok-/.test(req.headers["x-auth-token"] || "") || opts.deadTokens?.includes(req.headers["x-auth-token"])) return send(401, {});
          return send(200, { id: state.nextConv++, messages: [] });
        }
      }
      if (req.headers.api_access_token !== "user-token") return send(401, { error: "bad token" });
      if (p === "/profile") return send(200, { id: 9, account_id: 5, accounts: [{ id: 5 }] });
      if (req.method === "GET" && p === "/accounts/5/inboxes") return send(200, { payload: state.inboxes });
      if (req.method === "POST" && p === "/accounts/5/inboxes") {
        if (opts.canCreateInbox === false) return send(402, { error: "plan" });
        const inbox = { id: 2, name: json.name, channel_type: "Channel::Api" };
        state.inboxes.push(inbox);
        return send(200, inbox);
      }
      if (p === "/accounts/5/inbox_members") return send(200, {});
      if (p.startsWith("/accounts/5/contacts/search")) {
        return send(200, { payload: opts.contactExists ? [{ id: 77, email: ALERTS_CONTACT.email, contact_inboxes: [{ source_id: "src-old", inbox: { id: opts.contactExists } }] }] : [] });
      }
      if (req.method === "POST" && p === "/accounts/5/contacts") return send(200, { payload: { contact: { id: 77 }, contact_inbox: { source_id: "src-new" } } });
      if (req.method === "POST" && p === "/accounts/5/contacts/77/contact_inboxes") return send(200, { source_id: "src-added" });
      if (req.method === "POST" && p === "/accounts/5/conversations") return send(200, { id: state.nextConv++, account_id: 5 });
      if (req.method === "POST" && /^\/accounts\/5\/conversations\/\d+\/messages$/.test(p)) return send(200, { id: 1 });
      send(404, { error: "unknown " + p });
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({
    calls, url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); },
  })));
}

const cfg = (url, over = {}) => ({ baseUrl: url, apiToken: "user-token", websiteToken: "wt", accountId: "", alertsInboxId: "", timeoutMs: 3000, ...over });
const posts = (calls, re) => calls.filter((c) => c.method === "POST" && re.test(c.path));

beforeEach(() => _resetForTests());

test("mode: off / widget (free plan) / api (paid plan)", () => {
  assert.equal(alertsEnabled({ baseUrl: "", apiToken: "x" }), false);
  assert.equal(alertsMode({ baseUrl: "https://app.chatwoot.com", apiToken: "", websiteToken: "" }), "off");
  assert.equal(alertsMode({ baseUrl: "https://app.chatwoot.com", apiToken: "", websiteToken: "wt" }), "widget");
  assert.equal(alertsMode({ baseUrl: "https://app.chatwoot.com", apiToken: "x", websiteToken: "wt" }), "api");
});

const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "cw-")), "t.json");

test("free plan: alert goes to the website inbox as a widget visitor; token reused and saved", async () => {
  const cw = await fakeChatwoot();
  const file = tmpFile();
  try {
    const c = cfg(cw.url, { apiToken: "" });
    const r = await sendTeamAlert("🧳 New booking", { config: c, tokenFile: file });
    assert.deepEqual(r, { conversationId: 100, via: "widget" });
    const conv = posts(cw.calls, /^\/api\/v1\/widget\/conversations/)[0];
    assert.equal(conv.body.message.content, "🧳 New booking");
    assert.equal(conv.body.contact.name, "Northern Trails alerts");
    assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).authToken, "tok-1");
    // after a restart the saved visitor is reused (no new /config)
    _resetForTests();
    await sendTeamAlert("second", { config: c, tokenFile: file });
    assert.equal(posts(cw.calls, /widget\/config/).length, 1);
  } finally { cw.close(); }
});

test("free plan: visitor deleted in Chatwoot -> a new one is made", async () => {
  const cw = await fakeChatwoot({ deadTokens: ["tok-old"] });
  const file = tmpFile();
  fs.writeFileSync(file, JSON.stringify({ websiteToken: "wt", authToken: "tok-old" }));
  try {
    const r = await sendTeamAlert("x", { config: cfg(cw.url, { apiToken: "" }), tokenFile: file });
    assert.equal(r.via, "widget");
    assert.equal(posts(cw.calls, /widget\/config/).length, 1);
  } finally { cw.close(); }
});

test("free plan: wrong website token gives a clear error", async () => {
  const cw = await fakeChatwoot();
  try {
    await assert.rejects(sendTeamAlert("x", { config: cfg(cw.url, { apiToken: "", websiteToken: "nope" }), tokenFile: tmpFile() }), /404/);
  } finally { cw.close(); }
});

test("first alert creates the alerts inbox and contact, then an assigned open conversation with the text", async () => {
  const cw = await fakeChatwoot();
  try {
    const r = await sendTeamAlert("🧳 New booking request", { config: cfg(cw.url) });
    assert.equal(r.conversationId, 100);
    assert.equal(r.via, "api");
    assert.equal(posts(cw.calls, /\/inboxes$/)[0].body.name, ALERTS_INBOX_NAME);
    assert.equal(posts(cw.calls, /\/contacts$/)[0].body.inbox_id, 2);
    const conv = posts(cw.calls, /\/conversations$/)[0].body;
    assert.deepEqual(conv, { source_id: "src-new", inbox_id: 2, contact_id: 77, status: "open", assignee_id: 9 });
    const msg = posts(cw.calls, /\/messages$/)[0].body;
    assert.deepEqual(msg, { content: "🧳 New booking request", message_type: "incoming" });

    // Second alert reuses everything: only a new conversation + message
    const before = cw.calls.length;
    const r2 = await sendTeamAlert("second", { config: cfg(cw.url) });
    assert.equal(r2.conversationId, 101);
    assert.deepEqual(cw.calls.slice(before).map((c) => c.path.replace(/\d+\/messages/, "N/messages")),
      ["/api/v1/accounts/5/conversations", "/api/v1/accounts/5/conversations/N/messages"]);
  } finally { cw.close(); }
});

test("reuses an existing alerts inbox and contact after a restart (no duplicates)", async () => {
  const cw = await fakeChatwoot({ inboxes: [{ id: 1, name: "Website", channel_type: "Channel::WebWidget" }, { id: 3, name: ALERTS_INBOX_NAME }], contactExists: 3 });
  try {
    await sendTeamAlert("hello", { config: cfg(cw.url) });
    assert.equal(posts(cw.calls, /\/inboxes$/).length, 0);
    assert.equal(posts(cw.calls, /\/contacts$/).length, 0);
    assert.equal(posts(cw.calls, /\/conversations$/)[0].body.source_id, "src-old");
  } finally { cw.close(); }
});

test("plan without an extra inbox: alerts go to the website chat inbox", async () => {
  const cw = await fakeChatwoot({ canCreateInbox: false, contactExists: 2 });
  try {
    await sendTeamAlert("hello", { config: cfg(cw.url) });
    assert.equal(posts(cw.calls, /\/conversations$/)[0].body.inbox_id, 1);
    assert.equal(posts(cw.calls, /contact_inboxes$/)[0].body.inbox_id, 1); // contact existed in another inbox
  } finally { cw.close(); }
});

test("wrong token gives a clear error", async () => {
  const cw = await fakeChatwoot();
  try {
    await assert.rejects(sendTeamAlert("x", { config: cfg(cw.url, { apiToken: "nope" }) }), /401/);
  } finally { cw.close(); }
});

test("POST /api/automation/notify-team: needs the service token, then delivers to Chatwoot", async () => {
  const cw = await fakeChatwoot();
  const saved = { ...process.env };
  Object.assign(process.env, { N8N_SERVICE_TOKEN: "s".repeat(40), CHATWOOT_BASE_URL: cw.url, CHATWOOT_API_TOKEN: "user-token" });
  const app = express(); app.use(express.json()); app.use("/api", automationRoutes);
  const srv = await listen(app);
  const call = (headers, body) => fetch(`${srv.base}/api/automation/notify-team`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  try {
    assert.equal((await call({}, { text: "hi" })).status, 401);
    const auth = { authorization: `Bearer ${"s".repeat(40)}` };
    assert.equal((await call(auth, { text: "" })).status, 400);
    const ok = await call(auth, { text: "Test alert" });
    assert.equal(ok.status, 200);
    assert.deepEqual((await ok.json()).data, { sent: true, to: "chatwoot", via: "api", conversationId: 100 });
    // the rest of the automation API is still read-only
    assert.equal((await fetch(`${srv.base}/api/automation/summary`, { method: "POST", headers: auth })).status, 405);
    delete process.env.CHATWOOT_API_TOKEN;
    delete process.env.CHATWOOT_WEBSITE_TOKEN;
    const saveWaha = process.env.WAHA_URL; delete process.env.WAHA_URL;
    assert.equal((await call(auth, { text: "x" })).status, 503);
    if (saveWaha !== undefined) process.env.WAHA_URL = saveWaha;
  } finally {
    srv.close(); cw.close();
    for (const k of ["N8N_SERVICE_TOKEN", "CHATWOOT_BASE_URL", "CHATWOOT_API_TOKEN"]) {
      if (k in saved) process.env[k] = saved[k]; else delete process.env[k];
    }
  }
});
