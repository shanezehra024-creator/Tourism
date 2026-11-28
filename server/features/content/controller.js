import KnowledgeEntry from "../../models/KnowledgeEntry.js";
import Notice from "../../models/Notice.js";
import Settings from "../../models/Settings.js";
import TeamMember from "../../models/TeamMember.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";
import { answer } from "./chat.js";

// GET /api/faqs
export const getFaqs = asyncHandler(async (req, res) => {
  const items = await KnowledgeEntry.find({ businessId: businessIdFor(req), isActive: true })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  return ok(res, items);
});

// GET /api/notice  ->  { message, isActive }   (the banner shows only when isActive is true)
export const getNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findOne({ businessId: businessIdFor(req) }).sort({ createdAt: -1 }).lean();
  return ok(res, notice ? { message: notice.message, isActive: notice.isActive } : { message: "", isActive: false });
});

// GET /api/settings
export const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ businessId: businessIdFor(req) }).lean();
  return ok(res, settings || { businessName: "Northern Trails" });
});

// GET /api/team
export const getTeam = asyncHandler(async (req, res) => {
  const members = await TeamMember.find({ businessId: businessIdFor(req) }).sort({ createdAt: 1, _id: 1 }).lean();
  return ok(res, members);
});

// POST /api/chat   body: { message }   ->  { reply }
export const chat = asyncHandler(async (req, res) => {
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim()) return fail(res, "Message is required", 400);
  if (message.length > 500) return fail(res, "Message is too long (max 500 characters)", 400);
  return ok(res, await answer(message));
});

// PUT /api/admin/notice   body: { message, isActive }   (login required)
export const saveNotice = asyncHandler(async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const isActive = req.body?.isActive === true;
  if (message.length > 300) return fail(res, "The notice must be 300 characters or fewer.", 400);
  if (isActive && !message) return fail(res, "Write a message before turning the notice on.", 400);

  // One notice per business: update it, or create it the first time
  const notice = await Notice.findOneAndUpdate(
    { businessId: businessIdFor(req) },
    { $set: { message, isActive } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();
  return ok(res, { message: notice.message, isActive: notice.isActive });
});

// ---------------------------------------------------------------------------
// Knowledge base / FAQ editor (login required). The public FAQ page and the chat read these entries.
// ---------------------------------------------------------------------------
const CATEGORIES = ["general", "planning", "booking", "pricing", "safety"];

function parseEntry(body = {}) {
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  const category = body.category === undefined || body.category === "" ? "general" : body.category;
  const isActive = body.isActive === undefined ? true : body.isActive === true;

  const errors = [];
  if (!question) errors.push("Write the question.");
  else if (question.length > 300) errors.push("The question must be 300 characters or fewer.");
  if (!answer) errors.push("Write the answer.");
  else if (answer.length > 2000) errors.push("The answer must be 2000 characters or fewer.");
  if (!CATEGORIES.includes(category)) errors.push(`Category must be one of: ${CATEGORIES.join(", ")}.`);

  return { errors, value: { question, answer, category, isActive } };
}

// GET /api/admin/knowledge  (includes switched-off entries so the owner can turn them back on)
export const listKnowledge = asyncHandler(async (req, res) => {
  const items = await KnowledgeEntry.find({ businessId: businessIdFor(req) }).sort({ createdAt: 1, _id: 1 }).lean();
  return ok(res, items);
});

// POST /api/admin/knowledge
export const createKnowledge = asyncHandler(async (req, res) => {
  const { errors, value } = parseEntry(req.body);
  if (errors.length) return fail(res, errors.join(" "), 400);
  const entry = await KnowledgeEntry.create({ ...value, businessId: businessIdFor(req) });
  return ok(res, entry, 201);
});

// PUT /api/admin/knowledge/:id
export const updateKnowledge = asyncHandler(async (req, res) => {
  const { errors, value } = parseEntry(req.body);
  if (errors.length) return fail(res, errors.join(" "), 400);
  const entry = await KnowledgeEntry.findOneAndUpdate(
    { _id: req.params.id, businessId: businessIdFor(req) }, // businessId in the filter = owners can only touch their own entries
    { $set: value },
    { new: true }
  ).lean();
  if (!entry) return fail(res, "FAQ entry not found.", 404);
  return ok(res, entry);
});

// DELETE /api/admin/knowledge/:id
export const deleteKnowledge = asyncHandler(async (req, res) => {
  const entry = await KnowledgeEntry.findOneAndDelete({ _id: req.params.id, businessId: businessIdFor(req) }).lean();
  if (!entry) return fail(res, "FAQ entry not found.", 404);
  return ok(res, { deleted: true });
});
