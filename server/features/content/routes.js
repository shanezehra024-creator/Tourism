import { Router } from "express";
import {
  getFaqs, getNotice, getSettings, getTeam, chat, saveNotice,
  listKnowledge, createKnowledge, updateKnowledge, deleteKnowledge,
  saveSettings, createMember, updateMember, deleteMember,
} from "./controller.js";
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
router.get("/admin/knowledge", requireAuth, listKnowledge);
router.post("/admin/knowledge", requireAuth, createKnowledge);
router.put("/admin/knowledge/:id", requireAuth, updateKnowledge);
router.delete("/admin/knowledge/:id", requireAuth, deleteKnowledge);
router.put("/admin/settings", requireAuth, saveSettings);
router.post("/admin/team", requireAuth, createMember);
router.put("/admin/team/:id", requireAuth, updateMember);
router.delete("/admin/team/:id", requireAuth, deleteMember);

export default router;
