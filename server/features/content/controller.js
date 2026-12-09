import KnowledgeEntry from "../../models/KnowledgeEntry.js";
import Notice from "../../models/Notice.js";
import Settings from "../../models/Settings.js";
import TeamMember from "../../models/TeamMember.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";
import { businessIdFor } from "../../utils/business.js";
import { answer } from "./chat.js";
import { onChatMessage } from "../automation/hooks.js";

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
  const businessId = businessIdFor(req);
  const { reply, handedOff, language } = await answer(message, { businessId });
  // n8n: unanswered questions go to the FAQ-suggestion list; night messages count as after-hours
  onChatMessage({ question: message, answered: !handedOff, businessId, channel: "web", language });
  return ok(res, { reply });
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

// ---------------------------------------------------------------------------
// Business settings (login required). Feeds the Contact page, WhatsApp button, footer and home stats.
// ---------------------------------------------------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/;
const str = (v) => (typeof v === "string" ? v.trim() : "");

function parseSettings(body = {}) {
  const errors = [];
  const businessName = str(body.businessName);
  const tagline = str(body.tagline);
  const phone = str(body.phone);
  const whatsapp = str(body.whatsapp);
  const email = str(body.email);
  const address = str(body.address);
  const socials = { instagram: str(body.socials?.instagram), facebook: str(body.socials?.facebook), tiktok: str(body.socials?.tiktok) };

  if (!businessName || businessName.length > 100) errors.push("Business name is required (up to 100 characters).");
  if (tagline.length > 200) errors.push("The tagline must be 200 characters or fewer.");
  if (phone && !/^[0-9+\-\s()]{7,30}$/.test(phone)) errors.push("Phone number can only contain digits, spaces, + - ( ).");
  if (whatsapp && !/^[0-9]{10,15}$/.test(whatsapp)) errors.push("WhatsApp number must be digits only with the country code, like 923001234567.");
  if (email && (!EMAIL_RE.test(email) || email.length > 120)) errors.push("Please enter a valid email address.");
  if (address.length > 200) errors.push("The address must be 200 characters or fewer.");
  for (const [name, link] of Object.entries(socials)) {
    if (link && (!URL_RE.test(link) || link.length > 200)) errors.push(`The ${name} link must start with http:// or https://.`);
  }

  const stats = {};
  for (const key of ["happyTravelers", "toursDone", "positivePercent", "yearsExperience"]) {
    const raw = body.stats?.[key];
    const n = raw === undefined || raw === "" || raw === null ? 0 : Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 10000000) errors.push(`${key} must be a whole number from 0 to 10,000,000.`);
    stats[key] = n;
  }
  if (stats.positivePercent > 100) errors.push("positivePercent cannot be more than 100.");

  return { errors, value: { businessName, tagline, phone, whatsapp, email, address, socials, stats } };
}

// PUT /api/admin/settings   (send ALL the fields, like the editor does)
export const saveSettings = asyncHandler(async (req, res) => {
  const { errors, value } = parseSettings(req.body);
  if (errors.length) return fail(res, errors.join(" "), 400);
  const settings = await Settings.findOneAndUpdate(
    { businessId: businessIdFor(req) },
    { $set: value },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();
  return ok(res, settings);
});

// ---------------------------------------------------------------------------
// Team members (login required). Public list is GET /api/team.
// ---------------------------------------------------------------------------
function parseMember(body = {}) {
  const errors = [];
  const name = str(body.name);
  const role = str(body.role);
  const bio = str(body.bio);
  const photo = str(body.photo);

  if (!name || name.length > 100) errors.push("Name is required (up to 100 characters).");
  if (role.length > 100) errors.push("The role must be 100 characters or fewer.");
  if (bio.length > 500) errors.push("The bio must be 500 characters or fewer.");
  // Only our own image folders or a normal https link. Blocks things like javascript: in an <img> address.
  const photoOk = !photo || ((/^\/(uploads|images)\/[A-Za-z0-9_\-./]+$/.test(photo) || /^https:\/\/\S+$/.test(photo)) && !photo.includes("..") && photo.length <= 300);
  if (!photoOk) errors.push("The photo must be an uploaded image or a https link.");

  return { errors, value: { name, role, bio, photo } };
}

// POST /api/admin/team
export const createMember = asyncHandler(async (req, res) => {
  const { errors, value } = parseMember(req.body);
  if (errors.length) return fail(res, errors.join(" "), 400);
  return ok(res, await TeamMember.create({ ...value, businessId: businessIdFor(req) }), 201);
});

// PUT /api/admin/team/:id
export const updateMember = asyncHandler(async (req, res) => {
  const { errors, value } = parseMember(req.body);
  if (errors.length) return fail(res, errors.join(" "), 400);
  const member = await TeamMember.findOneAndUpdate(
    { _id: req.params.id, businessId: businessIdFor(req) },
    { $set: value },
    { new: true }
  ).lean();
  if (!member) return fail(res, "Team member not found.", 404);
  return ok(res, member);
});

// DELETE /api/admin/team/:id
export const deleteMember = asyncHandler(async (req, res) => {
  const member = await TeamMember.findOneAndDelete({ _id: req.params.id, businessId: businessIdFor(req) }).lean();
  if (!member) return fail(res, "Team member not found.", 404);
  return ok(res, { deleted: true });
});
