import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { calculatePricePerPerson } from "./pricing.js";

// Turns data/sampleData.json into plain objects ready for the database.
// Links things by slug (tripSlug -> tripId) and turns "daysFromNow" into real dates.
export function buildDocuments(data, now = new Date()) {
  const tripIdBySlug = {};
  const tripBySlug = {};

  const trips = data.trips.map((t) => {
    const _id = new mongoose.Types.ObjectId();
    tripIdBySlug[t.slug] = _id;
    tripBySlug[t.slug] = t;
    return { ...t, _id };
  });

  const departures = data.departures.map((d) => {
    const start = new Date(now.getTime() + d.daysFromNow * 86400000);
    start.setUTCHours(0, 0, 0, 0);
    return {
      _id: new mongoose.Types.ObjectId(),
      tripId: tripIdBySlug[d.tripSlug],
      startDate: start,
      totalSeats: d.totalSeats,
      seatsLeft: d.seatsLeft,
      status: d.seatsLeft === 0 ? "full" : "open",
    };
  });

  const reviews = data.reviews.map(({ tripSlug, ...r }) => ({
    ...r,
    ...(tripSlug ? { tripId: tripIdBySlug[tripSlug] } : {}),
  }));

  const requests = data.requests.map(({ tripSlug, ...r }) => {
    const trip = tripBySlug[tripSlug];
    const firstOpen = departures.find(
      (d) => String(d.tripId) === String(tripIdBySlug[tripSlug]) && d.status === "open"
    );
    return {
      ...r,
      tripId: tripIdBySlug[tripSlug],
      departureId: firstOpen ? firstOpen._id : undefined,
      estimatedPricePerPerson: calculatePricePerPerson(trip, r.groupSize),
    };
  });

  const users = data.users.map((u) => ({ ...u, password: bcrypt.hashSync(u.password, 10) }));

  return {
    settings: data.settings,
    destinations: data.destinations,
    trips,
    departures,
    reviews,
    knowledge: data.knowledge,
    gallery: data.gallery,
    team: data.team,
    notice: data.notice,
    users,
    requests,
  };
}
