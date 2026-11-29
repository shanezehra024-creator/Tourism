export function formatPKR(amount) {
  const n = Number(amount) || 0;
  return `Rs. ${n.toLocaleString("en-US")}`;
}

export function formatDate(iso, lang = "en") {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Lists from the API should be arrays; if anything else arrives, treat it as "no items" instead of crashing.
export const asList = (value) => (Array.isArray(value) ? value : []);
