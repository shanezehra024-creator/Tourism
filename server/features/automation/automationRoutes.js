// Read-only API for n8n.  Mounted at /api/automation, protected by the service token (never the admin login).
import { Router } from "express";
import rateLimit from "express-rate-limit";
import TripRequest from "../../models/TripRequest.js";
import Review from "../../models/Review.js";
import Departure from "../../models/Departure.js";
import FaqSuggestion from "../../models/FaqSuggestion.js";
import { requireServiceToken } from "../../middleware/serviceToken.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";
import { requestPayload } from "./hooks.js";

const router = Router();
router.use(rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false }));
router.use(requireServiceToken);

const STATUSES = ["pending", "approved", "declined", "contacted"];
const clampInt = (v, def, min, max) => Math.min(max, Math.max(min, Number.parseInt(v, 10) || def));

// GET /api/automation/requests?status=pending&olderThanMinutes=120&limit=50
// Workflow 2 uses this: "which requests are still pending after 2 hours?"
router.get(
  "/requests",
  asyncHandler(async (req, res) => {
    const status = req.query.status || "pending";
    if (!STATUSES.includes(status)) return fail(res, "Unknown status");
    const filter = { businessId: req.businessId, status };
    if (req.query.olderThanMinutes) {
      filter.updatedAt = { $lte: new Date(Date.now() - clampInt(req.query.olderThanMinutes, 120, 0, 60 * 24 * 60) * 60_000) };
    }
    const limit = clampInt(req.query.limit, 50, 1, 100);
    const rows = await TripRequest.find(filter).sort({ createdAt: 1 }).limit(limit).lean();
    const items = await Promise.all(rows.map(async (r) => ({ ...(await requestPayload(r)), waitingMinutes: Math.round((Date.now() - new Date(r.updatedAt)) / 60_000) })));
    ok(res, { count: items.length, items });
  })
);

// GET /api/automation/summary?hours=24
// Workflow 4 (daily AI summary) reads this. All numbers come from MongoDB, the AI only writes the sentence.
router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const hours = clampInt(req.query.hours, 24, 1, 24 * 31);
    const since = new Date(Date.now() - hours * 3_600_000);
    const businessId = req.businessId;

    const [newByStatus, approvedInWindow, pendingTotal, pendingOver2h, topTrips, unanswered, unansweredCount, reviewsWaiting, lowSeats] = await Promise.all([
      TripRequest.aggregate([{ $match: { businessId, createdAt: { $gte: since } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      TripRequest.aggregate([
        { $match: { businessId, status: "approved", updatedAt: { $gte: since } } },
        { $group: { _id: null, requests: { $sum: 1 }, seats: { $sum: "$groupSize" }, value: { $sum: { $multiply: ["$groupSize", "$estimatedPricePerPerson"] } } } },
      ]),
      TripRequest.countDocuments({ businessId, status: "pending" }),
      TripRequest.countDocuments({ businessId, status: "pending", updatedAt: { $lte: new Date(Date.now() - 2 * 3_600_000) } }),
      TripRequest.aggregate([
        { $match: { businessId, createdAt: { $gte: since }, tripId: { $ne: null } } },
        { $group: { _id: "$tripId", requests: { $sum: 1 }, people: { $sum: "$groupSize" } } },
        { $sort: { requests: -1 } },
        { $limit: 3 },
        { $lookup: { from: "trips", localField: "_id", foreignField: "_id", as: "trip" } },
        { $project: { _id: 0, title: { $ifNull: [{ $first: "$trip.title" }, "Unknown trip"] }, requests: 1, people: 1 } },
      ]),
      FaqSuggestion.find({ businessId, status: "new", lastAskedAt: { $gte: since } }).sort({ timesAsked: -1 }).limit(5).select("question timesAsked -_id").lean(),
      FaqSuggestion.countDocuments({ businessId, status: "new", lastAskedAt: { $gte: since } }),
      Review.countDocuments({ businessId, isApproved: false }),
      Departure.find({ businessId, status: "open", startDate: { $gte: new Date() }, seatsLeft: { $lte: Number(process.env.LOW_SEATS_THRESHOLD) || 3 } })
        .sort({ startDate: 1 }).limit(5).populate("tripId", "title").lean(),
    ]);

    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    newByStatus.forEach((g) => (byStatus[g._id] = g.n));
    const a = approvedInWindow[0] || { requests: 0, seats: 0, value: 0 };

    ok(res, {
      periodHours: hours,
      since,
      generatedAt: new Date(),
      newRequests: { total: Object.values(byStatus).reduce((x, y) => x + y, 0), byStatus },
      approved: { requests: a.requests, seatsSold: a.seats, estimatedValuePKR: a.value },
      pending: { total: pendingTotal, waitingOver2h: pendingOver2h },
      topTrips,
      unansweredQuestions: { count: unansweredCount, top: unanswered },
      reviewsWaitingApproval: reviewsWaiting,
      lowSeatDepartures: lowSeats.map((d) => ({ trip: d.tripId?.title || "", startDate: d.startDate, seatsLeft: d.seatsLeft })),
    });
  })
);

// GET /api/automation/faq-suggestions?status=new
router.get(
  "/faq-suggestions",
  asyncHandler(async (req, res) => {
    const status = ["new", "approved", "dismissed"].includes(req.query.status) ? req.query.status : "new";
    const items = await FaqSuggestion.find({ businessId: req.businessId, status }).sort({ timesAsked: -1, lastAskedAt: -1 }).limit(50).lean();
    ok(res, { count: items.length, items });
  })
);

export default router;
