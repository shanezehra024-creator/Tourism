import { Router } from "express";
import { login, me } from "./controller.js";
import { requireAuth } from "../../middleware/auth.js";
import { loginLimiter } from "../../middleware/rateLimit.js";

const router = Router();

router.post("/auth/login", loginLimiter, login);
router.get("/auth/me", requireAuth, me);

export default router;
