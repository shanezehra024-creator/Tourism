// Public content: FAQs, notice banner, business settings, team, chat (owner: Person 2).
// Names fixed by SHARED.md section 7. The admin editors (saveNotice etc.) are added with the admin screens.
import { http, unwrap, toError } from "../../services/apiUtils.js";

async function get(path) {
  try {
    return unwrap(await http.get(path));
  } catch (err) {
    throw toError(err);
  }
}

export const getFaqs = () => get("/faqs");         // -> [{ _id, question, answer, category }]
export const getNotice = () => get("/notice");     // -> { message, isActive }  (show the banner only if isActive)
export const getSettings = () => get("/settings"); // -> { businessName, tagline, phone, whatsapp, email, address, socials, stats }
export const getTeam = () => get("/team");         // -> [{ _id, name, role, bio, photo }]

// sendChatMessage(message) -> { reply }
export async function sendChatMessage(message) {
  try {
    return unwrap(await http.post("/chat", { message }));
  } catch (err) {
    throw toError(err);
  }
}

// saveNotice(message, isActive) -> { message, isActive }   (admin: needs login)
export async function saveNotice(message, isActive) {
  try {
    return unwrap(await http.put("/admin/notice", { message, isActive }));
  } catch (err) {
    throw toError(err);
  }
}

// ---- FAQ / knowledge base editor (admin: needs login) ----
// getKnowledge() -> every entry, including switched-off ones
export const getKnowledge = () => get("/admin/knowledge");

// saveKnowledgeEntry(entry): creates it, or updates it when entry has an _id
// entry: { _id?, question, answer, category, isActive }
export async function saveKnowledgeEntry(entry) {
  const { _id, ...fields } = entry;
  try {
    return unwrap(_id ? await http.put(`/admin/knowledge/${_id}`, fields) : await http.post("/admin/knowledge", fields));
  } catch (err) {
    throw toError(err);
  }
}

// deleteKnowledgeEntry(id) -> { deleted: true }
export async function deleteKnowledgeEntry(id) {
  try {
    return unwrap(await http.delete(`/admin/knowledge/${id}`));
  } catch (err) {
    throw toError(err);
  }
}

// ---- Business settings + team (admin: needs login) ----
// saveSettings(settings) -> the saved settings. Send ALL fields (the editor does).
export async function saveSettings(settings) {
  try {
    return unwrap(await http.put("/admin/settings", settings));
  } catch (err) {
    throw toError(err);
  }
}

// saveTeamMember(member): creates it, or updates it when member has an _id
// member: { _id?, name, role, bio, photo }
export async function saveTeamMember(member) {
  const { _id, ...fields } = member;
  try {
    return unwrap(_id ? await http.put(`/admin/team/${_id}`, fields) : await http.post("/admin/team", fields));
  } catch (err) {
    throw toError(err);
  }
}

// deleteTeamMember(id) -> { deleted: true }
export async function deleteTeamMember(id) {
  try {
    return unwrap(await http.delete(`/admin/team/${id}`));
  } catch (err) {
    throw toError(err);
  }
}
