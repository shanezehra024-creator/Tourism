// Text helpers for English, Urdu script and Roman Urdu ("kitna hai?").
// Everything (questions, FAQ entries, word lists) goes through the same tokenize(), so spellings line up.

const DIACRITICS = /[ً-ٰٟۖ-ۭـ]/g;

// Makes different spellings of the same Urdu letters identical, strips accents, unifies digits.
export function normalizeText(input) {
  return String(input ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(DIACRITICS, "")
    .replace(/[يىێ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ەهۃ]/g, "ہ")
    .replace(/ۂ/g, "ہ")
    .replace(/ھ/g, "") // do-chashmi he: "بھی" and "بی", "کھانا" and "کانا" are written both ways
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/(\d),(?=\d{3}\b)/g, "$1"); // "50,000" -> "50000"
}

const isLatin = (w) => /[a-z]/.test(w);

// "kitnaaa" -> "kitna", "bookk" -> "bok" (applied to the question AND to our word lists, so they still match)
const squash = (w) => w.replace(/(.)\1+/g, "$1");

// Very small English stemmer. FIX: the old "-es" rule turned "prices" into "pric" while "price" stayed "price",
// so plural and singular never matched. Now: "ies" -> "y", "-xes/-ches/-shes/-sses" -> drop "es", other "-s" -> drop "s".
function stem(w) {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(x|ch|sh|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

export const canon = (token) => (isLatin(token) ? stem(squash(token)) : token);

export function tokenize(text) {
  return (normalizeText(text).match(/[\p{L}\p{N}]+/gu) || []).map(canon);
}

// Words that carry no meaning on their own (English, Roman Urdu, Urdu script).
// FIX: removed "offer/offers/offering" (sir wants the bot to answer about offers, so they must count) and the
// duplicate entries. Words shared by English and Roman Urdu ("to", "me", "is", "do") are listed once.
export const STOPWORDS = new Set(
  tokenize(
    `a an the is are am was were be been do does did can could would should will shall may might i me my we our you your it its
     they them their he she this that these those to of in on at for with from by and or but if so as about into than then there here
     what which who whom whose where why also just please tell show give help know want need like get let kindly any some all very much
     many other such only own same too now lot provide available have has having hi o
     ka ki ke ko kya hai hain ho hoga hogi hoge tha thi mein se par pe per aur ya bhi toh ye yeh wo woh us un
     kaun kon sa si ap aap aapka aapki aapke apna apni apne mujhe mera meri mere hum humein hamara hamari hamare hamein tum tumhara
     kar karna karni karne karein kara karo karen karwana karwani karwa liye lie liay wala wali wale jaye jaaye jata jati jate
     jana jaana ga gi ge gaya gayi rahe raha rahi rahega rahegi hota hoti hote hon hun sakta sakti sakte dena dein de lena lein lo
     batao batain bataein bataen dikhao dikhaein dikhain bata dikha chahiye chahie nahi nahin na haan han ji jee acha theek thik sab
     sabse bohat bahut bohot koi kuch aj aaj abhi pehle phir lag lage lagay mil milta milti milay sath saath sy
     ghoomne ghoomna ghumne ghoomen ghoomein safar jaen jain jayen girne girna parta parti parte padta padti
     kaise kese kaisa kaisi kesa kesi wahan yahan le ja jaa milenge milega milegi milay mile chalega chalegi karun karu karwate karwatay konsa kaunsa konsi kaunsi kon si
     کا کی کے کو میں سے پر اور یا بھی تو یہ وہ ہے ہیں ہو ہوگا ہوگی ہوں تھا تھی کون سا سی کیا مجھے میرا میری ہم ہمیں ہمارا آپ آپکا آپکی
     کر کرنا کرنی کریں لیے والا والی جائے جانا گا گی گے سکتا سکتی سکتے دینا دیں لینا بتائیں بتاؤ دکھاؤ چاہیے چاہئے نہیں ہاں جی اچھا ٹھیک
     سب زیادہ کم بہت کوئی کچھ ایک گیا ہوگیا ہوجائے جانے پڑتا پڑتی کیسے کیسا کیسی وہاں یہاں ملیں ملے ملے گا ساتھ جا ضروری کرنے کرتے`
  )
);

const ROMAN_MARKERS = new Set(
  tokenize(
    `kya ka ki ke ko hai hain hoga hogi kitna kitne kitni kab kaise kese kyun nahi nahin chahiye mujhe mera meri aap apna apni humein
     hamare liye bhi aur wala wali karna karni karein dena jana jaana batao batain bataein dikhao mein assalam salam alaikum shukriya
     shukria jazakallah rasta barf barish mausam kapre khana paisay paise sasta zyada dosto marzi acha acchi behtar kahan kidhar
     parta padta sakta sakti honge karne karte milenge milega chalega wapas pe sath kaisa kaise wahan koi kuch`
  )
); // FIX: dropped "log" and "hon" (also English words: "log in", "hon")

// "en" | "ur" (Urdu script) | "roman-ur" (Urdu written in English letters)
export function detectLanguage(text) {
  const s = String(text ?? "");
  const urdu = (s.match(/[؀-ۿ]/g) || []).length;
  const latin = (s.match(/[a-zA-Z]/g) || []).length;
  if (urdu > 0 && urdu >= latin) return "ur";
  const toks = tokenize(s).filter((t) => isLatin(t));
  const hits = toks.filter((t) => ROMAN_MARKERS.has(t)).length;
  if (hits >= 2 || (hits >= 1 && hits / Math.max(toks.length, 1) >= 0.25)) return "roman-ur";
  return "en";
}

// Letter trigrams, so "bookng" or "hunzaa" still resemble "booking" and "hunza".
export function trigrams(text) {
  const s = ` ${normalizeText(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const map = new Map();
  for (let i = 0; i < s.length - 2; i++) {
    const g = s.slice(i, i + 3);
    map.set(g, (map.get(g) || 0) + 1);
  }
  return map;
}

export function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (const [k, v] of a) { na += v * v; const w = b.get(k); if (w) dot += v * w; }
  for (const v of b.values()) nb += v * v;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}
