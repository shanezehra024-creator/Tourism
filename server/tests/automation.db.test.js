// Needs a SEPARATE test database. It refuses to run on any database whose name does not contain "test".
//   set "MONGO_URI_TEST=mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/northern_trails_test?retryWrites=true&w=majority"
//   npm test
// It deletes everything in THAT test database at the end. Never point it at the real one.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { fakeN8n, listen, waitFor } from "./helpers.js";

const URI = process.env.MONGO_URI_TEST || "";
const dbName = URI ? new URL(URI.replace(/^mongodb(\+srv)?:/, "http:")).pathname.slice(1) : "";
const skip = !URI ? "MONGO_URI_TEST not set" : !/test/i.test(dbName) ? `database "${dbName}" is not a test database` : false;

let adminToken, Trip, Departure, TripRequest, Review, KnowledgeEntry, FaqSuggestion, hooks, api, n8n;
const TOKEN = "t".repeat(48);
const auth = { Authorization: `Bearer ${TOKEN}` };

before(async () => {
  if (skip) return;
  await mongoose.connect(URI);
  await mongoose.connection.db.dropDatabase();
  ({ default: Trip } = await import("../models/Trip.js"));
  ({ default: Departure } = await import("../models/Departure.js"));
  ({ default: TripRequest } = await import("../models/TripRequest.js"));
  ({ default: Review } = await import("../models/Review.js"));
  ({ default: KnowledgeEntry } = await import("../models/KnowledgeEntry.js"));
  ({ default: FaqSuggestion } = await import("../models/FaqSuggestion.js"));
  hooks = await import("../features/automation/hooks.js");
  const { default: User } = await import("../models/User.js");
  process.env.JWT_SECRET ||= "test-jwt-secret";
  const admin = await User.create({ name: "Test Admin", email: "admin@test.local", password: "x", role: "admin" });
  adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET);
  const { default: routes } = await import("../features/automation/routes.js");
  const { errorHandler } = await import("../middleware/errorHandler.js");
  const app = express();
  app.use(express.json());
  app.use("/api", routes);
  app.use(errorHandler);
  api = await listen(app);
  n8n = await fakeN8n("ok");
  process.env.N8N_WEBHOOK_URL = n8n.url;
  process.env.N8N_SECRET = "test-secret";
  process.env.N8N_SERVICE_TOKEN = TOKEN;
  process.env.BUSINESS_HOURS = "0-24"; // never "after hours" in these tests
});

after(async () => {
  if (skip) return;
  api?.close();
  n8n?.close();
  if (/test/i.test(mongoose.connection.db.databaseName)) await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

const mkTrip = () => Trip.create({ slug: "hunza-5d", title: "Hunza 5 Days", region: "hunza", tripType: "cultural", category: "family", durationDays: 5, basePricePerPerson: 50000 });

test("request.created sends trip title, total and a WhatsApp link", { skip }, async () => {
  const trip = await mkTrip();
  const dep = await Departure.create({ tripId: trip._id, startDate: new Date("2027-05-01"), totalSeats: 20, seatsLeft: 10 });
  const r = await TripRequest.create({ tripId: trip._id, departureId: dep._id, customerName: "Ali", phone: "0300-1234567", email: "ali@example.com", groupSize: 3, estimatedPricePerPerson: 50000 });
  n8n.calls.length = 0;
  await hooks.onRequestCreated(r);
  assert.ok(await waitFor(() => n8n.calls.length === 1));
  const c = n8n.calls[0];
  assert.equal(c.path, "/webhook/northern-trails/request-created");
  assert.equal(c.headers["x-n8n-secret"], "test-secret");
  assert.equal(c.body.data.trip.title, "Hunza 5 Days");
  assert.equal(c.body.data.estimatedTotal, 150000);
  assert.match(c.body.data.whatsappLink, /^https:\/\/wa\.me\/923001234567\?text=/);
  assert.equal(c.body.data.departure.seatsLeft, 10);
});

test("status change sends the old and new status; same status sends nothing", { skip }, async () => {
  const r = await TripRequest.create({ customerName: "Sara", phone: "03111234567", email: "sara@example.com", groupSize: 2 });
  n8n.calls.length = 0;
  r.status = "approved";
  await r.save();
  await hooks.onRequestStatusChanged(r, "pending");
  await hooks.onRequestStatusChanged(r, "approved");
  assert.equal(n8n.calls.length, 1);
  assert.equal(n8n.calls[0].body.data.status, "approved");
  assert.equal(n8n.calls[0].body.data.previousStatus, "pending");
  assert.equal(n8n.calls[0].body.data.trip.title, "General enquiry");
});

test("low seats fires once when crossing the line", { skip }, async () => {
  const trip = await Trip.findOne({ slug: "hunza-5d" });
  const d = await Departure.create({ tripId: trip._id, startDate: new Date("2027-06-01"), totalSeats: 12, seatsLeft: 3 });
  n8n.calls.length = 0;
  await hooks.onSeatsChanged(d, 5); // 5 -> 3: alert
  await hooks.onSeatsChanged(d, 3); // already low: no repeat
  assert.equal(n8n.calls.length, 1);
  assert.equal(n8n.calls[0].body.event, "departure.low_seats");
  assert.equal(n8n.calls[0].body.data.trip.title, "Hunza 5 Days");
});

test("unanswered chat questions go into one list, repeats are counted", { skip }, async () => {
  n8n.calls.length = 0;
  await hooks.onChatMessage({ question: "Do you allow pets on trips?", answered: false });
  await hooks.onChatMessage({ question: "do you allow PETS on trips", answered: false });
  await hooks.onChatMessage({ question: "What is the Hunza price?", answered: true });
  const list = await FaqSuggestion.find({});
  assert.equal(list.length, 1);
  assert.equal(list[0].timesAsked, 2);
  assert.equal(n8n.calls.filter((c) => c.body.event === "chat.handoff").length, 2);
  assert.equal(n8n.calls[1].body.data.timesAsked, 2);
});

test("owner approves a suggestion -> it becomes a FAQ entry, once", { skip }, async () => {
  const s = await FaqSuggestion.findOne({});
  const noLogin = await fetch(`${api.base}/api/admin/faq-suggestions`);
  assert.equal(noLogin.status, 401);
  const admin = { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" };
  const empty = await fetch(`${api.base}/api/admin/faq-suggestions/${s._id}/approve`, { method: "POST", headers: admin, body: JSON.stringify({ answer: "" }) });
  assert.equal(empty.status, 400);
  const okRes = await fetch(`${api.base}/api/admin/faq-suggestions/${s._id}/approve`, { method: "POST", headers: admin, body: JSON.stringify({ answer: "Small pets are fine on private trips.", category: "policies" }) });
  assert.equal(okRes.status, 201);
  const again = await fetch(`${api.base}/api/admin/faq-suggestions/${s._id}/approve`, { method: "POST", headers: admin, body: JSON.stringify({ answer: "x" }) });
  assert.equal(again.status, 404);
  const faqs = await KnowledgeEntry.find({});
  assert.equal(faqs.length, 1);
  assert.equal(faqs[0].question, "Do you allow pets on trips?");
  assert.equal((await FaqSuggestion.findById(s._id)).status, "approved");
});

test("n8n can read pending requests older than 2 hours", { skip }, async () => {
  const old = await TripRequest.create({ customerName: "Old", phone: "03001111111", groupSize: 1 });
  await TripRequest.collection.updateOne({ _id: old._id }, { $set: { updatedAt: new Date(Date.now() - 3 * 3_600_000) } });
  const r = await fetch(`${api.base}/api/automation/requests?status=pending&olderThanMinutes=120`, { headers: auth });
  const body = await r.json();
  assert.equal(r.status, 200);
  assert.equal(body.success, true);
  assert.deepEqual(body.data.items.map((i) => i.customerName), ["Old"]);
  assert.ok(body.data.items[0].waitingMinutes >= 179);
});

test("the token only sees its own business", { skip }, async () => {
  await TripRequest.create({ businessId: "other-biz", customerName: "Intruder", phone: "03002222222", groupSize: 1 });
  const body = await (await fetch(`${api.base}/api/automation/requests?status=pending`, { headers: auth })).json();
  assert.ok(!body.data.items.some((i) => i.customerName === "Intruder"));
});

test("summary numbers come from the database", { skip }, async () => {
  await Review.create({ authorName: "Zara", rating: 5, comment: "Great" });
  const body = await (await fetch(`${api.base}/api/automation/summary?hours=24`, { headers: auth })).json();
  const d = body.data;
  assert.equal(d.newRequests.total, 3); // Ali, Sara, Old (Intruder is another business)
  assert.equal(d.approved.seatsSold, 2); // Sara's 2 people
  assert.equal(d.pending.waitingOver2h, 1);
  assert.equal(d.topTrips[0].title, "Hunza 5 Days");
  assert.equal(d.reviewsWaitingApproval, 1);
  assert.equal(d.lowSeatDepartures.length, 1);
});

test("site keeps working when n8n is down", { skip }, async () => {
  process.env.N8N_WEBHOOK_URL = "http://127.0.0.1:9/webhook/x";
  const r = await TripRequest.create({ customerName: "Down", phone: "03003333333", groupSize: 1 });
  const res = await hooks.onRequestCreated(r);
  assert.equal(res.sent, false);
  process.env.N8N_WEBHOOK_URL = n8n.url;
});
