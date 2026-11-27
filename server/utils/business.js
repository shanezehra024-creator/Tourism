// Data isolation helper (SHARED.md, "businessId on every document").
// EVERY database query must filter by businessId. Use this to get the right one:
//   - logged-in admin/owner  -> their own user's businessId
//   - public visitor         -> "main" (the single demo business)
// Example:  Trip.find({ businessId: businessIdFor(req), isActive: true })
export const DEFAULT_BUSINESS_ID = "main";

export const businessIdFor = (req) => req.user?.businessId || DEFAULT_BUSINESS_ID;
