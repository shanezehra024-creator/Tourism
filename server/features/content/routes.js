import { Router } from "express";
import { getFaqs, getNotice, getSettings, getTeam, chat, saveNotice } from "./controller.js";
import { chatLimiter } from "../../middleware/rateLimit.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();

// Public (no login)
router.get("/faqs", getFaqs);
router.get("/notice", getNotice);
router.get("/settings", getSettings);
router.get("/team", getTeam);
router.post("/chat", chatLimiter, chat);

// Admin (login required)
router.put("/admin/notice", requireAuth, saveNotice);
// Knowledge editor, settings and team routes are added in a later step.

export default router;
