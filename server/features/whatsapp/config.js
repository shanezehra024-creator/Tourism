// WhatsApp through WAHA (WhatsApp HTTP API, https://waha.devlike.pro), all settings from server/.env.
// Nothing set = WhatsApp is off and the site works exactly as before. See docs/WHATSAPP_WAHA_SETUP.md.
//   WAHA_URL                 where WAHA runs, e.g. http://localhost:3000
//   WAHA_API_KEY             the same key you gave WAHA when starting it
//   WAHA_SESSION             WAHA session name (default: default)
//   WHATSAPP_OWNER_NUMBER    owner's phone, e.g. 03001234567: gets new-request and "customer needs a person" alerts
//   WHATSAPP_NOTIFY_CUSTOMERS  on/off (default on): message the customer when a request is approved or declined
//   WHATSAPP_BOT             on/off (default on): our chatbot answers messages sent to the WhatsApp number
//   WAHA_WEBHOOK_KEY         any long random text, also at the end of WAHA's webhook URL (?key=...). Needed for the bot.
//   WHATSAPP_HANDOFF_HOURS   after a handoff (or after your team replies from the phone) the bot stays quiet in that chat this long (default 12)
import { toWhatsAppNumber } from "../../utils/automation.js";

const clean = (v) => String(v || "").trim();
const isOn = (v, dflt = true) => (clean(v) === "" ? dflt : !/^(off|false|0|no)$/i.test(clean(v)));

export const whatsappConfig = () => ({
  url: clean(process.env.WAHA_URL).replace(/\/+$/, ""),
  apiKey: clean(process.env.WAHA_API_KEY),
  session: clean(process.env.WAHA_SESSION) || "default",
  ownerNumber: toWhatsAppNumber(process.env.WHATSAPP_OWNER_NUMBER || ""),
  notifyCustomers: isOn(process.env.WHATSAPP_NOTIFY_CUSTOMERS),
  bot: isOn(process.env.WHATSAPP_BOT),
  webhookKey: clean(process.env.WAHA_WEBHOOK_KEY),
  handoffHours: Number(process.env.WHATSAPP_HANDOFF_HOURS) || 12,
  timeoutMs: Number(process.env.WAHA_TIMEOUT_MS) || 8000,
});

// WAHA can be reached at all (needed for anything WhatsApp).
export const wahaEnabled = (c = whatsappConfig()) => /^https?:\/\/[^\s/]+/i.test(c.url);

// The incoming-message bot also needs the webhook key, so nobody else can make our number send messages.
export const botEnabled = (c = whatsappConfig()) => wahaEnabled(c) && c.bot && !!c.webhookKey;

// "03001234567" -> "923001234567@c.us". Empty when the number looks wrong.
export function chatIdFor(phone) {
  const n = toWhatsAppNumber(phone);
  return n.length >= 10 && n.length <= 15 ? `${n}@c.us` : "";
}
