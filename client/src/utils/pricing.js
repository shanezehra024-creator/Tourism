// Price formula from SHARED.md section 5. The server (Person 2) uses the SAME formula.
// pricePerPerson = round((basePricePerPerson + sharedCost / groupSize) / 500) * 500
export const MIN_GROUP_SIZE = 2;
export const MAX_GROUP_SIZE = 12;

export function calculatePricePerPerson(trip, groupSize) {
  const size = Math.min(MAX_GROUP_SIZE, Math.max(MIN_GROUP_SIZE, Math.round(Number(groupSize)) || MIN_GROUP_SIZE));
  const base = Number(trip?.basePricePerPerson) || 0;
  const shared = Number(trip?.sharedCost) || 0;
  return Math.round((base + shared / size) / 500) * 500;
}
