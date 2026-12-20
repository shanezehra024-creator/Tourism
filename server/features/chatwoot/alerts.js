// Team alerts in Chatwoot (replaces the Telegram messages from n8n).
// n8n (or the server) calls sendTeamAlert(text). Each alert becomes a new conversation in a
// "Website alerts" inbox in Chatwoot, assigned to you, so the Chatwoot app on your phone and computer
// notifies you. Reply-able, resolve-able, searchable, all in the same place as your visitor chats.
//
// Two ways, picked automatically from server/.env:
//   FREE PLAN (no API token): CHATWOOT_BASE_URL + CHATWOOT_WEBSITE_TOKEN (the same two as the chat bubble).
//     The server talks to Chatwoot like a website visitor called "Northern Trails alerts", so every alert
//     arrives as a new conversation in your website chat inbox. No token needed.
//   PAID PLAN: also CHATWOOT_API_TOKEN (Profile settings > Access Token). Alerts then go to their own
//     "Website alerts" inbox, assigned to you. CHATWOOT_ALERTS_INBOX_ID picks another inbox.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chatwootConfig } from "./config.js";

export const ALERTS_INBOX_NAME = "Website alerts";
export const ALERTS_CONTACT = { name: "Northern Trails website", email: "alerts@northern-trails.invalid" };

const hasUrl = (c) => /^https?:\/\/\S+/i.test(c.baseUrl);
export const alertsMode = (c = chatwootConfig()) =>
  !hasUrl(c) ? "off" : c.apiToken ? "api" : c.websiteToken ? "widget" : "off";
export const alertsEnabled = (c = chatwootConfig()) => alertsMode(c) !== "off";

function makeApi(config, fetchImpl) {
  return async function api(method, path, body) {
    const res = await fetchImpl(`${config.baseUrl}/api/v1${path}`, {
      method,
      headers: { "Content-Type": "application/json", api_access_token: config.apiToken },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Chatwoot ${method} ${path.split("?")[0]} answered ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  };
}

const list = (d) => (Array.isArray(d) ? d : Array.isArray(d?.payload) ? d.payload : []);

async function pickInbox(api, accountId, config, userId) {
  const inboxes = list(await api("GET", `/accounts/${accountId}/inboxes`));
  if (config.alertsInboxId) {
    const chosen = inboxes.find((i) => String(i.id) === String(config.alertsInboxId));
    if (!chosen) throw new Error(`CHATWOOT_ALERTS_INBOX_ID ${config.alertsInboxId} was not found in Chatwoot`);
    return chosen.id;
  }
  const existing = inboxes.find((i) => i.name === ALERTS_INBOX_NAME);
  if (existing) return existing.id;
  try {
    const created = await api("POST", `/accounts/${accountId}/inboxes`, {
      name: ALERTS_INBOX_NAME, greeting_enabled: false, enable_auto_assignment: false, channel: { type: "api" },
    });
    const id = created.id ?? created.payload?.id;
    // Make sure you are a member of the new inbox (admins see it anyway; this keeps notifications working).
    await api("POST", `/accounts/${accountId}/inbox_members`, { inbox_id: id, user_ids: [userId] }).catch(() => {});
    return id;
  } catch (err) {
    // Some plans can't add an API inbox: fall back to the website chat inbox.
    const web = inboxes.find((i) => config.websiteToken && i.website_token === config.websiteToken)
      || inboxes.find((i) => i.channel_type === "Channel::WebWidget") || inboxes[0];
    if (!web) throw err;
    console.warn(`[chatwoot] could not create the "${ALERTS_INBOX_NAME}" inbox (${err.message}); alerts go to "${web.name}"`);
    return web.id;
  }
}

const sourceIn = (contact, inboxId) =>
  (contact?.contact_inboxes || []).find((ci) => String(ci.inbox?.id ?? ci.inbox_id) === String(inboxId))?.source_id;

async function pickContact(api, accountId, inboxId) {
  const found = list(await api("GET", `/accounts/${accountId}/contacts/search?q=${encodeURIComponent(ALERTS_CONTACT.email)}`))
    .find((c) => c.email === ALERTS_CONTACT.email);
  let contact = found;
  let sourceId = sourceIn(found, inboxId);
  if (!contact) {
    const r = await api("POST", `/accounts/${accountId}/contacts`, { inbox_id: inboxId, ...ALERTS_CONTACT });
    contact = r.payload?.contact || r.contact || r.payload || r;
    sourceId = r.payload?.contact_inbox?.source_id || sourceIn(contact, inboxId);
  }
  if (!contact?.id) throw new Error("Chatwoot did not return the alerts contact");
  if (!sourceId) {
    const ci = await api("POST", `/accounts/${accountId}/contacts/${contact.id}/contact_inboxes`, { inbox_id: inboxId });
    sourceId = ci.source_id || ci.payload?.source_id;
  }
  if (!sourceId) throw new Error("Chatwoot did not return a source id for the alerts contact");
  return { contactId: contact.id, sourceId };
}

let setup = null; // found once, then reused until something fails

async function resolveSetup(api, config) {
  const profile = await api("GET", "/profile");
  const accountId = config.accountId || profile.account_id || profile.accounts?.[0]?.id;
  if (!accountId) throw new Error("No Chatwoot account found for this access token");
  const inboxId = await pickInbox(api, accountId, config, profile.id);
  const { contactId, sourceId } = await pickContact(api, accountId, inboxId);
  return { accountId, inboxId, contactId, sourceId, userId: profile.id };
}

// ---------- Free plan: talk to the website inbox like the chat widget does ----------
const TOKEN_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/.chatwoot-alerts.json");
let widgetToken = null;

function loadSavedToken(websiteToken, file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    return saved.websiteToken === websiteToken ? saved.authToken : null;
  } catch { return null; }
}
function saveToken(websiteToken, authToken, file) {
  try { fs.writeFileSync(file, JSON.stringify({ websiteToken, authToken })); } catch { /* fine: a new visitor next restart */ }
}

async function widgetCall(config, fetchImpl, pathname, body, authToken) {
  const res = await fetchImpl(`${config.baseUrl}/api/v1/widget/${pathname}?website_token=${encodeURIComponent(config.websiteToken)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(authToken ? { "X-Auth-Token": authToken } : {}) },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Chatwoot widget ${pathname} answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function sendViaWidget(content, { config, fetchImpl, tokenFile = TOKEN_FILE }) {
  const newConversation = (token) =>
    widgetCall(config, fetchImpl, "conversations", {
      contact: { name: "Northern Trails alerts" },
      message: { content, timestamp: new Date().toString() },
    }, token);
  widgetToken ||= loadSavedToken(config.websiteToken, tokenFile);
  if (widgetToken) {
    try {
      const conv = await newConversation(widgetToken);
      return { conversationId: conv.id, via: "widget" };
    } catch (err) {
      if (![401, 404].includes(err.status)) throw err;
      widgetToken = null; // visitor was deleted in Chatwoot: make a new one
    }
  }
  const cfg = await widgetCall(config, fetchImpl, "config", {});
  widgetToken = cfg.website_channel_config?.auth_token;
  if (!widgetToken) throw new Error("Chatwoot did not return a widget token (is CHATWOOT_WEBSITE_TOKEN right?)");
  saveToken(config.websiteToken, widgetToken, tokenFile);
  const conv = await newConversation(widgetToken);
  return { conversationId: conv.id, via: "widget" };
}

// sendTeamAlert("text") -> { conversationId, via } . Throws if Chatwoot isn't set up or can't be reached.
export async function sendTeamAlert(text, { config = chatwootConfig(), fetchImpl = fetch, tokenFile } = {}) {
  const content = String(text || "").trim().slice(0, 4000);
  if (!content) throw new Error("Alert text is empty");
  const mode = alertsMode(config);
  if (mode === "off") throw new Error("Chatwoot alerts are not set up (CHATWOOT_BASE_URL and CHATWOOT_WEBSITE_TOKEN)");
  if (mode === "widget") return sendViaWidget(content, { config, fetchImpl, tokenFile });
  const api = makeApi(config, fetchImpl);
  try {
    setup ||= resolveSetup(api, config);
    const s = await setup;
    const conv = await api("POST", `/accounts/${s.accountId}/conversations`, {
      source_id: s.sourceId, inbox_id: s.inboxId, contact_id: s.contactId, status: "open", assignee_id: s.userId,
    });
    const conversationId = conv.id ?? conv.payload?.id;
    await api("POST", `/accounts/${s.accountId}/conversations/${conversationId}/messages`, { content, message_type: "incoming" });
    return { conversationId, via: "api" };
  } catch (err) {
    setup = null; // look everything up again next time (inbox deleted, token changed...)
    throw err;
  }
}

export const _resetForTests = () => { setup = null; widgetToken = null; };
