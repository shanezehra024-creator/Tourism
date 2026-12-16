// POST /api/automation/notify-team   body: { text }   header: Authorization: Bearer <N8N_SERVICE_TOKEN>
// n8n calls this instead of Telegram. The server puts the alert in Chatwoot (see features/chatwoot/alerts.js).
// It changes no website data, so it is the one automation route that accepts POST.
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { checkServiceToken } from "../../middleware/serviceToken.js";
import { ok, fail } from "../../utils/respond.js";
import { sendTeamAlert, alertsEnabled } from "../chatwoot/alerts.js";

const router = Router();

router.post(
  "/",
  rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }),
  checkServiceToken,
  async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) return fail(res, "text is required", 400);
    if (text.length > 4000) return fail(res, "text is too long (max 4000 characters)", 400);
    if (!alertsEnabled()) return fail(res, "Chatwoot alerts are not set up: add CHATWOOT_BASE_URL and CHATWOOT_API_TOKEN to server/.env", 503);
    try {
      const { conversationId } = await sendTeamAlert(text);
      return ok(res, { sent: true, conversationId });
    } catch (err) {
      console.warn(`[chatwoot] team alert failed: ${err.message}`);
      return fail(res, `Chatwoot did not take the alert: ${err.message}`, 502);
    }
  }
);

export default router;
