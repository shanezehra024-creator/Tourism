// 16 extra messages written AFTER tuning and never used to tune: the honest accuracy number.
export default [
  { lang: "en", q: "do i need to pay everything upfront?", expect: "payment" },
  { lang: "en", q: "what happens to my money if i cant go", expect: "cancel" },
  { lang: "en", q: "which hotel will we stay in", expect: "stay" },
  { lang: "en", q: "Is the road to Skardu safe these days?", expect: "safety" },
  { lang: "en", q: "how much for fairy meadows", expect: "trip:diamer" },
  { lang: "en", q: "show me your packages", expect: "trip_list" },
  { lang: "en", q: "do you rent camera drones?", expect: "handoff" },
  { lang: "roman-ur", q: "Lahore se pickup milega?", expect: "pickup" },
  { lang: "roman-ur", q: "neelum ka trip kitne din ka hai", expect: "trip:neelum" },
  { lang: "roman-ur", q: "hotel kaisa hoga kamra alag milega?", expect: "stay" },
  { lang: "roman-ur", q: "sasta package konsa hai", expect: "trip_list" },
  { lang: "roman-ur", q: "kya visa lagwa ke doge dubai ka?", expect: "handoff" },
  { lang: "ur", q: "چترال کا ٹور کب ہے؟", expect: "trip:chitral" },
  { lang: "ur", q: "کیا سڑک محفوظ ہے؟", expect: "safety" },
  { lang: "ur", q: "ہوٹل کیسا ہوگا؟", expect: "stay" },
  { lang: "ur", q: "کیا آپ گاڑی کرائے پر دیتے ہیں؟", expect: "handoff" },
];
