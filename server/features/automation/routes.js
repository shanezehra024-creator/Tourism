// One import for index.js:  import automationRoutes from "./features/automation/routes.js";  app.use("/api", automationRoutes);
import { Router } from "express";
import automationRoutes from "./automationRoutes.js";
import faqSuggestionRoutes from "./faqSuggestionRoutes.js";
import notifyTeamRoutes from "./notifyTeamRoutes.js";

const router = Router();
router.use("/automation/notify-team", notifyTeamRoutes); // before the read-only routes: the one POST n8n may make
router.use("/automation", automationRoutes);
router.use("/admin/faq-suggestions", faqSuggestionRoutes);
export default router;
