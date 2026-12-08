// n8n bridge: the server tells n8n "something happened", n8n does the alerts.
//
//   notifyAutomation("request.created", { ... })
//
// POSTs JSON to  <N8N_WEBHOOK_URL>/<event with dots turned into dashes>
//   e.g. http://localhost:5678/webhook/northern-trails/request-created
// with the header  x-n8n-secret: <N8N_SECRET>  so nobody else can fake events.
//
// Golden rule: this NEVER throws and NEVER makes the visitor wait.
// Call it without await. If n8n is off, slow or broken, the site carries on and we log one line.

export const AUTOMATION_EVENTS = [
  "request.created",
  "request.status_changed",
  "chat.handoff",
  "chat.after_hours",
  "review.created",
  "departure.low_seats",
];

export const eventPath = (event) => event.replace(/[._]/g, "-");

export function notifyAutomation(event, data = {}, { businessId = "main" } = {}) {
  const base = process.env.N8N_WEBHOOK_URL;
  if (!base) return Promise.resolve({ sent: false, reason: "N8N_WEBHOOK_URL not set" });
  if (!AUTOMATION_EVENTS.includes(event)) {
    console.warn(`[automation] unknown event "${event}" ignored`);
    return Promise.resolve({ sent: false, reason: "unknown event" });
  }

  const url = `${base.replace(/\/+$/, "")}/${eventPath(event)}`;
  const timeoutMs = Number(process.env.N8N_TIMEOUT_MS) || 3000;
  const headers = { "Content-Type": "application/json" };
  if (process.env.N8N_SECRET) headers["x-n8n-secret"] = process.env.N8N_SECRET;

  const body = JSON.stringify({ event, businessId, occurredAt: new Date().toISOString(), data });

  // Promise that always resolves (never rejects), so a forgotten .catch can't crash the server.
  return fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(timeoutMs) })
    .then((res) => {
      if (!res.ok) console.warn(`[automation] ${event}: n8n answered ${res.status}`);
      return { sent: res.ok, status: res.status };
    })
    .catch((err) => {
      console.warn(`[automation] ${event}: n8n not reachable (${err.name === "TimeoutError" ? "timeout" : err.message})`);
      return { sent: false, reason: err.message };
    });
}

// ---------- small helpers used by the hooks ----------

// "0300-1234567" -> "923001234567" (Pakistan). Anything else: digits only.
export function toWhatsAppNumber(phone = "") {
  let d = String(phone).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("03")) d = "92" + d.slice(1);
  if (d.length === 10 && d.startsWith("3")) d = "92" + d;
  return d;
}

export function whatsAppLink(phone, text = "") {
  const n = toWhatsAppNumber(phone);
  if (!n) return "";
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

// Office hours in Pakistan time. BUSINESS_HOURS="9-21" means 9:00 to 20:59 is "open".
export function isAfterHours(date = new Date()) {
  const [start, end] = String(process.env.BUSINESS_HOURS || "9-21").split("-").map(Number);
  const tz = process.env.BUSINESS_TIMEZONE || "Asia/Karachi";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(date));
  return hour < start || hour >= end;
}
