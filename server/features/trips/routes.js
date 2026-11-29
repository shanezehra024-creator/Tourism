import { Router } from "express";
import { asyncHandler } from "../../utils/respond.js";
import { requireAuth } from "../../middleware/auth.js";
import { publicFormLimiter } from "../../middleware/rateLimit.js";
import * as c from "./controller.js";
import * as a from "./adminController.js";

const router = Router();

// ---- Public (no login) ----
router.get("/trips", asyncHandler(c.listTrips));
router.get("/trips/:slug", asyncHandler(c.getTrip));
router.get("/departures", asyncHandler(c.listDepartures));
router.get("/destinations", asyncHandler(c.listDestinations));
router.get("/gallery", asyncHandler(c.listGallery));
router.get("/reviews", asyncHandler(c.listReviews));
router.post("/reviews", publicFormLimiter, asyncHandler(c.createReview)); // saved as pending until the owner approves

// ---- Owner (login required: requireAuth runs first on every one of these) ----
const admin = (method, path, handler) => router[method](`/admin${path}`, requireAuth, asyncHandler(handler));

admin("get", "/trips", a.listAdminTrips);
admin("post", "/trips", a.createTrip);
admin("put", "/trips/:id", a.updateTrip);
admin("delete", "/trips/:id", a.deleteTrip);

admin("get", "/departures", a.listAdminDepartures);
admin("post", "/departures", a.createDeparture);
admin("put", "/departures/:id", a.updateDeparture);
admin("delete", "/departures/:id", a.deleteDeparture);

admin("get", "/reviews", a.listAdminReviews);
admin("patch", "/reviews/:id", a.setReviewApproval);
admin("delete", "/reviews/:id", a.deleteReview);

admin("get", "/destinations", a.listAdminDestinations);
admin("post", "/destinations", a.createDestination);
admin("put", "/destinations/:id", a.updateDestination);
admin("delete", "/destinations/:id", a.deleteDestination);

admin("get", "/gallery", a.listAdminGallery);
admin("post", "/gallery", a.createGalleryImage);
admin("put", "/gallery/:id", a.updateGalleryImage);
admin("delete", "/gallery/:id", a.deleteGalleryImage);

export default router;
