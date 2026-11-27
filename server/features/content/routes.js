import { Router } from "express";
import { getFaqs, getNotice, getSettings, getTeam, chat } from "./controller.js";
import { chatLimiter } from "../../middleware/rateLimit.js";

const router = Router();

// Public (no login)
router.get("/faqs", getFaqs);
router.get("/notice", getNotice);
router.get("/settings", getSettings);
router.get("/team", getTeam);
router.post("/chat", chatLimiter, chat);

// Admin content routes (notice editor, knowledge editor, settings, team) are added in a later step.

export default router;
