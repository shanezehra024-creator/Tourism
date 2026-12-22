// /api/whatsapp/status   (public)  -> { enabled, connected, status }  quick check that WAHA is linked
// /api/whatsapp/webhook  (WAHA calls this)  ?key=WAHA_WEBHOOK_KEY
import { Router } from "express";
import crypto from "node:crypto";
import { ok, fail } from "../../utils/respond.js";
import { whatsappConfig, wahaEnabled, botEnabled } from "./config.js";
import { sessionStatus } from "./api.js";
import { handleEvent } from "./bot.js";

const router = Router();

// Turn a failed WAHA call into a plain reason for the status page.
export function whyNot(err) {
  if (err.status === 401 || err.status === 403) return "WAHA_WRONG_API_KEY"; // WAHA answered, but the keys differ
  if (err.status === 404) return "WAHA_SESSION_MISSING"; // WAHA answered, but has no session with that name yet
  if (err.status) return `WAHA_ERROR_${err.status}`;
  if (err.name === "TimeoutError") return "WAHA_TIMEOUT";
  return "WAHA_NOT_REACHABLE"; // nothing answered at WAHA_URL
}

router.get("/whatsapp/status", async (req, res) => {
  const c = whatsappConfig();
  if (!wahaEnabled(c)) return ok(res, { enabled: false });
  let status, problem;
  try {
    status = await sessionStatus({ config: c });
  } catch (err) {
    status = whyNot(err);
    problem = `${err.message}${err.cause?.code ? ` (${err.cause.code})` : ""}`;
  }
  return ok(res, {
    enabled: true,
    connected: status === "WORKING",
    status,
    ...(problem ? { problem, wahaUrl: c.url, session: c.session } : {}),
    ownerAlerts: !!c.ownerNumber,
    customerMessages: c.notifyCustomers,
    bot: botEnabled(c),
  });
});

const sameText = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

router.post("/whatsapp/webhook", (req, res) => {
  const c = whatsappConfig();
  if (!botEnabled(c)) return fail(res, "WhatsApp bot is not set up", 404);
  if (!sameText(req.query.key || "", c.webhookKey)) return fail(res, "Wrong key", 401);
  // Answer WAHA at once, then do the work.
  res.status(200).json({ success: true, data: { received: true } });
  handleEvent(req.body, { config: c }).then((r) => {
    if (r.action !== "ignored") console.log(`[whatsapp] ${r.action}${r.why ? ` (${r.why})` : ""}`);
  });
});

export default router;
