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
