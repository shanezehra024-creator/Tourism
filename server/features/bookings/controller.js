import mongoose from "mongoose";
import Trip from "../../models/Trip.js";
import Departure from "../../models/Departure.js";
import TripRequest from "../../models/TripRequest.js";
import Review from "../../models/Review.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";
import { calculatePricePerPerson } from "../../utils/pricing.js";
import { notifyOwnerOfNewRequest } from "./notify.js";
import { onRequestCreated, onRequestStatusChanged, onSeatsChanged } from "../automation/hooks.js";

const STATUSES = ["pending", "approved", "declined", "contacted"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// An Error that the error middleware turns into a proper status code
const httpError = (message, status = 400) => Object.assign(new Error(message), { status });

// ---------------------------------------------------------------------------
// POST /api/trip-requests   (public, rate-limited)
// ---------------------------------------------------------------------------
export const createTripRequest = asyncHandler(async (req, res) => {
  const b = req.body || {};

  // Spam trap: the form has a hidden "website" field that humans never fill in.
  // Bots do. Pretend it worked and save nothing.
  if (b.website) return ok(res, { received: true }, 201);

  const businessId = businessIdFor(req);
  const errors = [];

  const customerName = typeof b.customerName === "string" ? b.customerName.trim() : "";
  if (customerName.length < 2 || customerName.length > 100) errors.push("Name must be 2 to 100 characters.");

  const phone = typeof b.phone === "string" ? b.phone.trim() : "";
  const phoneDigits = phone.replace(/\D/g, "").length;
  if (!/^\+?[0-9\s-]+$/.test(phone) || phoneDigits < 10 || phoneDigits > 13) {
    errors.push("Please enter a valid phone number.");
  }

  const email = typeof b.email === "string" ? b.email.trim() : "";
  if (email && (!EMAIL_RE.test(email) || email.length > 120)) errors.push("Please enter a valid email address.");

  const notes = typeof b.notes === "string" ? b.notes.trim() : "";
  if (notes.length > 1000) errors.push("Notes must be 1000 characters or fewer.");

  let budgetPerPerson;
  if (b.budgetPerPerson !== undefined && b.budgetPerPerson !== null && b.budgetPerPerson !== "") {
    budgetPerPerson = Number(b.budgetPerPerson);
    if (!Number.isFinite(budgetPerPerson) || budgetPerPerson < 0) errors.push("Budget must be a positive number.");
  }

  const hasTrip = b.tripId !== undefined && b.tripId !== null && b.tripId !== "";
  if (hasTrip && !mongoose.isValidObjectId(b.tripId)) errors.push("Invalid trip.");
  const hasDeparture = b.departureId !== undefined && b.departureId !== null && b.departureId !== "";
  if (hasDeparture && !mongoose.isValidObjectId(b.departureId)) errors.push("Invalid departure.");
  if (hasDeparture && !hasTrip) errors.push("A departure needs a trip.");

  // Trip bookings use the 2 to 12 group size from the price calculator. A general enquiry doesn't need one.
  let groupSize = hasTrip || b.groupSize !== undefined ? Number(b.groupSize) : 1;
  const minGroup = hasTrip ? 2 : 1;
  if (!Number.isInteger(groupSize) || groupSize < minGroup || groupSize > 12) {
    errors.push(`Group size must be a whole number from ${minGroup} to 12.`);
  }

  if (errors.length) return fail(res, errors.join(" "), 400);

  // ---- Look up the trip and departure. We never trust prices or ids from the browser. ----
  let trip = null;
  let departure = null;
  if (hasTrip) {
    trip = await Trip.findOne({ _id: b.tripId, businessId, isActive: true }).lean();
    if (!trip) return fail(res, "That trip was not found.", 404);
  }
  if (hasDeparture) {
    departure = await Departure.findOne({ _id: b.departureId, tripId: trip._id, businessId }).lean();
    if (!departure) return fail(res, "That departure was not found for this trip.", 404);
    if (departure.status === "closed") return fail(res, "That departure is closed for booking.", 400);
    if (departure.seatsLeft < groupSize) {
      return fail(
        res,
        departure.seatsLeft === 0
          ? "That departure is full."
          : `Only ${departure.seatsLeft} seat${departure.seatsLeft === 1 ? "" : "s"} left on that date.`,
        400
      );
    }
  }

  // The server calculates the price itself and ignores any price the browser sent.
  const estimatedPricePerPerson = trip ? calculatePricePerPerson(trip, groupSize) : 0;

  const request = await TripRequest.create({
    businessId,
    tripId: trip?._id,
    departureId: departure?._id,
    customerName,
    phone,
    email: email || undefined,
    groupSize,
    budgetPerPerson,
    notes: notes || undefined,
    estimatedPricePerPerson,
    // status is always "pending" (model default); the browser can't choose it
  });

  // Email in the background: the visitor should not wait for it, and a mail failure must not fail the request.
  notifyOwnerOfNewRequest(request.toObject(), trip, departure).catch((err) =>
    console.error("Owner email failed:", err.message)
  );
  onRequestCreated(request); // n8n alert, never blocks or fails the request

  return ok(res, request, 201);
});

// Adds a small `trip` and `departure` object to each request so the admin table can show names and dates.
async function withTripAndDeparture(requests, businessId) {
  const ids = (key) => [...new Set(requests.map((r) => r[key]).filter(Boolean).map(String))];
  const [trips, departures] = await Promise.all([
    Trip.find({ _id: { $in: ids("tripId") }, businessId }).select("title slug").lean(),
    Departure.find({ _id: { $in: ids("departureId") }, businessId })
      .select("startDate seatsLeft totalSeats status")
      .lean(),
  ]);
  const tripById = new Map(trips.map((t) => [String(t._id), t]));
  const departureById = new Map(departures.map((d) => [String(d._id), d]));
  return requests.map((r) => ({
    ...r,
    trip: tripById.get(String(r.tripId)) || null,
    departure: departureById.get(String(r.departureId)) || null,
  }));
}

// ---------------------------------------------------------------------------
// GET /api/admin/trip-requests?status=pending     (login required)
// ---------------------------------------------------------------------------
export const listTripRequests = asyncHandler(async (req, res) => {
  const businessId = businessIdFor(req);
  const { status } = req.query;
  if (status && !STATUSES.includes(status)) return fail(res, `Status must be one of: ${STATUSES.join(", ")}`, 400);

  const requests = await TripRequest.find({ businessId, ...(status ? { status } : {}) })
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  return ok(res, await withTripAndDeparture(requests, businessId));
});

// ---------------------------------------------------------------------------
// Seat logic. Both helpers are ATOMIC: the database checks and changes the seat count in one
// step, so two owners clicking "Approve" at the same moment can never oversell a departure.
// ---------------------------------------------------------------------------
async function takeSeats(departureId, businessId, count) {
  const departure = await Departure.findOneAndUpdate(
    { _id: departureId, businessId, status: { $ne: "closed" }, seatsLeft: { $gte: count } },
    { $inc: { seatsLeft: -count } },
    { new: true }
  );

  if (!departure) {
    // Work out why, so the owner sees a useful message
    const current = await Departure.findOne({ _id: departureId, businessId });
    if (!current) throw httpError("The departure for this request no longer exists.", 404);
    if (current.status === "closed") throw httpError("That departure is closed.", 400);
    throw httpError(`Not enough seats: ${current.seatsLeft} left, this request needs ${count}.`, 400);
  }

  if (departure.seatsLeft === 0) {
    await Departure.updateOne({ _id: departureId, businessId, seatsLeft: 0 }, { $set: { status: "full" } });
  }
  onSeatsChanged(departure, departure.seatsLeft + count); // n8n low-seats alert when it drops to 3 or fewer
}

async function giveSeatsBack(departureId, businessId, count) {
  // Add the seats back but never go above totalSeats
  await Departure.updateOne({ _id: departureId, businessId }, [
    { $set: { seatsLeft: { $min: ["$totalSeats", { $add: ["$seatsLeft", count] }] } } },
  ]);
  // A full departure with seats free again becomes open
  await Departure.updateOne(
    { _id: departureId, businessId, status: "full", seatsLeft: { $gt: 0 } },
    { $set: { status: "open" } }
  );
}

// ---------------------------------------------------------------------------
// PATCH /api/admin/trip-requests/:id/status    body: { status }     (login required)
//   -> becoming "approved" takes the seats, leaving "approved" gives them back
// ---------------------------------------------------------------------------
export const updateRequestStatus = asyncHandler(async (req, res) => {
  const businessId = businessIdFor(req);
  const newStatus = req.body?.status;
  if (!STATUSES.includes(newStatus)) return fail(res, `Status must be one of: ${STATUSES.join(", ")}`, 400);

  const request = await TripRequest.findOne({ _id: req.params.id, businessId }).lean();
  if (!request) return fail(res, "Request not found.", 404);

  const oldStatus = request.status;
  if (oldStatus !== newStatus) {
    // Step 1: claim the change. If someone else changed it a moment ago, this finds nothing.
    const claimed = await TripRequest.findOneAndUpdate(
      { _id: request._id, businessId, status: oldStatus },
      { $set: { status: newStatus } }
    );
    if (!claimed) return fail(res, "This request was just changed by someone else. Refresh and try again.", 409);

    // Step 2: move the seats. If that fails, undo step 1 so nothing is left half-done.
    try {
      if (request.departureId) {
        if (newStatus === "approved") await takeSeats(request.departureId, businessId, request.groupSize);
        else if (oldStatus === "approved") await giveSeatsBack(request.departureId, businessId, request.groupSize);
      }
    } catch (err) {
      await TripRequest.updateOne({ _id: request._id, businessId }, { $set: { status: oldStatus } });
      throw err;
    }
  }

  const updated = await TripRequest.findById(request._id).lean();
  if (oldStatus !== newStatus) onRequestStatusChanged(updated, oldStatus); // n8n: message the customer
  const [result] = await withTripAndDeparture([updated], businessId);
  return ok(res, result);
});

// ---------------------------------------------------------------------------
// GET /api/admin/stats     (login required)   numbers for the dashboard overview
// ---------------------------------------------------------------------------
export const getStats = asyncHandler(async (req, res) => {
  const businessId = businessIdFor(req);

  const [statusCounts, seatTotals, topRaw, pendingReviews] = await Promise.all([
    TripRequest.aggregate([{ $match: { businessId } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Departure.aggregate([
      { $match: { businessId, startDate: { $gte: new Date() } } },
      {
        $group: {
          _id: null,
          upcomingDepartures: { $sum: 1 },
          seatsSold: { $sum: { $subtract: ["$totalSeats", "$seatsLeft"] } },
          seatsLeft: { $sum: "$seatsLeft" },
        },
      },
    ]),
    TripRequest.aggregate([
      { $match: { businessId, tripId: { $ne: null } } },
      { $group: { _id: "$tripId", requests: { $sum: 1 } } },
      { $sort: { requests: -1 } },
      { $limit: 3 },
    ]),
    Review.countDocuments({ businessId, isApproved: false }),
  ]);

  const byStatus = { pending: 0, approved: 0, declined: 0, contacted: 0 };
  for (const row of statusCounts) byStatus[row._id] = row.count;

  const topTitles = await Trip.find({ _id: { $in: topRaw.map((t) => t._id) }, businessId }).select("title").lean();
  const titleById = new Map(topTitles.map((t) => [String(t._id), t.title]));

  const seats = seatTotals[0] || { upcomingDepartures: 0, seatsSold: 0, seatsLeft: 0 };
  return ok(res, {
    newRequests: byStatus.pending,
    approvedRequests: byStatus.approved,
    totalRequests: Object.values(byStatus).reduce((a, b) => a + b, 0),
    byStatus,
    upcomingDepartures: seats.upcomingDepartures,
    seatsSold: seats.seatsSold,
    seatsLeft: seats.seatsLeft,
    pendingReviews,
    topTrips: topRaw.map((t) => ({ tripId: t._id, title: titleById.get(String(t._id)) || "Deleted trip", requests: t.requests })),
  });
});
