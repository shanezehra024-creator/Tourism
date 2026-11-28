import { sendMail } from "../../utils/mailer.js";

// "0300 1234567" or "+92 300 1234567" -> "923001234567" (for a wa.me link)
function toWhatsAppNumber(phone) {
  const digits = String(phone).replace(/\D/g, "");
  return digits.startsWith("0") ? "92" + digits.slice(1) : digits;
}

// Emails the owner about a new request. Plain text only, so nothing a visitor types can run as HTML.
export async function notifyOwnerOfNewRequest(request, trip, departure) {
  const lines = [
    `New booking request`,
    ``,
    `Name: ${request.customerName}`,
    `Phone: ${request.phone}`,
    request.email ? `Email: ${request.email}` : null,
    `Trip: ${trip ? trip.title : "General enquiry (no trip chosen)"}`,
    departure ? `Departure: ${new Date(departure.startDate).toDateString()}` : null,
    `Group size: ${request.groupSize}`,
    trip ? `Estimated price: Rs. ${request.estimatedPricePerPerson.toLocaleString("en-US")} per person` : null,
    request.budgetPerPerson ? `Their budget: Rs. ${request.budgetPerPerson.toLocaleString("en-US")} per person` : null,
    request.notes ? `Notes: ${request.notes}` : null,
    ``,
    `Reply on WhatsApp: https://wa.me/${toWhatsAppNumber(request.phone)}`,
    `Approve or decline it in the admin panel.`,
  ].filter((line) => line !== null);

  await sendMail({
    subject: `New booking request: ${trip ? trip.title : "General enquiry"} (${request.groupSize} people)`,
    text: lines.join("\n"),
  });
}
