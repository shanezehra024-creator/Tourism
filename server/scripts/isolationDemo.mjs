// Live demo: one business can NEVER see or change another business's data.
//
// Run from the server folder:   node scripts/isolationDemo.mjs
//
// What it does (and it is safe to run on your real database):
//   1. Makes two temporary logins: owner A (business "main", the real one) and owner B (a different business).
//   2. Starts its own copy of the API on a spare port (your running server is not touched).
//   3. Logs in as B and tries to read, edit and delete A's data. Every attempt must fail.
//   4. Compares A's data before and after to prove nothing changed.
//   5. Deletes everything it created.
import "dotenv/config";
import crypto from "node:crypto";
import dns from "node:dns";
import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import authRoutes from "../features/auth/routes.js";
import contentRoutes from "../features/content/routes.js";
import bookingsRoutes from "../features/bookings/routes.js";
import { notFound, errorHandler } from "../middleware/errorHandler.js";
import User from "../models/User.js";
import TripRequest from "../models/TripRequest.js";
import KnowledgeEntry from "../models/KnowledgeEntry.js";
import Notice from "../models/Notice.js";

const A = "main";
const B = "isolation-demo-b";
const EMAIL_A = "demo-owner-a@isolation.test";
const EMAIL_B = "demo-owner-b@isolation.test";
const PASSWORD = crypto.randomBytes(8).toString("hex"); // a new password every run, never stored

let passed = 0;
let failed = 0;
const check = (ok, what, detail = "") => {
  ok ? passed++ : failed++;
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${what}${ok ? "" : `   <-- ${detail}`}`);
};
const heading = (text) => console.log(`\n${text}`);

async function connect() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing. Run this from the server folder, where .env is.");
  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (err) {
    if (String(err.message).includes("querySrv")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]); // same network workaround as seed.js
      await mongoose.connect(process.env.MONGO_URI);
    } else throw err;
  }
}

// A fingerprint of business A's data. If B changes anything, this changes.
async function fingerprintOfA() {
  const requests = await TripRequest.find({ businessId: A }).sort({ _id: 1 }).select("customerName status groupSize").lean();
  const faqs = await KnowledgeEntry.find({ businessId: A }).sort({ _id: 1 }).select("question answer isActive").lean();
  const notice = await Notice.find({ businessId: A }).sort({ _id: 1 }).select("message isActive").lean();
  return crypto.createHash("sha256").update(JSON.stringify({ requests, faqs, notice })).digest("hex");
}

async function cleanup() {
  await User.deleteMany({ email: { $in: [EMAIL_A, EMAIL_B] } });
  await Promise.all([KnowledgeEntry, Notice, TripRequest].map((M) => M.deleteMany({ businessId: B })));
}

async function main() {
  await connect();
  await cleanup(); // leftovers from a run that crashed

  await User.create([
    { businessId: A, name: "Demo Owner A", email: EMAIL_A, role: "owner", password: bcrypt.hashSync(PASSWORD, 10) },
    { businessId: B, name: "Demo Owner B", email: EMAIL_B, role: "owner", password: bcrypt.hashSync(PASSWORD, 10) },
  ]);

  const app = express();
  app.use(express.json());
  app.use("/api", authRoutes, contentRoutes, bookingsRoutes, notFound);
  app.use(errorHandler);
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body && method !== "GET" && method !== "DELETE" ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
  };
  const login = async (email) => (await call("POST", "/auth/login", { email, password: PASSWORD })).body.data?.token;

  const requestsOfA = await TripRequest.find({ businessId: A }).sort({ _id: 1 }).lean();
  const faqsOfA = await KnowledgeEntry.find({ businessId: A }).sort({ _id: 1 }).lean();
  const before = await fingerprintOfA();

  console.log("\n=== Business isolation demo ===");
  console.log(`Business A (the real site) has ${requestsOfA.length} booking requests and ${faqsOfA.length} FAQs.`);
  console.log(`Business B is a brand-new, empty business owned by someone else.`);

  const tokenA = await login(EMAIL_A);
  const tokenB = await login(EMAIL_B);

  heading("1. Logging in");
  check(Boolean(tokenA), "Owner A can log in");
  check(Boolean(tokenB), "Owner B can log in");
  check((await call("GET", "/admin/trip-requests")).status === 401, "Nobody can read booking requests without logging in (401)");

  heading("2. Can B READ A's data?");
  const listA = await call("GET", "/admin/trip-requests", null, tokenA);
  const listB = await call("GET", "/admin/trip-requests", null, tokenB);
  check(listA.body.data?.length === requestsOfA.length, `Owner A sees their ${requestsOfA.length} booking requests (control test)`);
  check(listB.status === 200 && listB.body.data.length === 0, "Owner B sees 0 booking requests", `B saw ${listB.body.data?.length}`);
  const kbA = await call("GET", "/admin/knowledge", null, tokenA);
  const kbB = await call("GET", "/admin/knowledge", null, tokenB);
  check(kbA.body.data?.length === faqsOfA.length, `Owner A sees their ${faqsOfA.length} FAQs (control test)`);
  check(kbB.body.data.length === 0, "Owner B sees 0 FAQs", `B saw ${kbB.body.data?.length}`);
  const statsB = await call("GET", "/admin/stats", null, tokenB);
  check(statsB.body.data.totalRequests === 0 && statsB.body.data.seatsSold === 0, "Owner B's dashboard numbers are all zero");

  heading("3. Can B CHANGE or DELETE A's data?");
  if (requestsOfA.length) {
    const r = await call("PATCH", `/admin/trip-requests/${requestsOfA[0]._id}/status`, { status: "approved" }, tokenB);
    check(r.status === 404, "B tries to approve A's booking request: refused (404 not found)", `got ${r.status}`);
  }
  if (faqsOfA.length) {
    const edit = await call("PUT", `/admin/knowledge/${faqsOfA[0]._id}`, { question: "HACKED?", answer: "by B" }, tokenB);
    check(edit.status === 404, "B tries to edit A's FAQ: refused (404 not found)", `got ${edit.status}`);
    const del = await call("DELETE", `/admin/knowledge/${faqsOfA[0]._id}`, null, tokenB);
    check(del.status === 404, "B tries to delete A's FAQ: refused (404 not found)", `got ${del.status}`);
  }

  heading("4. Does B's own work leak into A's website?");
  const created = await call("POST", "/admin/knowledge", { question: "B's private question?", answer: "B's answer." }, tokenB);
  await call("PUT", "/admin/notice", { message: "B's notice: SALE!", isActive: true }, tokenB);
  check(created.status === 201, "B can create their own FAQ and notice (control test)");
  check((await call("GET", "/admin/knowledge", null, tokenB)).body.data.length === 1, "B sees their own 1 FAQ");
  const publicFaqs = await call("GET", "/faqs");
  check(!publicFaqs.body.data.some((f) => f.question === "B's private question?"), "B's FAQ does NOT appear on A's public FAQ page");
  const publicNotice = await call("GET", "/notice");
  check(publicNotice.body.data.message !== "B's notice: SALE!", "B's notice does NOT appear on A's public website");

  heading("5. Proof that A's data never changed");
  const after = await fingerprintOfA();
  check(before === after, "A's requests, FAQs and notice are byte-for-byte identical to before", "something in A's data changed!");

  await cleanup();
  server.close();
  await mongoose.disconnect();

  console.log(`\n${failed === 0 ? "RESULT: all" : "RESULT: NOT OK -"} ${passed} checks passed${failed ? `, ${failed} FAILED` : ""}.`);
  console.log("(Temporary demo logins and data were deleted.)\n");
  process.exit(failed ? 1 : 0);
}

main().catch(async (err) => {
  console.error("Demo could not run:", err.message);
  try { await cleanup(); await mongoose.disconnect(); } catch { /* ignore */ }
  process.exit(1);
});
