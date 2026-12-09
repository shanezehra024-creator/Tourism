// /api/chatwoot/config   (public)  -> { enabled, baseUrl, websiteToken }  the site loads the Chatwoot widget when enabled
// /api/chatwoot/webhook  (Chatwoot Agent Bot calls this)  ?key=CHATWOOT_WEBHOOK_KEY
import { Router } from "express";
import crypto from "node:crypto";
import { ok, fail } from "../../utils/respond.js";
import { chatwootConfig, widgetEnabled, botEnabled } from "./config.js";
import { handleEvent } from "./bot.js";

const router = Router();

router.get("/chatwoot/config", (req, res) => {
  const c = chatwootConfig();
  if (!widgetEnabled(c)) return ok(res, { enabled: false });
  return ok(res, { enabled: true, baseUrl: c.baseUrl, websiteToken: c.websiteToken });
});

const sameText = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

router.post("/chatwoot/webhook", (req, res) => {
  const c = chatwootConfig();
  if (!botEnabled(c)) return fail(res, "Chatwoot bot is not set up", 404);
  if (c.webhookKey && !sameText(req.query.key || "", c.webhookKey)) return fail(res, "Wrong key", 401);
  // Answer Chatwoot at once, then do the work (Chatwoot does not wait long).
  res.status(200).json({ success: true, data: { received: true } });
  handleEvent(req.body, { accountIdFallback: c.accountId }).then((r) => {
    if (r.action !== "ignored") console.log(`[chatwoot] ${r.action}${r.why ? ` (${r.why})` : ""}`);
  });
});

export default router;
