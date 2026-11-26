// Same formula as client/src/utils/pricing.js (SHARED.md section 5).
// The server ALWAYS recomputes the price and never trusts the number from the browser.
export function calculatePricePerPerson(trip, groupSize) {
  const size = Math.min(12, Math.max(2, Number(groupSize) || 2));
  const perPerson = trip.basePricePerPerson + (trip.sharedCost || 0) / size;
  return Math.round(perPerson / 500) * 500;
}
