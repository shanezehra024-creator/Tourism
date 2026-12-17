// Urdu / English text checker. Run from the client folder:   node scripts/check-i18n.mjs
// 1. keys used with t("...") that are missing in the English or Urdu dictionaries
// 2. English keys that have no Urdu twin
// 3. words typed straight into the page (never translated), so you can find them
// The admin screens are skipped on purpose (they are English only).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SRC = "src";
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const all = walk(SRC);

// ---- dictionaries: every file in src/i18n named en.js, ur.js, *.en.js or *.ur.js ----
const dicts = { en: {}, ur: {} };
for (const f of all.filter((p) => p.includes(join(SRC, "i18n")))) {
  const lang = /(^|[\\/.])en\.js$/.test(f) ? "en" : /(^|[\\/.])ur\.js$/.test(f) ? "ur" : null;
  if (lang) Object.assign(dicts[lang], (await import(pathToFileURL(f).href)).default);
}
console.log(`Dictionaries: ${Object.keys(dicts.en).length} English keys, ${Object.keys(dicts.ur).length} Urdu keys\n`);

// ---- which files count as "public pages" ----
const pageFiles = all.filter((p) => /\.(jsx|js)$/.test(p) && !/[\\/](admin|i18n|services|hooks|utils|scripts)[\\/]/.test(p) && !/StyleGuide|\.test\./.test(p) && !/main\.jsx$/.test(p));

const used = new Map();     // static key -> files
const prefixes = new Map(); // dynamic key prefix (t(`type.${x}`)) -> files
for (const f of pageFiles) {
  const text = readFileSync(f, "utf8");
  for (const m of text.matchAll(/\bt\(\s*(["'])([^"'`$]+)\1\s*\)/g)) used.set(m[2], [...(used.get(m[2]) || []), f]);
  for (const m of text.matchAll(/\bt\(\s*`([^`$]*)\$\{/g)) prefixes.set(m[1], [...(prefixes.get(m[1]) || []), f]);
}
const rel = (fs) => [...new Set(fs)].map((x) => relative(SRC, x)).join(", ");

let problems = 0;
const section = (title, rows) => { console.log(`== ${title} (${rows.length}) ==`); rows.forEach((r) => console.log("  " + r)); console.log(); problems += rows.length; };

section("Used in pages but MISSING from the Urdu dictionary", [...used].filter(([k]) => !(k in dicts.ur)).map(([k, fs]) => `${k}    <- ${rel(fs)}`));
section("Used in pages but MISSING from the English dictionary", [...used].filter(([k]) => !(k in dicts.en)).map(([k, fs]) => `${k}    <- ${rel(fs)}`));
section("English keys with no Urdu twin", Object.keys(dicts.en).filter((k) => !(k in dicts.ur)));
section("Dynamic keys: prefixes with English entries that have no Urdu twin",
  [...prefixes].flatMap(([p, fs]) => Object.keys(dicts.en).filter((k) => k.startsWith(p) && !(k in dicts.ur)).map((k) => `${k}    <- ${rel(fs)}`)));

// ---- words typed straight into the page ----
const hard = [];
for (const f of pageFiles) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line) || /import |console\./.test(line)) return;
    for (const m of line.matchAll(/>([^<>{}\n]*[A-Za-z]{3,}[^<>{}\n]*)</g)) hard.push(`${relative(SRC, f)}:${i + 1}  text   "${m[1].trim()}"`);
    for (const m of line.matchAll(/\b(aria-label|placeholder|title|alt)="([^"{}]*[A-Za-z]{3,}[^"{}]*)"/g)) hard.push(`${relative(SRC, f)}:${i + 1}  ${m[1]}   "${m[2]}"`);
  });
}
section("Words typed straight into the pages (check each one)", hard);

console.log(problems === 0 ? "All clear." : `${problems} things to look at.`);
