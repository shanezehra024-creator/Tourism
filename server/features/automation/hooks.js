// One place for every "tell n8n" call, so the existing controllers only need ONE line each.
// Every function here is safe to call without await: it never throws and never blocks the reply.

import Trip from "../../models/Trip.js";
import Departure from "../../models/Departure.js";
import Settings from "../../models/Settings.js";
import FaqSuggestion from "../../models/FaqSuggestion.js";
import { notifyAutomation, whatsAppLink, isAfterHours } from "../../utils/automation.js";
import { whatsappOwnerNewRequest, whatsappCustomerStatus } from "../whatsapp/notify.js";

const safe = (name, fn) =>
  Promise.resolve()
    .then(fn)
    .catch((err) => {
      console.warn(`[automation] ${name} skipped: ${err.message}`);
      return null;
    });

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }) : "";

async function businessInfo(businessId) {
  const s = await Settings.findOne({ businessId }).lean();
  return { name: s?.businessName || "Northern Trails", phone: s?.phone || "", whatsapp: s?.whatsapp || "", email: s?.email || "" };
}

// Turns a TripRequest into the JSON n8n receives (trip title and date looked up, plus a one-tap WhatsApp link).
export async function requestPayload(request) {
  const r = request.toObject ? request.toObject() : request;
  const businessId = r.businessId || "main";
  const [trip, departure, business] = await Promise.all([
    r.tripId ? Trip.findOne({ _id: r.tripId, businessId }).select("title slug").lean() : null,
    r.departureId ? Departure.findOne({ _id: r.departureId, businessId }).select("startDate seatsLeft").lean() : null,
    businessInfo(businessId),
  ]);
  const tripTitle = trip?.title || "General enquiry";
  const greeting = `Assalam o Alaikum ${r.customerName}, this is ${business.name} about your request for ${tripTitle}.`;
  return {
    id: String(r._id),
    status: r.status,
    customerName: r.customerName,
    phone: r.phone,
    email: r.email || "",
    groupSize: r.groupSize,
    notes: r.notes || "",
    estimatedPricePerPerson: r.estimatedPricePerPerson || 0,
    estimatedTotal: (r.estimatedPricePerPerson || 0) * (r.groupSize || 0),
    trip: { id: r.tripId ? String(r.tripId) : null, title: tripTitle, slug: trip?.slug || "" },
    departure: departure ? { id: String(departure._id), startDate: departure.startDate, startDateText: fmtDate(departure.startDate), seatsLeft: departure.seatsLeft } : null,
    whatsappLink: whatsAppLink(r.phone, greeting),
    adminUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/admin`,
    createdAt: r.createdAt,
    business,
  };
}

// 1) after a booking request is saved
export const onRequestCreated = (request) =>
  safe("request.created", async () => {
    const data = await requestPayload(request);
    whatsappOwnerNewRequest(data); // WhatsApp via WAHA, if set up (never throws)
    return notifyAutomation("request.created", data, { businessId: request.businessId || "main" });
  });

// 3) after an admin changes a request's status
export const onRequestStatusChanged = (request, previousStatus) =>
  safe("request.status_changed", async () => {
    if (previousStatus === request.status) return null;
    const data = { ...(await requestPayload(request)), previousStatus };
    whatsappCustomerStatus(data); // WhatsApp via WAHA, if set up (never throws)
    return notifyAutomation("request.status_changed", data, { businessId: request.businessId || "main" });
  });

// 8) after seats are taken from a departure. Fires once, when it crosses the line (e.g. 4 -> 3).
export const onSeatsChanged = (departure, seatsBefore) =>
  safe("departure.low_seats", async () => {
    const limit = Number(process.env.LOW_SEATS_THRESHOLD) || 3;
    const d = departure.toObject ? departure.toObject() : departure;
    const crossed = d.seatsLeft <= limit && (seatsBefore === undefined || seatsBefore > limit);
    if (!crossed) return null;
    const trip = await Trip.findOne({ _id: d.tripId, businessId: d.businessId || "main" }).select("title slug").lean();
    return notifyAutomation(
      "departure.low_seats",
      { id: String(d._id), seatsLeft: d.seatsLeft, totalSeats: d.totalSeats, startDate: d.startDate, startDateText: fmtDate(d.startDate), threshold: limit, trip: { title: trip?.title || "", slug: trip?.slug || "" } },
      { businessId: d.businessId || "main" }
    );
  });

// 9) after a visitor submits a review
export const onReviewCreated = (review) =>
  safe("review.created", async () => {
    const r = review.toObject ? review.toObject() : review;
    return notifyAutomation(
      "review.created",
      { id: String(r._id), authorName: r.authorName, rating: r.rating, comment: r.comment, adminUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/admin` },
      { businessId: r.businessId || "main" }
    );
  });

// 5) + 6) after the chatbot answers. answered=false means it had to hand off to the owner.
export const normalizeQuestion = (q = "") => String(q).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

export async function recordUnanswered({ question, businessId = "main", channel = "web", language = "" }) {
  const text = String(question || "").trim().slice(0, 300);
  const normalized = normalizeQuestion(text);
  if (normalized.length < 3) return null;
  return FaqSuggestion.findOneAndUpdate(
    { businessId, normalized, status: "new" },
    { $inc: { timesAsked: 1 }, $set: { lastAskedAt: new Date() }, $setOnInsert: { question: text, channel, language } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export const onChatMessage = ({ question, answered, businessId = "main", channel = "web", language = "", conversationId = "" }) =>
  safe("chat", async () => {
    const afterHours = isAfterHours();
    const jobs = [];
    if (afterHours) {
      jobs.push(notifyAutomation("chat.after_hours", { question: String(question).slice(0, 300), channel, conversationId, answered: !!answered }, { businessId }));
    }
    if (!answered) {
      const s = await recordUnanswered({ question, businessId, channel, language });
      if (s) {
        jobs.push(
          notifyAutomation(
            "chat.handoff",
            { suggestionId: String(s._id), question: s.question, timesAsked: s.timesAsked, channel, conversationId, afterHours, adminUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/admin` },
            { businessId }
          )
        );
      }
    }
    return Promise.all(jobs);
  });
