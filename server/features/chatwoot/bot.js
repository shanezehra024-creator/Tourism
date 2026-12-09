// Chatwoot Agent Bot: our existing chatbot answers first, the team takes over when it can't.
// Chatwoot sends every visitor message to POST /api/chatwoot/webhook. While the conversation is
// "pending" (the bot's turn) we answer with the same engine as the site chat. If the engine hands off,
// or the visitor asks for a person, the conversation is switched to "open" so the team sees it in Chatwoot.
import { answer } from "../content/chat.js";
import { detectLanguage } from "../ai/text.js";
import { onChatMessage } from "../automation/hooks.js";
import { DEFAULT_BUSINESS_ID } from "../../utils/business.js";
import { sendReply, handToTeam } from "./api.js";

// "talk to a human", "live agent", "insaan se baat", "banday se baat", "team se baat", Urdu "انسان"/"نمائندہ"
const HUMAN_RE = /\b(human|real person|live agent|representative|(talk|speak|chat) (to|with) (an? |the |your )?(agent|person|team|someone|staff)|insaan|insan|banday|bande se|team se baat)\b|انسان|نمائندہ/i;

const HUMAN_REPLY = {
  en: "Sure, I'm connecting you to our team now. Someone will reply here soon.",
  "roman-ur": "Zaroor, main aap ko team se mila raha hoon. Koi jald yahin jawab dega.",
  ur: "ضرور، میں آپ کو ٹیم سے ملا رہا ہوں۔ کوئی جلد یہیں جواب دے گا۔",
};

const seen = new Set(); // Chatwoot may retry a webhook; answer each message once
function firstTime(id) {
  if (!id) return true;
  if (seen.has(id)) return false;
  seen.add(id);
  if (seen.size > 2000) seen.delete(seen.values().next().value);
  return true;
}

// Returns what it did (for tests and logs). Never throws.
export async function handleEvent(payload = {}, deps = {}) {
  const { answerFn = answer, reply = sendReply, handoff = handToTeam, hook = onChatMessage, accountIdFallback = "" } = deps;
  try {
    if (payload.event !== "message_created") return { action: "ignored", why: "event" };
    if (payload.message_type !== "incoming" || payload.private) return { action: "ignored", why: "not a visitor message" };
    const conversation = payload.conversation || {};
    if (conversation.status && conversation.status !== "pending") return { action: "ignored", why: "team is handling it" };
    const text = String(payload.content || "").trim();
    const accountId = payload.account?.id || accountIdFallback;
    const conversationId = conversation.id ?? conversation.display_id;
    if (!text || !accountId || conversationId == null) return { action: "ignored", why: "missing data" };
    if (!firstTime(payload.id)) return { action: "ignored", why: "duplicate" };

    const businessId = DEFAULT_BUSINESS_ID;
    if (HUMAN_RE.test(text)) {
      await reply(accountId, conversationId, HUMAN_REPLY[detectLanguage(text)] || HUMAN_REPLY.en);
      await handoff(accountId, conversationId);
      return { action: "handoff", why: "asked for a person" };
    }

    const { reply: text2, handedOff, language } = await answerFn(text.slice(0, 500), { businessId });
    await reply(accountId, conversationId, text2);
    hook({ question: text, answered: !handedOff, businessId, channel: "chatwoot", language, conversationId: String(conversationId) });
    if (handedOff) {
      await handoff(accountId, conversationId);
      return { action: "handoff", why: "bot had no answer" };
    }
    return { action: "answered" };
  } catch (err) {
    console.warn(`[chatwoot] could not handle message: ${err.message}`);
    // If we can't answer, at least make sure a person sees it.
    try {
      const accountId = payload.account?.id || accountIdFallback;
      const conversationId = payload.conversation?.id;
      if (accountId && conversationId != null) await handoff(accountId, conversationId);
    } catch { /* Chatwoot unreachable; nothing more to do */ }
    return { action: "error", why: err.message };
  }
}

export const _test = { HUMAN_RE, seen };
