import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { receiveImage, uploadImage } from "./controller.js";

const router = Router();

// requireAuth comes FIRST so a logged-out visitor's upload is never even read
router.post("/admin/upload", requireAuth, receiveImage, uploadImage);

export default router;
