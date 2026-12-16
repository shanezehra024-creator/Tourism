import crypto from "node:crypto";
import { fail } from "../utils/respond.js";

// Lets n8n READ data back (daily summary, reminders) with its own key.
// It is never the admin password and it can never change anything:
//   - header:  Authorization: Bearer <N8N_SERVICE_TOKEN>
//   - only GET requests are allowed
//   - it only sees one business (N8N_BUSINESS_ID, default "main")
// If N8N_SERVICE_TOKEN is missing or shorter than 32 characters, the door stays shut.

const sameText = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export function requireServiceToken(req, res, next) {
  if (req.method !== "GET") return fail(res, "The automation key is read-only", 405);
  return checkServiceToken(req, res, next);
}

// Same key check without the GET-only rule. Used ONLY by POST /api/automation/notify-team,
// which changes no data: it just delivers a message to the team's Chatwoot inbox.
export function checkServiceToken(req, res, next) {
  const expected = process.env.N8N_SERVICE_TOKEN || "";
  if (expected.length < 32) return fail(res, "Automation API is switched off", 503);

  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || !sameText(token, expected)) return fail(res, "Invalid automation key", 401);

  req.businessId = process.env.N8N_BUSINESS_ID || "main";
  req.isServiceToken = true;
  next();
}
