/** The butcher shop's rules, with nothing about how it looks (the hunting shed works by them too, in huntShed.ts): whole animals in, cuts, hides, bones and fat out, and hides hung up to dry. */
import { KINDS, type Kind } from '../animals/kinds';
import type { Garden } from './garden';
import { SPARE, type Furs } from './hunt';
import { CUT_IDS, DRIED, serve, type CutId } from './kitchen';
import { newShop, sum, work, type Shop, type Trade } from './supply';

export const BUTCHER_NAME = 'Walt';
/** Everything that comes off an animal. The hide goes straight to your furs. */
export type Part = CutId | 'hide' | 'fat' | 'bones';
export const PARTS: Part[] = [...CUT_IDS, 'hide', 'fat', 'bones'];
export const BUTCHERY: Trade<Kind, Part> = {
  name: 'Butcher shop', worker: BUTCHER_NAME, fee: 300, pace: 0.05,
  steps: {
    deer: ['hide', 'backstrap', 'backstrap', 'roast', 'roast', 'meat', 'meat', 'ground', 'ground', 'fat', 'bones'],
    boar: ['hide', 'chop', 'chop', 'ribs', 'ribs', 'belly', 'ground', 'ground', 'ground', 'fat', 'bones'],
    rabbit: ['hide', 'rabbit', 'bones'],
    bear: ['hide', ...Array<Part>(6).fill('roast'), ...Array<Part>(4).fill('ribs'), ...Array<Part>(6).fill('ground'), ...Array<Part>(5).fill('fat'), 'bones', 'bones'],
  },
};
/** Seconds for each step by hand. */
export const BY_HAND = 0.65;
/** Hooks on the hide racks, and game hours for a hide to dry. */
export const HOOKS = 6, DRYING = 2;

export type Hung = { kind: Kind; /** Hours it has hung. */ done: number } | null;
export type ButcherShop = Shop<Kind, Part> & { rack: Hung[]; /** Hides dried in all. */ cured: number };
export const newButcher = (): ButcherShop => ({ ...newShop(KINDS, PARTS), rack: Array.from({ length: HOOKS }, () => null), cured: 0 });

export const isDry = (h: Hung) => !!h && h.done >= DRYING - 1e-9;
/** Hang the animals you carried in. Returns how many. */
export function drop(g: Garden, from: Furs, s: ButcherShop = g.butcher): number { let n = 0; for (const k of KINDS) { n += from[k]; s.in[k] += from[k]; from[k] = 0; } return n; }
/** Cut for a while. Returns what came away. */
export function cutUp(g: Garden, steps: number, s: ButcherShop = g.butcher): { came: { part: Part; kind: Kind }[]; left: number } {
  const came: { part: Part; kind: Kind }[] = [];
  const left = work(BUTCHERY, s, steps, (part, kind) => { came.push({ part, kind }); if (part === 'hide') { s.out.hide--; g.hunt.furs[kind]++; } });
  return { came, left };
}
/** What comes off next, and how many steps there are in all. */
export const nextPart = (s: ButcherShop): { part: Part; step: number; of: number } | null => { const on = s.on; return on && { part: BUTCHERY.steps[on][s.step], step: s.step, of: BUTCHERY.steps[on].length }; };
export const cutsReady = (s: ButcherShop) => CUT_IDS.reduce((n, c) => n + s.out[c], 0);

/** Hang one hide up to dry, whichever you have most of, leaving `keep` of each. */
export function hang(g: Garden, keep = 0, s: ButcherShop = g.butcher): Kind | null {
  const { rack } = s, { furs } = g.hunt, i = rack.indexOf(null), k = [...KINDS].sort((a, b) => furs[b] - furs[a])[0];
  if (i < 0 || furs[k] <= keep) return null;
  furs[k]--; rack[i] = { kind: k, done: 0 };
  return k;
}
/** Take down every hide that is dry. */
export function takeDown(g: Garden, into: (k: Kind) => void, s: ButcherShop = g.butcher): number {
  const { rack } = s;
  let n = 0;
  rack.forEach((h, i) => { if (h && isDry(h)) { rack[i] = null; into(h.kind); n++; } });
  s.cured += n;
  return n;
}

/** Let `hours` pass at the shop. The hired butcher cuts, carries the cuts to the market, and keeps the racks full of the hides you do not need for clothes. */
export function passButcher(g: Garden, hours: number): void {
  const s = g.butcher;
  for (const h of s.rack) if (h) h.done = Math.min(DRYING, h.done + hours);
  if (!s.hired || !s.works) return;
  cutUp(g, hours / BUTCHERY.pace);
  for (const c of CUT_IDS) s.out[c] -= serve(g.kitchen, c, s.out[c]);
  takeDown(g, (k) => serve(g.kitchen, DRIED[k], 1));
  while (hang(g, SPARE));
}
/** Is anything at the shop going to change by itself? */
export const busy = ({ butcher: s, hunt }: Garden) => s.rack.some((h) => h && !isDry(h)) || (s.hired && s.works && (!!s.on || sum(s.in) > 0 || cutsReady(s) > 0 || s.rack.some(isDry) || (s.rack.includes(null) && KINDS.some((k) => hunt.furs[k] > SPARE))));
