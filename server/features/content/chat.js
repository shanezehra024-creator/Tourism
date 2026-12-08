import KnowledgeEntry from "../../models/KnowledgeEntry.js";
import Settings from "../../models/Settings.js";
import Trip from "../../models/Trip.js";
import { DEFAULT_BUSINESS_ID } from "../../utils/business.js";

// answer(message) -> { reply }
// Rule-based for now. When the AI part comes, ONLY the inside of this function
// changes. The route, the chat widget and the response shape stay exactly the same.

const CATEGORY_WORDS = {
  pricing: ["price", "prices", "cost", "rate", "rates", "kitna", "kitne", "qeemat", "paisa", "paise", "pay", "advance"],
  booking: ["book", "booking", "seat", "seats", "reserve", "custom", "customize"],
  safety: ["weather", "road", "safe", "safety", "closed", "band", "mausam"],
  planning: ["pack", "bring", "saman", "best", "time", "season", "when", "kab"],
};

const TRIP_WORDS = ["trip", "trips", "tour", "tours", "package", "packages", "itinerary", "destination", "destinations", "places"];
const GREETINGS = ["hi", "hello", "hey", "salam", "assalam", "aoa"];

const words = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2);

export async function answer(message) {
  const text = String(message || "").trim();
  const tokens = words(text);

  if (tokens.length === 0 || GREETINGS.includes(text.toLowerCase().split(/\s+/)[0])) {
    return { reply: "Hello! Ask me about our trips, prices, dates or how to book. I will do my best to help." };
  }

  // "Tour packages" / "what trips do you have": answer from the real trip list, never from guesswork
  const otherTopic = Object.values(CATEGORY_WORDS).flat();
  if (tokens.some((t) => TRIP_WORDS.includes(t)) && !tokens.some((t) => otherTopic.includes(t))) {
    const trips = await Trip.find({ businessId: DEFAULT_BUSINESS_ID, isActive: true }).select("title").limit(12).lean();
    if (trips.length) {
      return { reply: `Our current trips: ${trips.map((t) => t.title).join(", ")}. Open the Trips page for dates and prices, or tell me your group size and I will help you pick.` };
    }
  }

  const entries = await KnowledgeEntry.find({ businessId: DEFAULT_BUSINESS_ID, isActive: true }).lean();

  // 1) Best word overlap with a FAQ question
  let best = null;
  let bestScore = 0;
  for (const entry of entries) {
    const qWords = new Set(words(entry.question + " " + entry.answer));
    const score = tokens.filter((t) => qWords.has(t)).length;
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  if (best && bestScore >= 2) return { reply: best.answer };

  // 2) Keyword -> category fallback (covers short Roman Urdu messages like "kitna?")
  for (const [category, list] of Object.entries(CATEGORY_WORDS)) {
    if (tokens.some((t) => list.includes(t))) {
      const match = entries.find((e) => e.category === category);
      if (match) return { reply: match.answer };
    }
  }

  // 3) Don't guess. Hand over to the owner.
  const settings = await Settings.findOne({ businessId: DEFAULT_BUSINESS_ID }).lean();
  const wa = settings?.whatsapp ? ` You can also WhatsApp us on +${settings.whatsapp}.` : "";
  return { reply: `I am not sure about that one, so I will leave it to the team.${wa}`, handedOff: true };
}
