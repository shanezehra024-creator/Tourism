// The chatbot. Two modes, chosen by server/.env:
//   no AI_API_KEY  -> multilingual search (English, Urdu, Roman Urdu) over FAQs, trips and contact info, or hand-off
//   AI_API_KEY set -> same search finds the facts, then the model writes the reply in the visitor's language.
//                     If the model fails, is slow, or invents a number, the no-key reply is used.
// Questions with no good match are NEVER sent to the model: they are handed off to the team.
import KnowledgeEntry from "../../models/KnowledgeEntry.js";
import Settings from "../../models/Settings.js";
import Trip from "../../models/Trip.js";
import Departure from "../../models/Departure.js";
import { detectLanguage } from "./text.js";
import { findAnswer } from "./retrieval.js";
import { buildReply } from "./replies.js";
import { aiEnabled, callModel } from "./provider.js";
import { replyIsSafe } from "./guardrails.js";

async function loadData(businessId) {
  const [faqs, trips, settings, departures] = await Promise.all([
    KnowledgeEntry.find({ businessId, isActive: true }).select("question answer category").lean(),
    Trip.find({ businessId, isActive: true })
      .select("slug title region tripType category seasons durationDays basePricePerPerson summary activities isActive").lean(),
    Settings.findOne({ businessId }).lean(),
    Departure.find({ businessId, status: "open", startDate: { $gte: new Date() }, seatsLeft: { $gt: 0 } })
      .sort({ startDate: 1 }).select("tripId startDate seatsLeft").lean(),
  ]);
  return { faqs, trips, settings: settings || {}, departures };
}

const LANG_NAME = { en: "English", "roman-ur": "Roman Urdu (Urdu written in English letters)", ur: "Urdu (Urdu script)" };

// answer(message) -> { reply, handedOff, language, source }
export async function answerMessage(message, { businessId = "main" } = {}) {
  const lang = detectLanguage(message);
  const data = await loadData(businessId);
  const nextDeparture = (trip) => data.departures.find((d) => String(d.tripId) === String(trip._id)) || null;

  const match = findAnswer(message, data);
  const plain = buildReply(match, { lang, settings: data.settings, nextDeparture, trips: data.trips });
  const handedOff = match.type === "handoff";
  const result = { reply: plain, handedOff, language: lang, source: "search", match: match.type };

  // Model mode: only to re-phrase a real match (never for hand-offs or one-line greetings).
  if (!aiEnabled() || handedOff || ["greeting", "thanks"].includes(match.type)) return result;
  try {
    const facts = plain;
    const { text } = await callModel({
      system:
        `You are the website assistant of ${data.settings.businessName || "Northern Trails"}, a tour company in northern Pakistan. ` +
        `Answer ONLY from the FACTS. Never add prices, dates, seat counts, phone numbers or promises that are not in the FACTS. ` +
        `You cannot confirm bookings: a booking is only a request that the team approves. Keep links exactly as written. ` +
        `Reply in ${LANG_NAME[lang]}, friendly, at most 90 words, plain text.`,
      prompt: `FACTS:\n${facts}\n\nVISITOR: ${message}`,
    });
    if (replyIsSafe(text, facts)) return { ...result, reply: text, source: "model" };
    console.warn("[chat] model reply rejected by guardrail, using search answer");
  } catch (err) {
    console.warn(`[chat] model failed (${err.message}), using search answer`);
  }
  return result;
}
