// Form rules and payload building for the booking request form (owner: Person 2).
// Mirrors the server's checks so people see problems before sending. The server re-checks everything.

export const MIN_GROUP = 1; // trip bookings use the same 1 to 12 range as the price calculator (1 = solo)
export const MAX_GROUP = 12;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// values: the form's fields as strings. Returns { fieldName: "message" } (empty object = all good).
export function validateRequestForm(values, { hasTrip }) {
  const errors = {};

  const name = values.customerName.trim();
  if (name.length < 2 || name.length > 100) errors.customerName = "Please enter your name.";

  const phone = values.phone.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (!/^\+?[0-9\s-]+$/.test(phone) || digits < 10 || digits > 13) {
    errors.phone = "Please enter a valid phone number, like 0300 1234567.";
  }

  if (values.email.trim() && !EMAIL_RE.test(values.email.trim())) errors.email = "Please enter a valid email address.";

  if (hasTrip) {
    const group = Number(values.groupSize);
    if (!Number.isInteger(group) || group < MIN_GROUP || group > MAX_GROUP) {
      errors.groupSize = `Choose between ${MIN_GROUP} and ${MAX_GROUP} people.`;
    }
    if (values.budgetPerPerson !== "" && !(Number(values.budgetPerPerson) >= 0)) {
      errors.budgetPerPerson = "Budget must be a number.";
    }
  }

  if (values.notes.length > 1000) errors.notes = "Please keep your message under 1000 characters.";
  return errors;
}

// Builds exactly the fields the server accepts (SHARED.md section 4). Never sends a price or a status.
// trip: the trip being booked (or undefined for the Contact page)
// interestedTrip: optional trip picked from the Contact page dropdown, added to the message text
export function buildPayload(values, { trip, interestedTrip } = {}) {
  const payload = {
    customerName: values.customerName.trim(),
    phone: values.phone.trim(),
    website: values.website, // honeypot: stays empty for humans
  };
  if (values.email.trim()) payload.email = values.email.trim();

  let notes = values.notes.trim();
  if (trip) {
    payload.tripId = trip._id;
    payload.groupSize = Number(values.groupSize);
    if (values.departureId) payload.departureId = values.departureId;
    if (values.budgetPerPerson !== "") payload.budgetPerPerson = Number(values.budgetPerPerson);
  } else if (interestedTrip) {
    notes = `Interested in: ${interestedTrip.title}${notes ? "\n" + notes : ""}`;
  }
  if (notes) payload.notes = notes;
  return payload;
}
