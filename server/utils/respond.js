// One response format for the whole API (SHARED.md section 5):
//   { success: true, data }  or  { success: false, message }

export const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });

export const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

// Wraps async route handlers so a thrown error goes to the error middleware
// instead of crashing the server. Use: router.get("/", asyncHandler(async (req,res)=>{...}))
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
