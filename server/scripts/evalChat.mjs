// Prints how well the no-key chatbot does on the test sets.   node scripts/evalChat.mjs
import { evaluate, holdout } from "../features/ai/eval/run.js";

for (const [name, set] of [["Test set (40, used for tuning)", undefined], ["Held-out set (16, not tuned on)", holdout]]) {
  const r = evaluate(set ? { set } : {});
  console.log(`\n${name}: ${r.accuracy}% correct  (English ${r.byLanguage.en}%, Roman Urdu ${r.byLanguage["roman-ur"]}%, Urdu ${r.byLanguage.ur}%), language detected right ${r.languageAccuracy}%`);
  for (const x of r.rows.filter((x) => !x.ok)) console.log(`  MISS  "${x.q}"  wanted ${x.expect}, got ${x.got} (score ${x.score})`);
}
