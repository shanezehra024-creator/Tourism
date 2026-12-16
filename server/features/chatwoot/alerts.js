// Team alerts in Chatwoot (replaces the Telegram messages from n8n).
// n8n (or the server) calls sendTeamAlert(text). Each alert becomes a new conversation in a
// "Website alerts" inbox in Chatwoot, assigned to you, so the Chatwoot app on your phone and computer
// notifies you. Reply-able, resolve-able, searchable, all in the same place as your visitor chats.
//
// Needs in server/.env:
//   CHATWOOT_BASE_URL         same as for the chat bubble
//   CHATWOOT_API_TOKEN        Chatwoot > your avatar > Profile settings > Access Token (an administrator's)
//   CHATWOOT_ALERTS_INBOX_ID  optional: put alerts in this inbox instead of the automatic "Website alerts" one
// Everything else (account, inbox, the "Northern Trails website" contact) is found or created automatically.
import { chatwootConfig } from "./config.js";

export const ALERTS_INBOX_NAME = "Website alerts";
export const ALERTS_CONTACT = { name: "Northern Trails website", email: "alerts@northern-trails.invalid" };

export const alertsEnabled = (c = chatwootConfig()) => /^https?:\/\/\S+/i.test(c.baseUrl) && !!c.apiToken;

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

// sendTeamAlert("text") -> { conversationId } . Throws if Chatwoot isn't set up or can't be reached.
export async function sendTeamAlert(text, { config = chatwootConfig(), fetchImpl = fetch } = {}) {
  const content = String(text || "").trim().slice(0, 4000);
  if (!content) throw new Error("Alert text is empty");
  if (!alertsEnabled(config)) throw new Error("Chatwoot alerts are not set up (CHATWOOT_BASE_URL and CHATWOOT_API_TOKEN)");
  const api = makeApi(config, fetchImpl);
  try {
    setup ||= resolveSetup(api, config);
    const s = await setup;
    const conv = await api("POST", `/accounts/${s.accountId}/conversations`, {
      source_id: s.sourceId, inbox_id: s.inboxId, contact_id: s.contactId, status: "open", assignee_id: s.userId,
    });
    const conversationId = conv.id ?? conv.payload?.id;
    await api("POST", `/accounts/${s.accountId}/conversations/${conversationId}/messages`, { content, message_type: "incoming" });
    return { conversationId };
  } catch (err) {
    setup = null; // look everything up again next time (inbox deleted, token changed...)
    throw err;
  }
}

export const _resetForTests = () => { setup = null; };
