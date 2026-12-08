// Trips slice (Person 1): public read routes + review submission. Admin routes come in the next step.
// Every response uses ok()/fail() from utils/respond.js: { success, data } or { success:false, message }.
import mongoose from "mongoose";
import Trip from "../../models/Trip.js";
import Departure from "../../models/Departure.js";
import Review from "../../models/Review.js";
import Destination from "../../models/Destination.js";
import GalleryImage from "../../models/GalleryImage.js";
import { ok, fail } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";
import { calculatePricePerPerson } from "../../utils/pricing.js";
import { onReviewCreated } from "../automation/hooks.js";

// Fields the trip LIST does not need (kept for the detail page only).
const LIST_HIDE = "-businessId -__v -overview -itinerary -faqs -inclusions -exclusions";
const HIDE = "-businessId -__v";

// ---- small safe helpers: query values must be plain strings (blocks ?region[$ne]=x tricks) ----
const str = (v) => (typeof v === "string" ? v.trim() : "");
const num = (v) => {
  const s = str(v);
  const n = Number(s);
  return s !== "" && Number.isFinite(n) ? n : null;
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "From Rs. X per person" = the price for the biggest group (12). Uses Person 2's formula (utils/pricing.js).
const withPrice = (t) => ({ ...t, fromPrice: calculatePricePerPerson(t, 12) });

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const SORTS = {
  price_asc: (a, b) => a.fromPrice - b.fromPrice,
  price_desc: (a, b) => b.fromPrice - a.fromPrice,
  duration_asc: (a, b) => a.durationDays - b.durationDays,
  duration_desc: (a, b) => b.durationDays - a.durationDays,
  newest: byNewest,
  featured: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || byNewest(a, b), // default
};

// GET /api/trips?region&tripType&category&season&maxPrice&minDays&maxDays&isByAir&sort
// sort: featured (default) | price_asc | price_desc | duration_asc | duration_desc | newest
// maxPrice compares with fromPrice. Small data set, so filtering and sorting prices in JS is fine.
export async function listTrips(req, res) {
  const q = req.query;
  const filter = { businessId: businessIdFor(req), isActive: true };

  for (const key of ["region", "tripType", "category"]) {
    const v = str(q[key]).toLowerCase();
    if (v) filter[key] = v;
  }
  const season = str(q.season);
  if (season) filter.seasons = new RegExp(`^${escapeRegex(season)}$`, "i"); // case-insensitive match

  const minDays = num(q.minDays);
  const maxDays = num(q.maxDays);
  if (minDays !== null || maxDays !== null) {
    filter.durationDays = {};
    if (minDays !== null) filter.durationDays.$gte = minDays;
    if (maxDays !== null) filter.durationDays.$lte = maxDays;
  }
  const air = str(q.isByAir).toLowerCase();
  if (air === "true") filter.isByAir = true;
  if (air === "false") filter.isByAir = false;

  let trips = (await Trip.find(filter).select(LIST_HIDE).lean()).map(withPrice);
  const maxPrice = num(q.maxPrice);
  if (maxPrice !== null) trips = trips.filter((t) => t.fromPrice <= maxPrice);
  trips.sort(SORTS[str(q.sort)] || SORTS.featured);
  return ok(res, trips);
}

// GET /api/trips/:slug
export async function getTrip(req, res) {
  const slug = str(req.params.slug).toLowerCase();
  const trip = await Trip.findOne({ businessId: businessIdFor(req), slug, isActive: true }).select(HIDE).lean();
  if (!trip) return fail(res, "Trip not found", 404);
  return ok(res, withPrice(trip));
}

// GET /api/departures?tripId=   (upcoming ones only; "closed" hidden; "full" shown so the page can say sold out)
export async function listDepartures(req, res) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const filter = { businessId: businessIdFor(req), status: { $ne: "closed" }, startDate: { $gte: startOfToday } };

  const tripId = str(req.query.tripId);
  if (tripId) {
    if (!mongoose.isValidObjectId(tripId)) return fail(res, "Invalid tripId", 400);
    filter.tripId = tripId;
  }
  const departures = await Departure.find(filter).select(HIDE).sort({ startDate: 1 }).lean();
  return ok(res, departures);
}

// GET /api/destinations
export async function listDestinations(req, res) {
  const items = await Destination.find({ businessId: businessIdFor(req) }).select(HIDE).sort({ _id: 1 }).lean();
  return ok(res, items);
}

// GET /api/gallery?region=
export async function listGallery(req, res) {
  const filter = { businessId: businessIdFor(req), isActive: true };
  const region = str(req.query.region).toLowerCase();
  if (region) filter.region = region;
  const items = await GalleryImage.find(filter).select(HIDE).sort({ createdAt: -1 }).lean();
  return ok(res, items);
}

// GET /api/reviews?tripId=   (approved only)
export async function listReviews(req, res) {
  const filter = { businessId: businessIdFor(req), isApproved: true };
  const tripId = str(req.query.tripId);
  if (tripId) {
    if (!mongoose.isValidObjectId(tripId)) return fail(res, "Invalid tripId", 400);
    filter.tripId = tripId;
  }
  const reviews = await Review.find(filter).select(HIDE).sort({ createdAt: -1 }).limit(100).lean();
  return ok(res, reviews);
}

// POST /api/reviews   body: { tripId?, authorName, authorRole?, rating, comment }  -> saved as pending
export async function createReview(req, res) {
  const b = req.body || {};
  const authorName = str(b.authorName);
  const authorRole = str(b.authorRole);
  const comment = str(b.comment);
  const rating = Number(b.rating);

  if (!authorName) return fail(res, "Please enter your name", 400);
  if (authorName.length > 100 || authorRole.length > 100) return fail(res, "Name or role is too long", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(res, "Please choose a rating from 1 to 5", 400);
  if (!comment) return fail(res, "Please write a short review", 400);
  if (comment.length > 1000) return fail(res, "Review is too long (max 1000 characters)", 400);

  let tripId;
  const rawTripId = str(b.tripId);
  if (rawTripId) {
    if (!mongoose.isValidObjectId(rawTripId)) return fail(res, "Invalid tripId", 400);
    if (!(await Trip.exists({ _id: rawTripId, businessId: businessIdFor(req) }))) return fail(res, "Trip not found", 404);
    tripId = rawTripId;
  }
  const review = await Review.create({ businessId: businessIdFor(req), tripId, authorName, authorRole, rating, comment, isApproved: false });
  onReviewCreated(review); // n8n: tell the owner there is a review to approve
  return ok(res, { message: "Thank you! Your review will appear once the owner approves it." }, 201);
}
