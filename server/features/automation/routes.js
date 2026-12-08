// One import for index.js:  import automationRoutes from "./features/automation/routes.js";  app.use("/api", automationRoutes);
import { Router } from "express";
import automationRoutes from "./automationRoutes.js";
import faqSuggestionRoutes from "./faqSuggestionRoutes.js";

const router = Router();
router.use("/automation", automationRoutes);
router.use("/admin/faq-suggestions", faqSuggestionRoutes);
export default router;
