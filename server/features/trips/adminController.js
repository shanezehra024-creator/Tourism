// Owner-side routes for the Trips slice (Person 1). Every route sits behind requireAuth (see routes.js).
// Rules used here:
//  - every query is filtered by the logged-in user's businessId (data isolation)
//  - request bodies are copied field by field, never saved as-is
//  - seats are never edited directly: Person 2's booking logic owns seatsLeft (we only keep it consistent)
import mongoose from "mongoose";
import Trip from "../../models/Trip.js";
import Departure from "../../models/Departure.js";
import Review from "../../models/Review.js";
import Destination from "../../models/Destination.js";
import GalleryImage from "../../models/GalleryImage.js";
import TripRequest from "../../models/TripRequest.js";
import { ok } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";
import { calculatePricePerPerson } from "../../utils/pricing.js";

const REGIONS = ["hunza", "skardu", "ghizer", "astore", "diamer", "swat", "neelum", "naran", "chitral"];

// ---------- small helpers ----------
const httpError = (message, status = 400) => Object.assign(new Error(message), { status }); // errorHandler turns this into { success:false, message }
const str = (v, max = 1000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const has = (b, k) => Object.prototype.hasOwnProperty.call(b, k);
const flag = (v) => v === true || v === "true";
const checkId = (id) => { if (!mongoose.isValidObjectId(id)) throw httpError("Invalid id"); return id; };
const intIn = (v, min, max, label) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw httpError(`${label} must be a whole number from ${min} to ${max}`);
  return n;
};
const numMin = (v, min, label) => {
  const n = Number(v);
  if (v === "" || v === null || !Number.isFinite(n) || n < min) throw httpError(`${label} must be a number, ${min} or more`);
  return n;
};
const slugify = (v) => String(v || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const strList = (v, maxItems, maxLen) => (Array.isArray(v) ? v.map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems) : []);
// photos: only our own uploads/site images or https links (blocks javascript: and data: links)
const imagePaths = (v, max) =>
  (Array.isArray(v) ? v : []).map((x) => str(x, 500)).filter((p) => /^(\/uploads\/|\/images\/|https:\/\/)/.test(p)).slice(0, max);
const duplicate = (err, message) => (err?.code === 11000 ? httpError(message, 409) : err);

// ---------- TRIPS ----------
function tripFields(b) {
  const out = {};
  if (has(b, "title")) out.title = str(b.title, 150);
  if (has(b, "slug")) out.slug = slugify(b.slug);
  for (const k of ["region", "tripType", "category"]) if (has(b, k)) out[k] = str(b[k], 30).toLowerCase();
  if (has(b, "durationDays")) out.durationDays = intIn(b.durationDays, 1, 60, "Duration (days)");
  if (has(b, "basePricePerPerson")) out.basePricePerPerson = numMin(b.basePricePerPerson, 0, "Base price per person");
  if (has(b, "sharedCost")) out.sharedCost = numMin(b.sharedCost, 0, "Shared cost");
  if (has(b, "seasons")) out.seasons = strList(b.seasons, 12, 40);
  for (const k of ["isByAir", "isFeatured", "isActive"]) if (has(b, k)) out[k] = flag(b[k]);
  if (has(b, "summary")) out.summary = str(b.summary, 500);
  if (has(b, "overview")) out.overview = str(b.overview, 8000);
  if (has(b, "itinerary"))
    out.itinerary = (Array.isArray(b.itinerary) ? b.itinerary : []).slice(0, 30)
      .map((d, i) => ({ day: Number(d?.day) || i + 1, title: str(d?.title, 150), description: str(d?.description, 2000) }))
      .filter((d) => d.title || d.description);
  for (const k of ["inclusions", "exclusions", "activities"]) if (has(b, k)) out[k] = strList(b[k], 40, 200);
  if (has(b, "faqs"))
    out.faqs = (Array.isArray(b.faqs) ? b.faqs : []).slice(0, 30)
      .map((f) => ({ question: str(f?.question, 300), answer: str(f?.answer, 2000) })).filter((f) => f.question && f.answer);
  if (has(b, "images")) out.images = imagePaths(b.images, 12);
  return out;
}

export async function listAdminTrips(req, res) {
  const trips = await Trip.find({ businessId: businessIdFor(req) }).select("-__v -businessId").sort({ createdAt: -1 }).lean();
  return ok(res, trips.map((t) => ({ ...t, fromPrice: calculatePricePerPerson(t, 12) })));
}

export async function createTrip(req, res) {
  const data = tripFields(req.body || {});
  if (!data.title) throw httpError("Please enter a trip title");
  if (!data.slug) data.slug = slugify(data.title);
  try {
    const trip = await Trip.create({ ...data, businessId: businessIdFor(req) });
    return ok(res, trip, 201);
  } catch (err) {
    throw duplicate(err, "Another trip already uses that web address (slug). Change the title or the slug.");
  }
}

export async function updateTrip(req, res) {
  const data = tripFields(req.body || {});
  if (has(data, "title") && !data.title) throw httpError("Please enter a trip title");
  if (has(data, "slug") && !data.slug) delete data.slug;
  try {
    const trip = await Trip.findOneAndUpdate(
      { _id: checkId(req.params.id), businessId: businessIdFor(req) },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!trip) throw httpError("Trip not found", 404);
    return ok(res, trip);
  } catch (err) {
    throw duplicate(err, "Another trip already uses that web address (slug). Change the title or the slug.");
  }
}

export async function deleteTrip(req, res) {
  const businessId = businessIdFor(req);
  const _id = checkId(req.params.id);
  if (!(await Trip.exists({ _id, businessId }))) throw httpError("Trip not found", 404);
  if (await TripRequest.exists({ tripId: _id, businessId }))
    throw httpError("This trip has booking requests, so it cannot be deleted. Hide it instead (untick Active).", 409);
  await Departure.deleteMany({ tripId: _id, businessId });
  await Review.deleteMany({ tripId: _id, businessId });
  await Trip.deleteOne({ _id, businessId });
  return ok(res, { deleted: true });
}

// ---------- DEPARTURES ----------
export async function listAdminDepartures(req, res) {
  const filter = { businessId: businessIdFor(req) };
  const tripId = str(req.query.tripId);
  if (tripId) filter.tripId = checkId(tripId);
  return ok(res, await Departure.find(filter).select("-__v -businessId").sort({ startDate: -1 }).lean());
}

export async function createDeparture(req, res) {
  const b = req.body || {};
  const tripId = checkId(str(b.tripId));
  const startDate = new Date(str(b.startDate, 40));
  if (Number.isNaN(startDate.getTime())) throw httpError("Please choose a valid start date");
  const totalSeats = intIn(b.totalSeats, 1, 500, "Total seats");
  const businessId = businessIdFor(req);
  if (!(await Trip.exists({ _id: tripId, businessId }))) throw httpError("Trip not found", 404);
  const status = b.status === "closed" ? "closed" : "open";
  const departure = await Departure.create({ businessId, tripId, startDate, totalSeats, seatsLeft: totalSeats, status });
  return ok(res, departure, 201);
}

export async function updateDeparture(req, res) {
  const b = req.body || {};
  const businessId = businessIdFor(req);
  const departure = await Departure.findOne({ _id: checkId(req.params.id), businessId });
  if (!departure) throw httpError("Departure not found", 404);

  if (has(b, "startDate")) {
    const d = new Date(str(b.startDate, 40));
    if (Number.isNaN(d.getTime())) throw httpError("Please choose a valid start date");
    departure.startDate = d;
  }
  if (has(b, "totalSeats")) {
    const total = intIn(b.totalSeats, 1, 500, "Total seats");
    const booked = departure.totalSeats - departure.seatsLeft; // seats already taken by approved bookings stay taken
    if (total < booked) throw httpError(`${booked} seats are already booked, so total seats cannot be below ${booked}.`);
    departure.totalSeats = total;
    departure.seatsLeft = total - booked;
  }
  const wantClosed = has(b, "status") ? b.status === "closed" : departure.status === "closed";
  departure.status = wantClosed ? "closed" : departure.seatsLeft === 0 ? "full" : "open"; // "full" is automatic
  await departure.save();
  return ok(res, departure);
}

export async function deleteDeparture(req, res) {
  const businessId = businessIdFor(req);
  const _id = checkId(req.params.id);
  if (!(await Departure.exists({ _id, businessId }))) throw httpError("Departure not found", 404);
  if (await TripRequest.exists({ departureId: _id, businessId, status: { $in: ["pending", "approved"] } }))
    throw httpError("This date has booking requests. Close it instead of deleting it.", 409);
  await Departure.deleteOne({ _id, businessId });
  return ok(res, { deleted: true });
}

// ---------- REVIEWS ----------
export async function listAdminReviews(req, res) {
  const filter = { businessId: businessIdFor(req) };
  const status = str(req.query.status, 20);
  if (status === "pending") filter.isApproved = false;
  if (status === "approved") filter.isApproved = true;
  return ok(res, await Review.find(filter).select("-__v -businessId").sort({ createdAt: -1 }).limit(300).lean());
}

export async function setReviewApproval(req, res) {
  const id = checkId(req.params.id);
  const isApproved = (req.body || {}).isApproved;
  if (typeof isApproved !== "boolean") throw httpError("isApproved must be true or false");
  const review = await Review.findOneAndUpdate({ _id: id, businessId: businessIdFor(req) }, { $set: { isApproved } }, { new: true });
  if (!review) throw httpError("Review not found", 404);
  return ok(res, review);
}

export async function deleteReview(req, res) {
  const r = await Review.deleteOne({ _id: checkId(req.params.id), businessId: businessIdFor(req) });
  if (!r.deletedCount) throw httpError("Review not found", 404);
  return ok(res, { deleted: true });
}

// ---------- DESTINATIONS ----------
function destinationFields(b) {
  const out = {};
  if (has(b, "name")) out.name = str(b.name, 100);
  if (has(b, "slug")) out.slug = slugify(b.slug);
  if (has(b, "tagline")) out.tagline = str(b.tagline, 200);
  if (has(b, "region")) {
    out.region = str(b.region, 30).toLowerCase();
    if (!REGIONS.includes(out.region)) throw httpError("Please choose a region from the list");
  }
  if (has(b, "image")) out.image = imagePaths([b.image], 1)[0] || "";
  if (has(b, "highlights")) out.highlights = strList(b.highlights, 8, 60);
  return out;
}
const destinationDup = "Another destination already uses that web address (slug). Change the name or the slug.";

export async function listAdminDestinations(req, res) {
  return ok(res, await Destination.find({ businessId: businessIdFor(req) }).select("-__v -businessId").sort({ _id: 1 }).lean());
}
export async function createDestination(req, res) {
  const data = destinationFields(req.body || {});
  if (!data.name) throw httpError("Please enter a destination name");
  if (!data.region) throw httpError("Please choose a region");
  if (!data.slug) data.slug = slugify(data.name);
  try { return ok(res, await Destination.create({ ...data, businessId: businessIdFor(req) }), 201); }
  catch (err) { throw duplicate(err, destinationDup); }
}
export async function updateDestination(req, res) {
  const data = destinationFields(req.body || {});
  if (has(data, "name") && !data.name) throw httpError("Please enter a destination name");
  if (has(data, "slug") && !data.slug) delete data.slug;
  try {
    const d = await Destination.findOneAndUpdate({ _id: checkId(req.params.id), businessId: businessIdFor(req) }, { $set: data }, { new: true, runValidators: true });
    if (!d) throw httpError("Destination not found", 404);
    return ok(res, d);
  } catch (err) { throw duplicate(err, destinationDup); }
}
export async function deleteDestination(req, res) {
  const r = await Destination.deleteOne({ _id: checkId(req.params.id), businessId: businessIdFor(req) });
  if (!r.deletedCount) throw httpError("Destination not found", 404);
  return ok(res, { deleted: true });
}

// ---------- GALLERY ----------
function galleryFields(b, { requireUrl }) {
  const out = {};
  if (has(b, "url") || requireUrl) {
    const [url] = imagePaths([b.url], 1);
    if (!url) throw httpError("Please upload a photo first");
    out.url = url;
  }
  if (has(b, "caption")) out.caption = str(b.caption, 200);
  if (has(b, "region")) {
    out.region = str(b.region, 30).toLowerCase();
    if (out.region && !REGIONS.includes(out.region)) throw httpError("Please choose a region from the list");
  }
  if (has(b, "isActive")) out.isActive = flag(b.isActive);
  return out;
}
export async function listAdminGallery(req, res) {
  return ok(res, await GalleryImage.find({ businessId: businessIdFor(req) }).select("-__v -businessId").sort({ createdAt: -1 }).lean());
}
export async function createGalleryImage(req, res) {
  const data = galleryFields(req.body || {}, { requireUrl: true });
  return ok(res, await GalleryImage.create({ ...data, businessId: businessIdFor(req) }), 201);
}
export async function updateGalleryImage(req, res) {
  const data = galleryFields(req.body || {}, { requireUrl: false });
  const g = await GalleryImage.findOneAndUpdate({ _id: checkId(req.params.id), businessId: businessIdFor(req) }, { $set: data }, { new: true, runValidators: true });
  if (!g) throw httpError("Photo not found", 404);
  return ok(res, g);
}
export async function deleteGalleryImage(req, res) {
  const r = await GalleryImage.deleteOne({ _id: checkId(req.params.id), businessId: businessIdFor(req) });
  if (!r.deletedCount) throw httpError("Photo not found", 404);
  return ok(res, { deleted: true });
}
