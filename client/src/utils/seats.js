// Summit Night helpers for the seat alerts. Seat numbers always come from the API, never from here.
export const fill = (text, vars) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(String(v)), text);

export const shortDate = (iso, lang = "en") => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short" });
};

// How full a departure is, 0 to 100.
export const bookedPercent = (d) => {
  const total = Number(d?.totalSeats) || 0;
  if (!total) return 0;
  return Math.min(100, Math.max(0, Math.round((1 - (Number(d.seatsLeft) || 0) / total) * 100)));
};
