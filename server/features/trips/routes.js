import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../../utils/respond.js";
import * as c from "./controller.js";

const router = Router();

// Public routes (Person 1). Admin routes (/api/admin/trips ...) are added in the next step.
router.get("/trips", asyncHandler(c.listTrips));
router.get("/trips/:slug", asyncHandler(c.getTrip));
router.get("/departures", asyncHandler(c.listDepartures));
router.get("/destinations", asyncHandler(c.listDestinations));
router.get("/gallery", asyncHandler(c.listGallery));
router.get("/reviews", asyncHandler(c.listReviews));

// 5 review submissions per hour per connection, so nobody can flood the owner's approval queue.
const reviewLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many reviews from this connection. Please try again later." },
});
router.post("/reviews", reviewLimiter, asyncHandler(c.createReview));

export default router;
