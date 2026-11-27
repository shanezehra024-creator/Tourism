import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { fail } from "../utils/respond.js";

// Put on any route that needs a logged-in user:
//   router.get("/admin/stats", requireAuth, handler)
// The browser sends:  Authorization: Bearer <token>
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return fail(res, "Please log in", 401);

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return fail(res, "This account no longer exists", 401);

    req.user = user; // available in every handler after this
    next();
  } catch (err) {
    return fail(res, "Session expired, please log in again", 401);
  }
}

// Optional extra guard:  router.post("/admin/businesses", requireAuth, requireRole("admin"), handler)
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : fail(res, "You do not have permission to do that", 403);
