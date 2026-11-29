import uploadRoutes from "./features/uploads/routes.js";
import bookingsRoutes from "./features/bookings/routes.js";
import authRoutes from "./features/auth/routes.js";
import contentRoutes from "./features/content/routes.js";
import tripsRoutes from "./features/trips/routes.js";
import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dns from "node:dns";
import { ok } from "./utils/respond.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

// Some home networks block the DNS lookup Atlas needs (querySrv ECONNREFUSED).
// Using Google/Cloudflare DNS for the lookup fixes it.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static("uploads"));
app.get("/api/health", (req, res) => ok(res, { status: "running" }));

// ---------------- ROUTES ----------------
// Person 2 mounts (added as each one is built):
//   (auth, bookings, content, upload: coming in the next steps)
// Person 1 adds ONE line here for their routes and tells Person 2:
//   import tripsRoutes from "./features/trips/routes.js";
//   app.use("/api", tripsRoutes);
// ----------------------------------------
app.use("/api", authRoutes);
app.use("/api", contentRoutes);
app.use("/api", bookingsRoutes);
app.use("/api", tripsRoutes);
app.use("/api", uploadRoutes);
app.use("/api", notFound);
app.use(errorHandler);


const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Copy .env.example to .env and fill it in.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error("Failed to start:", err.message);
  process.exit(1);
});
