// WhatsApp bot: customers message your WhatsApp number, our chatbot answers (English, Urdu, Roman Urdu).
// WAHA sends every message to POST /api/whatsapp/webhook. We answer with the same engine as the site chat.
// When the bot can't answer, or the customer asks for a person, it says so, alerts the owner on WhatsApp
// and stays quiet in that chat for WHATSAPP_HANDOFF_HOURS so your team can reply from the phone.
// If your team replies from the phone first, the bot also steps back in that chat.
import { answer } from "../content/chat.js";
import { detectLanguage } from "../ai/text.js";
import { onChatMessage } from "../automation/hooks.js";
import { DEFAULT_BUSINESS_ID } from "../../utils/business.js";
import { whatsappConfig } from "./config.js";
import { sendText, sendSeen, sentByUs } from "./api.js";
import { whatsappOwnerHandoff } from "./notify.js";

// Same idea as the Chatwoot bot: "talk to a human", "insaan se baat", Urdu "انسان"/"نمائندہ"
const HUMAN_RE = /\b(human|real person|live agent|representative|(talk|speak|chat) (to|with) (an? |the |your )?(agent|person|team|someone|staff|owner)|insaan|insan|banday|bande se|team se baat|call me|call kar)\b|انسان|نمائندہ/i;

const HUMAN_REPLY = {
  en: "Sure, I've told our team. Someone will reply to you here soon.",
  "roman-ur": "Zaroor, main ne team ko bata diya hai. Koi jald yahin jawab dega.",
  ur: "ضرور، میں نے ٹیم کو بتا دیا ہے۔ کوئی جلد یہیں جواب دے گا۔",
};
const MEDIA_REPLY =
  "Thanks! I can only read typed messages, so I've passed this to our team and someone will reply soon.\nShukriya! Main sirf likha hua message parh sakta hoon, team jald jawab degi.";

const seen = new Set(); // WAHA may send the same message twice (e.g. "message" and "message.any")
function firstTime(id) {
  if (!id) return true;
  if (seen.has(id)) return false;
  seen.add(id);
  if (seen.size > 2000) seen.delete(seen.values().next().value);
  return true;
}

const quietUntil = new Map(); // chatId -> time the bot may speak again
const isQuiet = (chatId) => (quietUntil.get(chatId) || 0) > Date.now();
function goQuiet(chatId, hours) {
  quietUntil.set(chatId, Date.now() + hours * 3600_000);
  if (quietUntil.size > 5000) quietUntil.delete(quietUntil.keys().next().value);
}

// Only one-to-one chats with people: no groups, channels or status updates.
const personalChat = (id) => /@(c\.us|s\.whatsapp\.net|lid)$/.test(String(id || "")) && !/^status@/.test(id);
const senderName = (p) => p._data?.notifyName || p._data?.Info?.PushName || p._data?.pushName || "";

// Returns what it did (for tests and logs). Never throws.
export async function handleEvent(body = {}, deps = {}) {
  const {
    answerFn = answer,
    reply = sendText,
    markRead = sendSeen,
    alertOwner = whatsappOwnerHandoff,
    hook = onChatMessage,
    config = whatsappConfig(),
    wasOurs = sentByUs,
  } = deps;
  const p = body.payload || {};
  try {
    if (!["message", "message.any"].includes(body.event)) return { action: "ignored", why: "event" };
    if (body.session && body.session !== config.session) return { action: "ignored", why: "other session" };

    if (p.fromMe) {
      // Your team typed in this chat from the business phone: let them handle it.
      const chatId = p.to;
      if (personalChat(chatId) && !wasOurs(chatId, p.body || "")) {
        goQuiet(chatId, config.handoffHours);
        return { action: "team-took-over" };
      }
      return { action: "ignored", why: "our own message" };
    }

    const chatId = p.from;
    if (!personalChat(chatId)) return { action: "ignored", why: "group or channel" };
    if (config.ownerNumber && chatId.split("@")[0] === config.ownerNumber) return { action: "ignored", why: "owner" };
    if (p.timestamp && Date.now() / 1000 - Number(p.timestamp) > 15 * 60) return { action: "ignored", why: "old message" };
    if (!firstTime(p.id)) return { action: "ignored", why: "duplicate" };
    if (isQuiet(chatId)) return { action: "ignored", why: "team is handling it" };

    const text = String(p.body || "").trim();
    const name = senderName(p);
    markRead(chatId);

    if (!text) {
      if (!p.hasMedia) return { action: "ignored", why: "empty" };
      await reply(chatId, MEDIA_REPLY);
      goQuiet(chatId, config.handoffHours);
      alertOwner({ chatId, name, question: "", why: "sent a voice note or picture" });
      return { action: "handoff", why: "media" };
    }

    const businessId = DEFAULT_BUSINESS_ID;
    if (HUMAN_RE.test(text)) {
      await reply(chatId, HUMAN_REPLY[detectLanguage(text)] || HUMAN_REPLY.en);
      goQuiet(chatId, config.handoffHours);
      alertOwner({ chatId, name, question: text, why: "asked for a person" });
      return { action: "handoff", why: "asked for a person" };
    }

    const { reply: botText, handedOff, language } = await answerFn(text.slice(0, 500), { businessId });
    await reply(chatId, botText);
    hook({ question: text, answered: !handedOff, businessId, channel: "whatsapp", language, conversationId: chatId });
    if (handedOff) {
      goQuiet(chatId, config.handoffHours);
      alertOwner({ chatId, name, question: text, why: "the bot had no answer" });
      return { action: "handoff", why: "bot had no answer" };
    }
    return { action: "answered" };
  } catch (err) {
    console.warn(`[whatsapp] could not handle message: ${err.message}`);
    // If we can't answer, at least make sure a person hears about it.
    if (!p.fromMe && personalChat(p.from)) {
      goQuiet(p.from, config.handoffHours);
      alertOwner({ chatId: p.from, name: senderName(p), question: p.body, why: "the bot had a problem" });
    }
    return { action: "error", why: err.message };
  }
}

export const _test = { HUMAN_RE, seen, quietUntil };
