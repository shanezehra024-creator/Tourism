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

// ---------------- Owner side (login required; the token is attached automatically) ----------------
const send = (path, item) => (item._id ? http.put(`${path}/${item._id}`, item) : http.post(path, item)); // _id present = edit, else create

export const getAdminTrips = () => http.get("/admin/trips");
export const saveTrip = (trip) => send("/admin/trips", trip);
export const deleteTrip = (id) => http.delete(`/admin/trips/${id}`);

export const getAdminDepartures = (tripId) => http.get("/admin/departures", { params: clean({ tripId }) });
export const saveDeparture = (d) => send("/admin/departures", d);
export const deleteDeparture = (id) => http.delete(`/admin/departures/${id}`);

export const getAdminReviews = (status) => http.get("/admin/reviews", { params: clean({ status }) }); // pending | approved | (all)
export const getPendingReviews = () => getAdminReviews("pending");
export const approveReview = (id, isApproved = true) => http.patch(`/admin/reviews/${id}`, { isApproved });
export const deleteReview = (id) => http.delete(`/admin/reviews/${id}`);

export const getAdminDestinations = () => http.get("/admin/destinations");
export const saveDestination = (d) => send("/admin/destinations", d);
export const deleteDestination = (id) => http.delete(`/admin/destinations/${id}`);

export const getAdminGallery = () => http.get("/admin/gallery");
export const saveGalleryImage = (g) => send("/admin/gallery", g);
export const deleteGalleryImage = (id) => http.delete(`/admin/gallery/${id}`);
