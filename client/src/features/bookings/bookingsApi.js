// Booking requests + dashboard numbers (owner: Person 2). Names and params fixed by SHARED.md section 7.
import { http, unwrap, toError } from "../../services/apiUtils.js";

// createTripRequest(payload) -> the saved request (status "pending")
// payload: { customerName, phone, email?, groupSize, tripId?, departureId?, budgetPerPerson?, notes? }
// Tip for the form: also render a hidden input named "website" and send it as-is. Bots fill it, people don't.
export async function createTripRequest(payload) {
  try {
    return unwrap(await http.post("/trip-requests", payload));
  } catch (err) {
    throw toError(err);
  }
}

// getTripRequests(status?) -> array. status: "pending" | "approved" | "declined" | "contacted" (leave empty for all)
export async function getTripRequests(status) {
  try {
    return unwrap(await http.get("/admin/trip-requests", { params: status ? { status } : {} }));
  } catch (err) {
    throw toError(err);
  }
}

// updateRequestStatus(id, status) -> the updated request. Approving takes seats, un-approving gives them back.
export async function updateRequestStatus(id, status) {
  try {
    return unwrap(await http.patch(`/admin/trip-requests/${id}/status`, { status }));
  } catch (err) {
    throw toError(err);
  }
}

// getStats() -> { newRequests, approvedRequests, totalRequests, byStatus, upcomingDepartures,
//                 seatsSold, seatsLeft, pendingReviews, topTrips: [{ tripId, title, requests }] }
export async function getStats() {
  try {
    return unwrap(await http.get("/admin/stats"));
  } catch (err) {
    throw toError(err);
  }
}
