import "dotenv/config";
import dns from "node:dns";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";

import Settings from "./models/Settings.js";
import Destination from "./models/Destination.js";
import Trip from "./models/Trip.js";
import Departure from "./models/Departure.js";
import Review from "./models/Review.js";
import KnowledgeEntry from "./models/KnowledgeEntry.js";
import GalleryImage from "./models/GalleryImage.js";
import TeamMember from "./models/TeamMember.js";
import Notice from "./models/Notice.js";
import User from "./models/User.js";
import TripRequest from "./models/TripRequest.js";
import { buildDocuments } from "./utils/seedBuilder.js";

// Run with:  npm run seed
// WARNING: wipes the project collections (trips, users, requests...) and reloads sample data.
// Safe to run again any time to reset your database.

async function connect() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (err) {
    // Some home networks block the DNS lookup Atlas needs. Retry with public DNS.
    if (String(err.message).includes("querySrv")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(process.env.MONGO_URI);
    } else {
      throw err;
    }
  }
}

async function main() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing in .env");
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");

  const file = new URL("./data/sampleData.json", import.meta.url);
  const data = JSON.parse(await readFile(file, "utf8"));
  const docs = buildDocuments(data);

  await connect();
  console.log("Connected. Clearing old sample data...");

  const models = [Settings, Destination, Trip, Departure, Review, KnowledgeEntry, GalleryImage, TeamMember, Notice, User, TripRequest];
  for (const Model of models) await Model.deleteMany({ businessId: "main" });

  await Settings.create(docs.settings);
  await Destination.insertMany(docs.destinations);
  await Trip.insertMany(docs.trips);
  await Departure.insertMany(docs.departures);
  await Review.insertMany(docs.reviews);
  await KnowledgeEntry.insertMany(docs.knowledge);
  await GalleryImage.insertMany(docs.gallery);
  await TeamMember.insertMany(docs.team);
  await Notice.create(docs.notice);
  await User.insertMany(docs.users);
  await TripRequest.insertMany(docs.requests);

  console.log("\nSeeded:");
  console.log(` ${docs.trips.length} trips, ${docs.departures.length} departures, ${docs.destinations.length} destinations`);
  console.log(` ${docs.reviews.length} reviews (2 pending), ${docs.knowledge.length} FAQs, ${docs.gallery.length} gallery images, ${docs.team.length} team members`);
  console.log(` ${docs.requests.length} sample trip requests, 1 notice, 1 settings document`);
  console.log("\nLogins (demo only, change before deploying):");
  console.log(" admin@northerntrails.pk / admin123  (admin)");
  console.log(" owner@northerntrails.pk / owner123  (owner)");

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
