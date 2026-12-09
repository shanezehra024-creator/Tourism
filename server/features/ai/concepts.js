// Same idea, different words: maps English, Roman Urdu and Urdu-script words to one "concept",
// so "price", "kitne ka", "qeemat" and "قیمت" all match each other. Add words here when the test set misses something.
import { tokenize } from "./text.js";

const RAW = {
  price: "price cost rate fee fare charge charges budget kitna kitne kitni qeemat keemat kimat paisa paise paisay rupay rupees pkr kharcha kiraya قیمت کتنا کتنے کتنی پیسے روپے کرایہ خرچہ ریٹ",
  cheap: "cheap cheapest budget affordable sasta saste sasti low lowest سستا سستی",
  book: "book booking reserve reservation seat seats register registration confirm bukking بکنگ بک سیٹ ریزرو",
  date: "date dates when departure departures schedule next upcoming kab tareekh tarikh month تاریخ کب روانگی",
  cancel: "cancel cancellation refund return wapas wapsi money back منسوخ کینسل واپس ریفنڈ",
  payment: "pay payment advance deposit installment jazzcash easypaisa bank transfer card cash adaigi ادائیگی ایڈوانس جمع",
  weather: "weather temperature cold snow snowfall rain mausam barf barish thand sardi garmi موسم برف بارش سردی ٹھنڈ",
  pack: "pack packing clothes clothing wear warm jacket shoes luggage bag kapre kapray samaan saman سامان کپڑے جیکٹ",
  included: "include included includes inclusive shamil شامل",
  food: "food meal meals breakfast lunch dinner eat khana nashta halal کھانا ناشتہ",
  stay: "hotel hotels stay accommodation room rooms camp camping night nights rehna rehne kamra ہوٹل کمرہ رہائش",
  transport: "transport vehicle car coaster bus jeep van flight fly air gari gaari گاڑی جیپ بس پرواز",
  pickup: "pickup pick start starting leave meet meeting point islamabad lahore rawalpindi karachi kahan se شروع اسلام آباد لاہور",
  kids: "kid kids child children baby infant family bache bachon bachay بچے بچوں فیملی خاندان",
  documents: "cnic id passport document documents permit noc foreigner foreign shanakhti شناختی کارڈ پاسپورٹ",
  offer: "offer discount deal promo sale off group rayat riayat رعایت ڈسکاؤنٹ آفر",
  safety: "safe safety secure security danger dangerous landslide road roads mehfooz محفوظ سڑک",
  duration: "days day long duration din dino دن دنوں",
  honeymoon: "honeymoon couple couples newly married shadi ہنی مون جوڑے",
  contact: "contact phone number call whatsapp email mail address office reach talk human person agent rabta raabta number فون نمبر رابطہ واٹس ایپ ای میل پتہ",
  trips: "trip trips tour tours package packages destination destinations jagah jagahen places plan پیکج پیکجز ٹور سیر",
  greeting: "hello hey salam salaam assalam assalamualaikum aoa slam سلام السلام علیکم",
  thanks: "thanks thank shukriya shukria jazakallah شکریہ",
  // places
  hunza: "hunza karimabad attabad passu ہنزہ کریم آباد",
  skardu: "skardu shangrila deosai shigar سکردو دیوسائی",
  swat: "swat kalam malam jabba سوات کالام",
  neelum: "neelum kashmir keran sharda arang kel نیلم کشمیر",
  naran: "naran kaghan babusar saiful muluk ناران کاغان",
  chitral: "chitral kalash چترال کیلاش",
  ghizer: "ghizer phander gupis غذر",
  astore: "astore rama استور",
  diamer: "diamer fairy meadows nanga parbat فیری میڈوز",
};

export const CONCEPTS = {};
for (const [id, words] of Object.entries(RAW)) for (const t of tokenize(words)) (CONCEPTS[t] ||= new Set()).add(id);

export const REGIONS = ["hunza", "skardu", "swat", "neelum", "naran", "chitral", "ghizer", "astore", "diamer"];

// Tokens plus "#concept" tags for every token that belongs to a concept.
export function withConcepts(tokens) {
  const out = new Set(tokens);
  for (const t of tokens) for (const c of CONCEPTS[t] || []) out.add("#" + c);
  return out;
}
