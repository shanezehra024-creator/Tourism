// Owner side of workflow 5: the list of questions the chatbot could not answer.
// Mounted at /api/admin/faq-suggestions (normal admin login, NOT the n8n key).
//   GET    /                 list (status=new by default)
//   POST   /:id/approve      { answer, question?, category? }  -> creates a KnowledgeEntry (FAQ)
//   POST   /:id/dismiss
import { Router } from "express";
import FaqSuggestion from "../../models/FaqSuggestion.js";
import KnowledgeEntry from "../../models/KnowledgeEntry.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";

const router = Router();
router.use(requireAuth);

const bizOf = businessIdFor;

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const status = ["new", "approved", "dismissed"].includes(req.query.status) ? req.query.status : "new";
    const items = await FaqSuggestion.find({ businessId: bizOf(req), status }).sort({ timesAsked: -1, lastAskedAt: -1 }).limit(200).lean();
    ok(res, items);
  })
);

router.post(
  "/:id/approve",
  asyncHandler(async (req, res) => {
    const answer = String(req.body?.answer || "").trim();
    if (!answer) return fail(res, "Write an answer before approving");
    if (answer.length > 2000) return fail(res, "Answer is too long (2000 characters max)");

    const businessId = bizOf(req);
    // Claim it atomically so a double click can't create two FAQ entries.
    const s = await FaqSuggestion.findOneAndUpdate({ _id: req.params.id, businessId, status: "new" }, { $set: { status: "approved" } }, { new: true });
    if (!s) return fail(res, "Suggestion not found or already handled", 404);

    try {
      const entry = await KnowledgeEntry.create({
        businessId,
        question: String(req.body?.question || s.question).trim().slice(0, 300),
        answer,
        category: String(req.body?.category || "general").trim() || "general",
      });
      s.knowledgeEntryId = entry._id;
      await s.save();
      ok(res, { suggestion: s, knowledgeEntry: entry }, 201);
    } catch (err) {
      await FaqSuggestion.updateOne({ _id: s._id }, { $set: { status: "new" } }); // give it back
      throw err;
    }
  })
);

router.post(
  "/:id/dismiss",
  asyncHandler(async (req, res) => {
    const s = await FaqSuggestion.findOneAndUpdate({ _id: req.params.id, businessId: bizOf(req), status: "new" }, { $set: { status: "dismissed" } }, { new: true });
    if (!s) return fail(res, "Suggestion not found or already handled", 404);
    ok(res, s);
  })
);

export default router;
