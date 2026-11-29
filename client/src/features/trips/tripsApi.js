// Trips data layer (Person 1). http.js already unwraps { success, data }, so these return the data
// part and throw Error(message) on failure (SHARED.md section 5).
// Admin functions (saveTrip, deleteTrip, saveDeparture...) are added when the admin routes exist.
import http from "../../services/http";

// Drop empty filters so the URL stays clean.
const clean = (obj = {}) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== false));

// filters: region, tripType, category, season, maxPrice, minDays, maxDays, isByAir, sort
// sort: featured | price_asc | price_desc | duration_asc | duration_desc | newest
export const getTrips = (filters) => http.get("/trips", { params: clean(filters) });
export const getTripBySlug = (slug) => http.get(`/trips/${encodeURIComponent(slug)}`);
export const getDepartures = (tripId) => http.get("/departures", { params: clean({ tripId }) });
export const getDestinations = () => http.get("/destinations");
export const getGallery = () => http.get("/gallery");
export const getReviews = (tripId) => http.get("/reviews", { params: clean({ tripId }) });
export const createReview = (payload) => http.post("/reviews", payload);
