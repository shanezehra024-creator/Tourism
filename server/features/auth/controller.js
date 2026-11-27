import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import { ok, fail, asyncHandler } from "../../utils/respond.js";

// POST /api/auth/login   body: { email, password }   ->  { token, user }
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return fail(res, "Email and password are required", 400);
  }

  // password is hidden by default, so ask for it explicitly with +password
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

  // Same message for "no such user" and "wrong password" so nobody can probe which emails exist
  const passwordOk = user ? await bcrypt.compare(password, user.password) : false;
  if (!passwordOk) return fail(res, "Invalid email or password", 401);

  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing in .env");
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

  return ok(res, { token, user }); // User's toJSON strips the password hash
});

// GET /api/auth/me   header: Authorization: Bearer <token>   ->  the logged-in user
export const me = asyncHandler(async (req, res) => ok(res, req.user));
