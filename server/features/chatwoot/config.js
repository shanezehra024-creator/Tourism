// Chatwoot settings, all from server/.env. Nothing set = Chatwoot is off and the site keeps its own chat bubble.
//   CHATWOOT_BASE_URL       e.g. https://app.chatwoot.com (Chatwoot Cloud) or your own Chatwoot address
//   CHATWOOT_WEBSITE_TOKEN  from Chatwoot: Settings > Inboxes > (your website inbox) > Configuration
//   CHATWOOT_BOT_TOKEN      optional: the Agent Bot's access token, so our bot answers first in Chatwoot
//   CHATWOOT_WEBHOOK_KEY    optional: any long random text, also put at the end of the bot's webhook URL (?key=...)
//   CHATWOOT_API_TOKEN      optional: your own Access Token (Profile settings), for team alerts from n8n (see alerts.js)
const clean = (v) => String(v || "").trim();

export const chatwootConfig = () => ({
  baseUrl: clean(process.env.CHATWOOT_BASE_URL).replace(/\/+$/, ""),
  websiteToken: clean(process.env.CHATWOOT_WEBSITE_TOKEN),
  botToken: clean(process.env.CHATWOOT_BOT_TOKEN),
  webhookKey: clean(process.env.CHATWOOT_WEBHOOK_KEY),
  accountId: clean(process.env.CHATWOOT_ACCOUNT_ID),
  apiToken: clean(process.env.CHATWOOT_API_TOKEN),
  alertsInboxId: clean(process.env.CHATWOOT_ALERTS_INBOX_ID),
  timeoutMs: Number(process.env.CHATWOOT_TIMEOUT_MS) || 8000,
});

const isHttpUrl = (u) => /^https?:\/\/[^\s/]+/i.test(u);

// The website widget needs only the address and the website token (both are public, they end up in the page anyway).
export const widgetEnabled = (c = chatwootConfig()) => isHttpUrl(c.baseUrl) && !!c.websiteToken;

// Our bot answers inside Chatwoot only when the bot token is also set.
export const botEnabled = (c = chatwootConfig()) => isHttpUrl(c.baseUrl) && !!c.botToken;
