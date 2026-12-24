// Turns CASCADE's saved result files into one small JSON for the site.
// Usage: node scripts/make-cascade-data.mjs <path-to-CASCADE-repo>
// Nothing is invented or recomputed: values are copied from results/*.csv.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = process.argv[2];
if (!repo) { console.error('Pass the CASCADE repo path'); process.exit(1); }
const csv = (f) => {
  const [head, ...rows] = readFileSync(join(repo, 'results', f), 'utf8').trim().split(/\r?\n/);
  const keys = head.split(',');
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])));
};

const prop = csv('experiment2_shock_propagation.csv');
const events = [];
for (const r of prop) {
  let e = events.find((x) => x.name === r.event);
  if (!e) events.push(e = { name: r.event, date: r.date, source: r.source, shock: Number(r.shock_val), spillover: {} });
  e.spillover[r.target] = Number(r.spillover);
}
const assets = [...new Set(prop.flatMap((r) => [r.source, r.target]))];

const acc = csv('experiment1_accuracy.csv').map((r) => ({
  model: r.model, horizon: r.horizon, mse: Number(r.mse), directional: Number(r.directional_accuracy),
}));
const dm = csv('diebold_mariano_results.csv').map((r) => ({
  comparison: r.comparison, horizon: r.horizon, p: Number(r.p_value),
  better: r.better_model, significant: r.significant_at_5pct === 'True',
}));

const out = { source: 'CASCADE results/*.csv (experiment1, experiment2, diebold_mariano)', assets, events, accuracy: acc, dm };
const to = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'cascade.json');
writeFileSync(to, JSON.stringify(out));
console.log(assets.length, 'assets;', events.length, 'events;', out.accuracy.length, 'accuracy rows;', dm.length, 'tests ->', to);
