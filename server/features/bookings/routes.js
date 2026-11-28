import { Router } from "express";
import { createTripRequest, listTripRequests, updateRequestStatus, getStats } from "./controller.js";
import { requireAuth } from "../../middleware/auth.js";
import { publicFormLimiter } from "../../middleware/rateLimit.js";

const router = Router();

// Public: a visitor sends a booking request or a contact enquiry
router.post("/trip-requests", publicFormLimiter, createTripRequest);

// Admin (login required)
router.get("/admin/trip-requests", requireAuth, listTripRequests);
router.patch("/admin/trip-requests/:id/status", requireAuth, updateRequestStatus);
router.get("/admin/stats", requireAuth, getStats);

export default router;
