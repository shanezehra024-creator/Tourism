import { fail } from "../utils/respond.js";

export function notFound(req, res) {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

// Express recognises this as the error handler because it has 4 arguments.
export function errorHandler(err, req, res, next) {
  if (err.name === "ValidationError") {
    const msg = Object.values(err.errors).map((e) => e.message).join(", ");
    return fail(res, msg, 400);
  }
  if (err.name === "CastError") return fail(res, "Invalid id", 400);
  if (err.code === 11000) return fail(res, "That value already exists", 409);
  const status = err.status || 500;
  if (status >= 500) console.error(err); // only real crashes get logged, not normal "400 not enough seats" replies
  return fail(res, err.message || "Server error", status);
}
