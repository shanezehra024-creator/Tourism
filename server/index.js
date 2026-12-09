import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dns from "node:dns";
import { ok } from "./utils/respond.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { configureForHosting, serveClient } from "./utils/deploy.js";
import authRoutes from "./features/auth/routes.js";
import contentRoutes from "./features/content/routes.js";
import bookingsRoutes from "./features/bookings/routes.js";
import tripsRoutes from "./features/trips/routes.js";
import uploadRoutes from "./features/uploads/routes.js";
import automationRoutes from "./features/automation/routes.js";
import chatwootRoutes from "./features/chatwoot/routes.js";
import whatsappRoutes from "./features/whatsapp/routes.js";

// Some home networks block the DNS lookup Atlas needs (querySrv ECONNREFUSED).
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();
configureForHosting(app);

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static("uploads"));
app.get("/api/health", (req, res) => ok(res, { status: "running" }));

app.use("/api", authRoutes);
app.use("/api", contentRoutes);
app.use("/api", bookingsRoutes);
app.use("/api", tripsRoutes);
app.use("/api", uploadRoutes);
app.use("/api", automationRoutes); // n8n: /api/automation/* (read-only key) + /api/admin/faq-suggestions
app.use("/api", chatwootRoutes); // Chatwoot live chat (optional): /api/chatwoot/config + /api/chatwoot/webhook
app.use("/api", whatsappRoutes); // WhatsApp via WAHA (optional): /api/whatsapp/status + /api/whatsapp/webhook
app.use("/api", notFound);
serveClient(app);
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