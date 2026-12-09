// Ready-made replies in the visitor's language: "en", "roman-ur" or "ur".
// Prices, dates and seats are ALWAYS filled in from the database, never typed here.
const pkr = (n) => "PKR " + Number(n || 0).toLocaleString("en-US");
const date = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
const site = () => process.env.CLIENT_URL || "http://localhost:5173";

const T = {
  greeting: {
    en: "Hello! Ask me about our trips, prices, dates or how to book.",
    "roman-ur": "Walaikum Assalam! Trips, prices, dates ya booking ke baare mein poochiye.",
    ur: "وعلیکم السلام! ٹرپس، قیمتوں، تاریخوں یا بکنگ کے بارے میں پوچھیں۔",
  },
  thanks: { en: "You're welcome! Anything else?", "roman-ur": "Koi baat nahi! Aur kuch poochna ho to batayein.", ur: "کوئی بات نہیں! اور کچھ پوچھنا ہو تو بتائیں۔" },
  faqLead: { en: "", "roman-ur": "Is baare mein: ", ur: "اس بارے میں: " },
  handoff: {
    en: "I'm not sure about that one, so I've passed your question to our team. They will reply soon.",
    "roman-ur": "Is sawal ka pakka jawab mere paas nahi, is liye maine aap ka sawal team ko bhej diya hai. Woh jald jawab denge.",
    ur: "اس سوال کا پکا جواب میرے پاس نہیں، اس لیے میں نے آپ کا سوال ٹیم کو بھیج دیا ہے۔ وہ جلد جواب دیں گے۔",
  },
  whatsapp: { en: "You can also WhatsApp us", "roman-ur": "Aap humein WhatsApp bhi kar sakte hain", ur: "آپ ہمیں واٹس ایپ بھی کر سکتے ہیں" },
  contact: { en: "You can reach us here:", "roman-ur": "Humse yahan rabta karein:", ur: "ہم سے یہاں رابطہ کریں:" },
  from: { en: "from", "roman-ur": "se shuru", ur: "سے شروع" },
  perPerson: { en: "per person", "roman-ur": "fi banda", ur: "فی کس" },
  days: { en: "days", "roman-ur": "din", ur: "دن" },
  next: { en: "Next departure", "roman-ur": "Agli rawangi", ur: "اگلی روانگی" },
  seats: { en: "seats left", "roman-ur": "seats baqi", ur: "سیٹیں باقی" },
  noDate: { en: "No date is open yet, ask us for the next one.", "roman-ur": "Abhi koi date open nahi, agli date ke liye poochiye.", ur: "ابھی کوئی تاریخ کھلی نہیں، اگلی تاریخ کے لیے پوچھیں۔" },
  book: { en: "Details and booking", "roman-ur": "Tafseel aur booking", ur: "تفصیل اور بکنگ" },
  listLead: { en: "Our current trips:", "roman-ur": "Hamare trips:", ur: "ہمارے ٹرپس:" },
  cheapLead: { en: "Our trips, cheapest first:", "roman-ur": "Hamare trips, sab se saste pehle:", ur: "ہمارے ٹرپس، سب سے سستے پہلے:" },
  priceNote: { en: "Final price depends on group size and is confirmed when you book.", "roman-ur": "Asal qeemat group size par depend karti hai, booking par confirm hogi.", ur: "اصل قیمت گروپ کے سائز پر منحصر ہے، بکنگ پر تصدیق ہوگی۔" },
  noTrips: { en: "There are no trips open right now.", "roman-ur": "Abhi koi trip open nahi hai.", ur: "ابھی کوئی ٹرپ کھلا نہیں۔" },
};
const t = (key, lang) => T[key][lang] ?? T[key].en;

export function tripLine(trip, departure, lang) {
  const parts = [`${trip.title}: ${trip.durationDays} ${t("days", lang)}, ${pkr(trip.basePricePerPerson)} ${t("perPerson", lang)} (${t("from", lang)})`];
  parts.push(departure ? `${t("next", lang)}: ${date(departure.startDate)} (${departure.seatsLeft} ${t("seats", lang)})` : t("noDate", lang));
  if (trip.slug) parts.push(`${t("book", lang)}: ${site()}/trips/${trip.slug}`);
  return parts.join("\n");
}

export function buildReply(match, { lang, settings = {}, nextDeparture = () => null, trips = [] }) {
  const wa = settings.whatsapp ? ` ${t("whatsapp", lang)}: https://wa.me/${settings.whatsapp}` : "";
  switch (match.type) {
    case "greeting": return t("greeting", lang);
    case "thanks": return t("thanks", lang);
    case "faq": return t("faqLead", lang) + match.item.answer;
    case "trip": return `${tripLine(match.item, nextDeparture(match.item), lang)}\n${t("priceNote", lang)}`;
    case "trips": return match.items.map((x) => tripLine(x, nextDeparture(x), lang)).join("\n\n") + `\n${t("priceNote", lang)}`;
    case "trip_list": {
      const list = [...trips].filter((x) => x.isActive !== false);
      if (!list.length) return t("noTrips", lang) + wa;
      if (match.cheapest) list.sort((a, b) => a.basePricePerPerson - b.basePricePerPerson);
      const lines = list.slice(0, 8).map((x) => `• ${x.title}: ${pkr(x.basePricePerPerson)} ${t("perPerson", lang)}, ${x.durationDays} ${t("days", lang)}`);
      return `${t(match.cheapest ? "cheapLead" : "listLead", lang)}\n${lines.join("\n")}\n${site()}/trips`;
    }
    case "contact": {
      const lines = [
        settings.phone && `📞 ${settings.phone}`,
        settings.whatsapp && `WhatsApp: https://wa.me/${settings.whatsapp}`,
        settings.email && `✉️ ${settings.email}`,
        settings.address && `📍 ${settings.address}`,
      ].filter(Boolean);
      return lines.length ? `${t("contact", lang)}\n${lines.join("\n")}` : t("handoff", lang);
    }
    default: return t("handoff", lang) + wa;
  }
}
