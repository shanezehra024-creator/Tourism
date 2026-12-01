import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Everything the server needs to run on a hosting service (Render etc.) instead of your laptop.
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "client", "dist");
const KNOWN_WEAK_SECRETS = ["change-me-to-a-long-random-string", "secret", "changeme", "test-secret-123"];

// Call once, near the top of index.js, right after `const app = express();`
export function configureForHosting(app) {
  // Hosting services put your app behind a proxy. Trusting it makes the rate limiters count each
  // REAL visitor separately. Without this, everyone would share the proxy's address and one person's
  // 10 failed logins would lock out everybody.
  app.set("trust proxy", 1);

  // On the real website, refuse to start with a weak setup instead of running unsafely.
  if (process.env.NODE_ENV === "production") {
    const secret = process.env.JWT_SECRET || "";
    if (secret.length < 24 || KNOWN_WEAK_SECRETS.includes(secret)) {
      throw new Error("JWT_SECRET must be a long random text (24+ characters) when NODE_ENV=production.");
    }
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing.");
  }
}

// Call after the API routes. Serves the built website (client/dist) from this same server, so the
// whole project is ONE address. Does nothing on your laptop, where client/dist does not exist.
export function serveClient(app) {
  if (!fs.existsSync(path.join(DIST, "index.html"))) return false;
  app.use(express.static(DIST));
  // Any other address (/contact, /admin/requests...) gets the React app, which then shows the right page.
  // /api and /uploads are excluded so a wrong API address still gives a proper JSON error.
  app.get(/^\/(?!api(\/|$)|uploads(\/|$)).*/, (req, res) => res.sendFile(path.join(DIST, "index.html")));
  return true;
}
