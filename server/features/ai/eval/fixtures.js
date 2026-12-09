// Sample data for the chatbot evaluation (no database needed). Mirrors the kind of FAQs and trips in the seed.
export const faqs = [
  { id: "book", category: "booking", question: "How do I book a trip?", answer: "Pick a trip and a departure date, fill in the booking request form and we confirm on WhatsApp within a few hours. Your seat is reserved once we approve the request." },
  { id: "payment", category: "booking", question: "How can I pay?", answer: "Pay a 30% advance by bank transfer, JazzCash or EasyPaisa after we approve your request. The rest is paid before departure." },
  { id: "cancel", category: "policies", question: "What is your cancellation and refund policy?", answer: "Cancel 7 or more days before departure for a full refund of the advance. Within 7 days, 50% of the advance is refunded." },
  { id: "pack", category: "travel", question: "What should I pack?", answer: "Warm jacket, comfortable walking shoes, sunglasses, sunscreen, power bank and your CNIC. In winter add gloves and thermal wear." },
  { id: "weather", category: "travel", question: "How is the weather in the north?", answer: "Summer days are pleasant (15 to 25°C) and nights are cold. From November to March there is snow and roads can close." },
  { id: "kids", category: "travel", question: "Can I bring children?", answer: "Yes, families are welcome. Children under 5 travel free without a separate seat; under 12 get a discount." },
  { id: "documents", category: "travel", question: "What documents do I need?", answer: "Pakistani citizens need their original CNIC. Foreigners need a passport and visa; some areas need an NOC, which we arrange." },
  { id: "pickup", category: "travel", question: "Where does the trip start from?", answer: "All trips start from Islamabad (Faizabad pickup point). Pickup from Lahore is available on request for groups." },
  { id: "food", category: "travel", question: "Is food included?", answer: "Breakfast and dinner are included on all trips. Lunch is on your own so you can try local food." },
  { id: "stay", category: "travel", question: "Where will we stay?", answer: "Clean 3-star hotels or guest houses on twin sharing. Private rooms are available for couples and families at extra cost." },
  { id: "offer", category: "booking", question: "Do you have any discounts or offers?", answer: "Groups of 6 or more get 10% off, and university students get 5% off with a valid student card." },
  { id: "safety", category: "travel", question: "Is it safe to travel to the northern areas?", answer: "Yes. We use experienced local drivers, follow weather and road updates daily and change plans if a road is unsafe." },
];

export const trips = [
  { _id: "t1", slug: "hunza-5-days", title: "Hunza Valley 5 Days", region: "hunza", tripType: "cultural", category: "family", durationDays: 5, basePricePerPerson: 45000, seasons: ["spring", "summer", "autumn"] },
  { _id: "t2", slug: "skardu-6-days", title: "Skardu and Deosai 6 Days", region: "skardu", tripType: "adventure", category: "friends", durationDays: 6, basePricePerPerson: 58000, isByAir: false, seasons: ["summer"] },
  { _id: "t3", slug: "swat-kalam-3-days", title: "Swat and Kalam 3 Days", region: "swat", tripType: "cultural", category: "family", durationDays: 3, basePricePerPerson: 22000, seasons: ["summer", "winter"] },
  { _id: "t4", slug: "naran-kaghan-4-days", title: "Naran Kaghan 4 Days", region: "naran", tripType: "adventure", category: "university", durationDays: 4, basePricePerPerson: 25000, seasons: ["summer"] },
  { _id: "t5", slug: "neelum-4-days", title: "Neelum Valley 4 Days", region: "neelum", tripType: "cultural", category: "honeymoon", durationDays: 4, basePricePerPerson: 30000, seasons: ["summer", "autumn"] },
  { _id: "t6", slug: "fairy-meadows-5-days", title: "Fairy Meadows Trek 5 Days", region: "diamer", tripType: "trekking", category: "friends", durationDays: 5, basePricePerPerson: 52000, seasons: ["summer"] },
  { _id: "t7", slug: "chitral-kalash-6-days", title: "Chitral and Kalash 6 Days", region: "chitral", tripType: "cultural", category: "corporate", durationDays: 6, basePricePerPerson: 55000, seasons: ["summer"] },
];

export const departures = [
  { tripId: "t1", startDate: new Date("2027-04-10"), seatsLeft: 6, totalSeats: 20, status: "open" },
  { tripId: "t2", startDate: new Date("2027-06-05"), seatsLeft: 2, totalSeats: 16, status: "open" },
];

export const settings = { businessName: "Northern Trails", phone: "0300-1234567", whatsapp: "923001234567", email: "info@northerntrails.pk" };
