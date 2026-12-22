// Tiny WAHA client. Docs: https://waha.devlike.pro/docs/how-to/send-messages/
import { whatsappConfig } from "./config.js";

async function call(method, path, body, { config = whatsappConfig(), fetchImpl = fetch } = {}) {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (config.apiKey) headers["X-Api-Key"] = config.apiKey;
  const res = await fetchImpl(`${config.url}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  if (!res.ok) throw Object.assign(new Error(`WAHA ${path} answered ${res.status}`), { status: res.status });
  return res.json().catch(() => ({}));
}

// Remember what the bot itself just sent, so its own messages are not mistaken for your team typing on the phone.
const recentSent = new Map(); // chatId -> [{ text, at }]
export function markSent(chatId, text) {
  const list = (recentSent.get(chatId) || []).filter((x) => Date.now() - x.at < 5 * 60_000);
  list.push({ text: String(text).trim(), at: Date.now() });
  recentSent.set(chatId, list);
  if (recentSent.size > 2000) recentSent.delete(recentSent.keys().next().value);
}
export function sentByUs(chatId, text) {
  return (recentSent.get(chatId) || []).some((x) => x.text === String(text).trim() && Date.now() - x.at < 5 * 60_000);
}

export async function sendText(chatId, text, opts = {}) {
  const config = opts.config || whatsappConfig();
  markSent(chatId, text);
  return call("POST", "/api/sendText", { session: config.session, chatId, text }, { ...opts, config });
}

// Blue ticks on the customer's message. Best effort only.
export async function sendSeen(chatId, opts = {}) {
  const config = opts.config || whatsappConfig();
  return call("POST", "/api/sendSeen", { session: config.session, chatId }, { ...opts, config }).catch(() => null);
}

// "WORKING" when the phone is linked, "SCAN_QR_CODE" while waiting for the QR scan, etc.
export async function sessionStatus(opts = {}) {
  const config = opts.config || whatsappConfig();
  const s = await call("GET", `/api/sessions/${encodeURIComponent(config.session)}`, null, { ...opts, config });
  return s?.status || "UNKNOWN";
}
