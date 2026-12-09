// WhatsApp messages the server sends by itself (no n8n needed):
//   - owner: a new booking request, and "a WhatsApp customer needs a person"
//   - customer: their request was approved or declined
// Every function here never throws and never makes anyone wait. WAHA off = nothing happens.
import { whatsappConfig, wahaEnabled, chatIdFor } from "./config.js";
import { sendText } from "./api.js";

const quietly = (name, fn) =>
  Promise.resolve()
    .then(fn)
    .catch((err) => {
      console.warn(`[whatsapp] ${name} not sent: ${err.message}`);
      return { sent: false, reason: err.message };
    });

const plural = (n) => `${n} ${n === 1 ? "person" : "people"}`;
const money = (n) => `Rs. ${Number(n || 0).toLocaleString("en-US")}`;

export function ownerNewRequestText(d) {
  return [
    `🆕 New booking request`,
    ``,
    `Name: ${d.customerName}`,
    `Phone: ${d.phone}`,
    d.email ? `Email: ${d.email}` : null,
    `Trip: ${d.trip?.title || "General enquiry"}`,
    d.departure?.startDateText ? `Departure: ${d.departure.startDateText}` : null,
    `Group: ${plural(d.groupSize)}`,
    d.estimatedPricePerPerson ? `Estimate: ${money(d.estimatedPricePerPerson)} per person (${money(d.estimatedTotal)} total)` : null,
    d.notes ? `Notes: ${d.notes}` : null,
    ``,
    d.whatsappLink ? `Message them: ${d.whatsappLink}` : null,
    `Approve or decline: ${d.adminUrl}`,
  ].filter((l) => l !== null).join("\n");
}

export function customerStatusText(d) {
  const b = d.business || {};
  const name = b.name || "Northern Trails";
  const when = d.departure?.startDateText ? ` on ${d.departure.startDateText}` : "";
  const trip = d.trip?.title || "your trip";
  if (d.status === "approved") {
    return `Assalam o Alaikum ${d.customerName},\n\nGood news! Your request for ${trip}${when} for ${plural(d.groupSize)} has been approved and your seats are reserved. ✅\n\nWe will contact you shortly with payment and pickup details. You can reply here with any question.\n\n${name}`;
  }
  if (d.status === "declined") {
    return `Assalam o Alaikum ${d.customerName},\n\nThank you for choosing ${name}. Unfortunately we can't confirm your request for ${trip}${when} this time (the date may be full or unavailable).\n\nReply here and we'll gladly suggest another date or trip.\n\n${name}`;
  }
  return "";
}

// d = requestPayload(request) from automation/hooks.js
export const whatsappOwnerNewRequest = (d, { send = sendText, config = whatsappConfig() } = {}) =>
  quietly("owner alert", async () => {
    if (!wahaEnabled(config) || !config.ownerNumber) return { sent: false, reason: "off" };
    await send(`${config.ownerNumber}@c.us`, ownerNewRequestText(d));
    return { sent: true };
  });

export const whatsappCustomerStatus = (d, { send = sendText, config = whatsappConfig() } = {}) =>
  quietly("customer message", async () => {
    if (!wahaEnabled(config) || !config.notifyCustomers) return { sent: false, reason: "off" };
    const text = customerStatusText(d);
    if (!text) return { sent: false, reason: `no message for status ${d.status}` };
    const chatId = chatIdFor(d.phone);
    if (!chatId) return { sent: false, reason: "phone number looks wrong" };
    await send(chatId, text);
    return { sent: true };
  });

export const whatsappOwnerHandoff = ({ chatId, name, question, why }, { send = sendText, config = whatsappConfig() } = {}) =>
  quietly("handoff alert", async () => {
    if (!wahaEnabled(config) || !config.ownerNumber) return { sent: false, reason: "off" };
    const number = String(chatId).split("@")[0];
    const link = /@c\.us$/.test(chatId) ? `\nOpen chat: https://wa.me/${number}` : "";
    const text = `🙋 A WhatsApp customer needs a person (${why}).\n\nFrom: ${name ? `${name}, ` : ""}+${number}\nMessage: ${String(question || "(voice note / picture)").slice(0, 300)}${link}\n\nReply to them in WhatsApp on the business phone. The bot stays quiet in that chat for ${config.handoffHours} hours.`;
    await send(`${config.ownerNumber}@c.us`, text);
    return { sent: true };
  });
