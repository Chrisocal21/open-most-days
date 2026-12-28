/** Counts the marks in docs/TASKS.md and writes the numbers into TRACKER.md. Run it from the main folder: node tools/tracker.mjs */
import { readFileSync, writeFileSync } from 'node:fs';

/** When each phase is being worked on. Change these as the plan changes. */
const WHEN = { 0: 'Now', 1: 'Now', 2: 'On hold', 3: 'Now', 4: 'Later', 5: 'Later', 6: 'Later', 7: 'Next', 8: 'Now', 9: 'Now', 10: 'Later', 11: 'Later', 12: 'On hold', 13: 'On hold', 14: 'On hold', 15: 'Later', 16: 'Now', 17: 'Next', 18: 'Now', 19: 'Now' };
const ORDER = ['Now', 'Next', 'Later', 'On hold'];

const phases = [];
for (const line of readFileSync('docs/TASKS.md', 'utf8').split(/\r?\n/)) {
  const phase = line.match(/^## Phase (\d+): (.*)/), task = line.match(/^(?:### |- )\[([ ~x])\] \d+\.\d+ /);
  if (phase) phases.push({ id: +phase[1], name: phase[2], done: 0, built: 0, all: 0 });
  if (task) { const p = phases.at(-1); p.all++; if (task[1] === 'x') p.done++; if (task[1] === '~') p.built++; }
}
const sum = (key) => phases.reduce((n, p) => n + p[key], 0), of = (n, all) => `${Math.round((n / all) * 100)}%`;
/** Ten blocks: solid is done, shaded is built. */
const bar = (p) => { const solid = Math.round((p.done / p.all) * 10), both = Math.round(((p.done + p.built) / p.all) * 10); return '█'.repeat(solid) + '▒'.repeat(both - solid) + '░'.repeat(10 - both); };
const all = { done: sum('done'), built: sum('built'), all: sum('all') }, left = all.all - all.done - all.built;

const totals = `| | Tasks | Of the whole game |
|---|---|---|
| Done, and you have seen it | ${all.done} | ${of(all.done, all.all)} |
| Built or partly built, waiting for you to look | ${all.built} | ${of(all.built, all.all)} |
| Still to do | ${left} | ${of(left, all.all)} |
| **All** | **${all.all}** | \`${bar(all)}\` |`;
const table = '| When | Phase | Progress | Done | Built, waiting | To do | Built so far |\n|---|---|---|---|---|---|---|\n' + [...phases].sort((a, b) => ORDER.indexOf(WHEN[a.id] ?? 'Later') - ORDER.indexOf(WHEN[b.id] ?? 'Later') || a.id - b.id)
  .map((p) => `| ${WHEN[p.id] ?? 'Later'} | ${p.id}. ${p.name} | \`${bar(p)}\` | ${p.done} | ${p.built} | ${p.all - p.done - p.built} | ${of(p.done + p.built, p.all)} |`).join('\n');

let page = readFileSync('TRACKER.md', 'utf8').replace(/\r\n/g, '\n');
for (const [name, text] of Object.entries({ totals, phases: table })) {
  const spot = new RegExp(`(<!-- ${name} -->\\n)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!spot.test(page)) throw new Error(`TRACKER.md has lost its "${name}" markers`);
  page = page.replace(spot, (_, a, b) => `${a}\n${text}\n\n${b}`);
}
writeFileSync('TRACKER.md', page);
console.log(`${all.done} done, ${all.built} built, ${left} to do, ${all.all} in all`);
