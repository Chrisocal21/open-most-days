/**
 * What stands in the bed of a truck, with nothing about how it looks: baskets of what you grew, and animals from the hunt. Every one has a place of its own,
 * so what you see in the bed is what is there. Things go across whole or not at all: nothing is lost or doubled on the way.
 */
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { BASKET, CROP_IDS, carried, none, total, type Garden, type Goods } from './garden';
import { GAME_BAG, heft, noFurs, type Furs } from './hunt';
import { stock } from './stand';

export type Load = { basket: Goods; animal?: undefined } | { animal: Kind; basket?: undefined };
/** Something in a bed, and the first place it takes up: counted from the cab back, and then on across. */
export type Stowed = Load & { at: number };
/** How many places a bed has across and along, and whether there is a rack on the front for one more. */
export type Bed = { cols: number; rows: number; rack: boolean };
export const CAR_BED: Bed = { cols: 3, rows: 3, rack: false }, FARM_BED: Bed = { cols: 3, rows: 2, rack: false }, HUNT_BED: Bed = { cols: 3, rows: 3, rack: true };
/** What is in your El Cajon, the farm pickup and the hunters' pickup. */
export type Cargo = { car: Stowed[]; pickup: Stowed[]; hunters: Stowed[] };
export const newCargo = (): Cargo => ({ car: [], pickup: [], hunters: [] });
export const BEDS: Record<keyof Cargo, Bed> = { car: CAR_BED, pickup: FARM_BED, hunters: HUNT_BED };

const places = (b: Bed) => b.cols * b.rows;
/** The places something takes up if it starts at `at`. A basket or a rabbit takes one, a deer or a boar lies all the way along, and a bear fills the bed. Null if it cannot go there. */
export function takes(b: Bed, what: Load, at: number): number[] | null {
  const n = places(b), { animal } = what;
  if (at === n) return b.rack && animal && animal !== 'bear' ? [n] : null;
  if (!Number.isInteger(at) || at < 0 || at > n) return null;
  if (!animal || animal === 'rabbit') return [at];
  if (animal === 'bear') return at ? null : Array.from({ length: n }, (_, i) => i);
  return at % b.rows ? null : Array.from({ length: b.rows }, (_, i) => at + i);
}
/** The first place it fits, or -1. Baskets go in rows from the cab back; animals fill one side before the next, and then the rack. */
export function spotFor(b: Bed, all: Stowed[], what: Load): number {
  const used = new Set(all.flatMap((s) => takes(b, s, s.at) ?? [])), order = what.basket ? Array.from({ length: places(b) }, (_, i) => (i % b.cols) * b.rows + Math.floor(i / b.cols)) : Array.from({ length: places(b) + 1 }, (_, i) => i);
  return order.find((at) => takes(b, what, at)?.every((c) => !used.has(c))) ?? -1;
}
export function stow(b: Bed, all: Stowed[], what: Load): boolean {
  const at = spotFor(b, all, what);
  if (at < 0) return false;
  all.push({ ...what, at }); all.sort((p, q) => p.at - q.at);
  return true;
}
/** From a save: whatever makes sense goes back where it was, or to the first free place. */
export function restow(b: Bed, saved: unknown): Stowed[] {
  const out: Stowed[] = [];
  for (const s of Array.isArray(saved) ? saved : []) {
    const animal = KINDS.find((k) => k === s?.animal), basket = none();
    if (!animal) for (const c of CROP_IDS) basket[c] = Math.max(0, Math.min(BASKET - total(basket), Math.round(Number(s?.basket?.[c]) || 0)));
    const what: Load = animal ? { animal } : { basket }, used = new Set(out.flatMap((o) => takes(b, o, o.at)!));
    if (!animal && !total(basket)) continue;
    if (takes(b, what, s.at)?.every((c) => !used.has(c))) out.push({ ...what, at: s.at }); else stow(b, out, what);
  }
  return out.sort((p, q) => p.at - q.at);
}
export const crops = (all: Stowed[]) => all.reduce((n, s) => n + (s.basket ? total(s.basket) : 0), 0);
export const animals = (all: Stowed[]): Furs => { const f = noFurs(); for (const s of all) if (s.animal) f[s.animal]++; return f; };

// ---------- the farm pickup ----------
/** A full load for the market: every basket in the bed, full to the top. */
export const FULL_LOAD = places(FARM_BED) * BASKET;
/** Pour what somebody carries into the baskets in the bed, each one full before the next is started. Returns how many went. */
export function fillBaskets(g: Garden, from: Goods): number {
  const all = g.cargo.pickup; let put = 0;
  while (total(from)) {
    let into = all.find((s) => s.basket && total(s.basket) < BASKET)?.basket;
    if (!into) { into = none(); if (!stow(FARM_BED, all, { basket: into })) break; }
    put += tip(from, into, BASKET - total(into));
  }
  return put;
}
/** Move up to `n` from one basket to another. */
function tip(from: Goods, into: Goods, n: number): number {
  let left = n;
  for (const c of CROP_IDS) { const k = Math.max(0, Math.min(from[c], left)); from[c] -= k; into[c] += k; left -= k; }
  return n - left;
}
/** Carry one basket from a bed to the market. Returns how many went. What the market has no room for stays in the basket. */
export function sellBasket(g: Garden, all: Stowed[]): number {
  for (let i = all.length - 1; i >= 0; i--) {
    const { basket } = all[i]; let put = 0;
    if (!basket) continue;
    for (const c of CROP_IDS) { const k = stock(g.stand, c, basket[c]); basket[c] -= k; put += k; }
    if (!total(basket)) all.splice(i, 1);
    if (put) return put;
  }
  return 0;
}

// ---------- the hunters' pickup ----------
/** No room for another deer. */
export const packed = (g: Garden) => spotFor(HUNT_BED, g.cargo.hunters, { animal: 'deer' }) < 0;
/** Lay what a hunter carries in the bed, the big ones first. Returns how many went. */
export function layIn(g: Garden, game: Furs): number {
  let n = 0;
  for (const animal of [...KINDS].sort((a, b) => NATURE[b].meat - NATURE[a].meat)) while (game[animal] && stow(HUNT_BED, g.cargo.hunters, { animal })) { game[animal]--; n++; }
  return n;
}
/** Everything in the bed is hung up. Returns how many. */
export function hangUp(g: Garden, to: { in: Furs }): number {
  const all = g.cargo.hunters.splice(0), f = animals(all);
  for (const k of KINDS) to.in[k] += f[k];
  return all.length;
}

// ---------- your El Cajon, by hand ----------
/** What a click at the open tailgate does: set down your basket or an animal, or take one of them back out. */
export type Hold = { put: 'basket' | Kind } | { take: 'basket' | Kind };
export const sameHold = (a: Hold | undefined, b: Hold) => !!a && ('put' in a && 'put' in b ? a.put === b.put : 'take' in a && 'take' in b && a.take === b.take);
/** All you could do there now, in the order they are offered. */
export function choices(g: Garden): Hold[] {
  const all = g.cargo.car, f = animals(all);
  return [
    ...(total(g.basket) ? [{ put: 'basket' as const }] : []), ...KINDS.filter((k) => g.hunt.game[k]).map((put) => ({ put })),
    ...(all.some((s) => s.basket) ? [{ take: 'basket' as const }] : []), ...KINDS.filter((k) => f[k]).map((take) => ({ take })),
  ];
}
/** Why it cannot be done, or null if it can. */
export function cannot(g: Garden, h: Hold): string | null {
  if ('put' in h) return spotFor(CAR_BED, g.cargo.car, h.put === 'basket' ? { basket: g.basket } : { animal: h.put }) < 0 ? `There is no room for ${h.put === 'basket' ? 'another basket' : `the ${NATURE[h.put].name}`} in the bed` : null;
  if (h.take === 'basket') return carried(g) >= BASKET ? 'Your basket is full' : null;
  return heft(g.hunt.game) + NATURE[h.take].meat > GAME_BAG ? 'You cannot carry any more' : null;
}
export function handle(g: Garden, h: Hold): boolean {
  if (cannot(g, h)) return false;
  const all = g.cargo.car, last = (ok: (s: Stowed) => boolean) => all.reduce((m, s, i) => (ok(s) ? i : m), -1);
  if ('put' in h) {
    if (h.put !== 'basket') return g.hunt.game[h.put] > 0 && stow(CAR_BED, all, { animal: h.put }) && (g.hunt.game[h.put]--, true);
    if (!total(g.basket)) return false;
    const basket = none(); tip(g.basket, basket, BASKET); return stow(CAR_BED, all, { basket });
  }
  const i = last((s) => (h.take === 'basket' ? !!s.basket : s.animal === h.take));
  if (i < 0) return false;
  const s = all[i];
  if (s.basket) { tip(s.basket, g.basket, BASKET - carried(g)); if (!total(s.basket)) all.splice(i, 1); } else { all.splice(i, 1); g.hunt.game[s.animal!]++; }
  return true;
}
