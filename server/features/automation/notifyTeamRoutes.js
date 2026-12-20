// POST /api/automation/notify-team   body: { text }   header: Authorization: Bearer <N8N_SERVICE_TOKEN>
// n8n calls this instead of Telegram. The server puts the alert in Chatwoot (see features/chatwoot/alerts.js).
// It changes no website data, so it is the one automation route that accepts POST.
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { checkServiceToken } from "../../middleware/serviceToken.js";
import { ok, fail } from "../../utils/respond.js";
import { sendTeamAlert, alertsEnabled } from "../chatwoot/alerts.js";
import { whatsappConfig, wahaEnabled } from "../whatsapp/config.js";
import { sendText } from "../whatsapp/api.js";

// Backup route: if Chatwoot is off or fails, the alert goes to the owner's WhatsApp (when WAHA is set up).
async function toWhatsApp(text) {
  const c = whatsappConfig();
  if (!wahaEnabled(c) || !c.ownerNumber) return false;
  await sendText(`${c.ownerNumber}@c.us`, text);
  return true;
}

const router = Router();

router.post(
  "/",
  rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }),
  checkServiceToken,
  async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) return fail(res, "text is required", 400);
    if (text.length > 4000) return fail(res, "text is too long (max 4000 characters)", 400);
    let problem = "Chatwoot alerts are not set up: add CHATWOOT_BASE_URL and CHATWOOT_WEBSITE_TOKEN to server/.env";
    if (alertsEnabled()) {
      try {
        const { conversationId, via } = await sendTeamAlert(text);
        return ok(res, { sent: true, to: "chatwoot", via, conversationId });
      } catch (err) {
        console.warn(`[chatwoot] team alert failed: ${err.message}`);
        problem = `Chatwoot did not take the alert: ${err.message}`;
      }
    }
    try {
      if (await toWhatsApp(text)) return ok(res, { sent: true, to: "whatsapp", note: problem });
    } catch (err) {
      console.warn(`[whatsapp] team alert backup failed: ${err.message}`);
    }
    return fail(res, problem, alertsEnabled() ? 502 : 503);
  }
);

export default router;
