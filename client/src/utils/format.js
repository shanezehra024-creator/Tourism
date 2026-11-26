export function formatPKR(amount) {
  const n = Number(amount) || 0;
  return `Rs. ${n.toLocaleString("en-US")}`;
}

export function formatDate(iso, lang = "en") {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}
