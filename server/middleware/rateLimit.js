import rateLimit from "express-rate-limit";
import { fail } from "../utils/respond.js";

const handler = (req, res) => fail(res, "Too many requests. Please wait a little and try again.", 429);
const base = { standardHeaders: true, legacyHeaders: false, handler };

// 10 login attempts per 15 minutes per IP (stops password guessing)
export const loginLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 10 });

// Public forms (booking requests, reviews, contact): 20 per 15 minutes per IP
export const publicFormLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 20 });

// Chat: 20 messages per minute per IP
export const chatLimiter = rateLimit({ ...base, windowMs: 60 * 1000, limit: 20 });
