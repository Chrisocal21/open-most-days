/** The file a player sends back: plain words on top, and everything in full underneath for whoever fixes it. No drawing in here. */
import type { Pick } from '../graphics/auto';
import type { Computer } from './computer';
import type { Note } from './log';
import type { Frame, Summary, Totals } from './recorder';

export type Report = {
  made: string; version: string; built: string;
  /** What went wrong, if the game stopped. */
  stopped: string | null;
  graphics: { quality: string; chosen: string; pick: Pick | null };
  film: { length: number; watched: number; summary: Summary; frames: Frame[] } | null;
  computer: Computer;
  loading: { what: string; seconds: number }[]; landRemembered: boolean | null;
  files: { files: number; megabytes: number; missing: string[]; slowest: string[] };
  errors: Note[]; events: Note[];
  farm: { note: string; save: unknown };
};
export const FULL = '===== FULL DETAILS, FOR WHOEVER IS FIXING THE GAME =====';

const n0 = (v: number) => (Number.isFinite(v) ? Math.round(v).toLocaleString('en-US') : '?'), n1 = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : '?');
const table = (rows: string[][]) => { const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length))); return rows.map((r) => '  ' + r.map((c, i) => (i ? c.padStart(w[i]) : c.padEnd(w[i]))).join('  ')); };
const row = (name: string, t: Totals) => [name, n0(t.fps), n0(t.low1), n0(t.lowest), n1(t.cpu), n1(t.gpu), `${n0(t.scale * 100)}%`, n0(t.draws), n0(t.triangles)];
const notes = (list: Note[]) => list.map((e) => `  ${n1(e.at)} s${e.times > 1 ? `, ${e.times} times` : ''}: ${e.what.replace(/\n/g, '\n      ')}`);

export function write(r: Report): string {
  const s = r.film?.summary, out: string[] = ['OPEN MOST DAYS: REPORT', `Made ${r.made.slice(0, 16).replace('T', ' ')} UTC, game version ${r.version}, built ${r.built.slice(0, 16).replace('T', ' ')} UTC`, ''];
  const part = (name: string, lines: string[]) => { if (lines.length) out.push(name, ...lines, ''); };
  const early = r.film && r.film.watched < r.film.length - 0.5 ? `The film was stopped after ${n0(r.film.watched)} of ${n0(r.film.length)} seconds.` : '';
  part('IN SHORT', [
    ...(r.stopped ? [`The game stopped: ${r.stopped}`] : []), ...(s ? [s.verdict, `${n0(s.all.fps)} fps on average, ${n0(s.all.low1)} in the slowest 1%, ${n0(s.all.lowest)} at the very worst.`] : ['The F9 film was not played, so there are no speeds.']),
    ...(early ? [early] : []), `Graphics: ${r.graphics.quality}, ${r.graphics.chosen}.`, `Errors and warnings: ${r.errors.length}. Missing files: ${r.files.missing.length}.`,
  ].map((l) => `  ${l}`));
  if (s) {
    part('PLACE BY PLACE (cpu and gpu are the processor\'s and graphics chip\'s time per frame in ms, estimated; under 16.7 holds 60 fps)', table([
      ['', 'fps', 'slowest 1%', 'lowest', 'cpu', 'gpu', 'sharpness', 'draws', 'triangles'], ...s.places.map((p) => row(p.name, p)), row('All of it', s.all)]));
    part('SECOND BY SECOND (frames in each second)', [`  ${s.perSecond.join(' ')}`, `  Fastest the screen seems to go: about ${n0(s.screen)} fps`]);
    part('STUTTERS', s.stutters.length ? s.stutters.map((x) => `  ${n1(x.t)} s, ${x.place}: ${n0(x.ms)} ms, ${x.why}${x.cut ? ' (hidden behind the black between places)' : ''}`) : ['  None']);
  }
  part('COMPUTER', Object.entries(r.computer).map(([k, v]) => `  ${k}: ${v === null ? 'the browser would not say' : v === true ? 'yes' : v === false ? 'no' : v}`));
  const p = r.graphics.pick;
  part('GRAPHICS QUALITY', [`  Running on ${r.graphics.quality}, ${r.graphics.chosen}`,
    ...(p ? [`  Automatic pick: ${p.tier}. Why: ${p.why}`, `  Quick test: ${p.score ? `pixels ${p.score.pixels.toFixed(2)}, shapes ${p.score.shapes.toFixed(2)} (1 is the laptop the game is made on)` : 'did not run'}`, ...(p.tooHeavy ? [`  Too heavy for this computer: ${p.tooHeavy}`] : [])] : [])]);
  part('LOADING', [...r.loading.map((l) => `  ${n1(l.seconds)} s  ${l.what}`), `  Land: ${r.landRemembered === null ? 'never finished loading' : r.landRemembered ? 'remembered from an earlier visit' : 'made fresh this time'}`,
    `  Files: ${r.files.files}, ${r.files.megabytes} MB downloaded this time`, ...r.files.missing.map((f) => `  Missing: ${f}`), ...r.files.slowest.map((f) => `  Slow: ${f}`)]);
  part('ERRORS AND WARNINGS (seconds since the page opened)', r.errors.length ? notes(r.errors) : ['  None']);
  part('WHAT HAPPENED (seconds since the page opened)', notes(r.events));
  part('FARM', [`  ${r.farm.note}`]);
  const film = r.film && { ...r.film, frames: { what: ['t', 'place', 'ms', 'cpu', 'gpu', 'scale', 'draws', 'triangles', 'shaders', 'pictures'],
    rows: r.film.frames.map((f) => [f.t, f.place, f.ms, f.cpu, f.gpu, f.scale, f.draws, f.triangles, f.shaders, f.pictures].map((v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null))) } };
  return [...out, FULL, JSON.stringify({ ...r, film })].join('\n');
}
export const fileName = (made: string) => `open-most-days-report-${made.slice(0, 16).replace('T', '-').replace(':', '')}.txt`;
