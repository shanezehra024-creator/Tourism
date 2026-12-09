// Tiny Chatwoot API client used by the Agent Bot. Uses the bot's own access token.
import { chatwootConfig } from "./config.js";

async function call(path, body, { config = chatwootConfig(), fetchImpl = fetch } = {}) {
  const res = await fetchImpl(`${config.baseUrl}/api/v1${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", api_access_token: config.botToken },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  if (!res.ok) throw new Error(`Chatwoot ${path} answered ${res.status}`);
  return res.json().catch(() => ({}));
}

// A public reply in the conversation, shown to the visitor as coming from the bot.
export const sendReply = (accountId, conversationId, content, opts) =>
  call(`/accounts/${accountId}/conversations/${conversationId}/messages`, { content, message_type: "outgoing", private: false }, opts);

// Hand the conversation to the human team: "pending" (bot) -> "open" (shows in the agents' inbox).
export const handToTeam = (accountId, conversationId, opts) =>
  call(`/accounts/${accountId}/conversations/${conversationId}/toggle_status`, { status: "open" }, opts);
