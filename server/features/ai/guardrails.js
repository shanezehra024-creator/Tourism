// The AI may only repeat numbers (prices, dates, seats, phone numbers) that our own facts contain.
// Any other number in its reply = it may have made something up -> we throw the reply away and use the no-key answer.
const nums = (s) => String(s).replace(/(\d),(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) || [];

export function inventedNumbers(reply, facts) {
  const allowed = new Set(nums(facts));
  return nums(reply).filter((n) => !allowed.has(n));
}

// Also refuse any reply that claims a booking is confirmed (bookings are only ever pending requests).
const CLAIMS_CONFIRMED = /\b(booking|seat|seats)\b[^.]*\b(is|are|has been|have been)\s+(confirmed|booked|reserved)\b|\bconfirmed your\b/i;

export const replyIsSafe = (reply, facts) => inventedNumbers(reply, facts).length === 0 && !CLAIMS_CONFIRMED.test(reply);
