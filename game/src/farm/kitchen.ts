/**
 * The kitchen beside the stand, with nothing about how it looks: the grill, the cutting board, the fish you carry, and the part of
 * the counter that sells fish and meals. A meal earns about twice what goes into it. Nothing ever burns.
 */
import type { CropId, Garden, Goods } from './garden';
import { BETWEEN, STORE, type Stand } from './stand';

export type FishId = 'bluegill' | 'pike';
export type FoodId = FishId | 'meat' | 'roastcorn' | 'roastpotato' | 'salad' | 'grilledbluegill' | 'grilledpike' | 'steak';
export const FISH: FishId[] = ['bluegill', 'pike'];
export const MEALS: FoodId[] = ['roastcorn', 'roastpotato', 'salad', 'grilledbluegill', 'grilledpike', 'steak'];
export const FOOD_IDS: FoodId[] = [...FISH, 'meat', ...MEALS];
/** What to call one of them, and several; and dollars each. */
export const FOOD: Record<FoodId, { name: [string, string]; price: number }> = {
  bluegill: { name: ['bluegill', 'bluegill'], price: 4 }, pike: { name: ['pike', 'pike'], price: 12 },
  roastcorn: { name: ['roast corn', 'roast corn'], price: 4 }, roastpotato: { name: ['roast potato', 'roast potatoes'], price: 2 }, salad: { name: ['salad', 'salads'], price: 12 },
  grilledbluegill: { name: ['grilled bluegill', 'grilled bluegill'], price: 8 }, grilledpike: { name: ['grilled pike', 'grilled pike'], price: 24 },
  meat: { name: ['meat', 'meat'], price: 5 }, steak: { name: ['steak', 'steaks'], price: 10 },
};
export type Foods = Record<FoodId, number>;
export const noFood = (): Foods => ({ meat: 0, steak: 0, bluegill: 0, pike: 0, roastcorn: 0, roastpotato: 0, salad: 0, grilledbluegill: 0, grilledpike: 0 });

/** The grill has three places for each: corn on the left, potatoes in the middle, fish and meat on the right. */
export const COLUMNS = ['corn', 'potato', 'fish'] as const, DEEP = 3;
export type Column = (typeof COLUMNS)[number];
/** Game hours on the grill (half a real minute), how many fish you can carry, and how many cuts a salad takes. */
export const COOK = 0.5, STRINGER = 20, CUTS = 4;
/** What goes into one salad. */
export const SALAD: Partial<Goods> = { lettuce: 1, tomato: 2, carrot: 1, onion: 1 };

export type Grilling = { what: FoodId; /** Hours it has been on. */ done: number } | null;
export type Kitchen = { /** Fish on your stringer. */ fish: Record<FishId, number>; grill: Grilling[]; /** Fish and meals at the stand, and hours since the last sale of each. */ out: Foods; since: Foods };
export const newKitchen = (): Kitchen => ({ fish: { bluegill: 0, pike: 0 }, grill: Array.from({ length: COLUMNS.length * DEEP }, () => null), out: noFood(), since: noFood() });

export const carriedFish = (k: Kitchen) => k.fish.bluegill + k.fish.pike;
export const ready = (s: Grilling) => !!s && s.done >= COOK;
const places = (c: Column) => Array.from({ length: DEEP }, (_, i) => COLUMNS.indexOf(c) * DEEP + i);
/** Put `n` of something out to sell. Returns how many it took. */
export function serve(k: Kitchen, f: FoodId, n: number): number { const put = Math.max(0, Math.min(n, STORE - k.out[f])); k.out[f] += put; return put; }
/** Your own basket first, then what the stand holds down to `keep`. */
const from = (g: Garden, c: CropId, keep: number) => (g.basket[c] > 0 && !keep ? g.basket : g.stand.shelf[c] > keep ? g.stand.shelf : null);
export const have = (g: Garden, c: CropId, keep = 0) => (keep ? 0 : g.basket[c]) + Math.max(0, g.stand.shelf[c] - keep);
/** What goes on the right of the grill next: fish before meat, and what you carry before what is on ice. */
const fishToCook = (g: Garden, keep: number): { take(): void; id: FishId | 'meat' } | null => {
  for (const at of keep ? [g.kitchen.out] : [g.kitchen.fish, g.kitchen.out]) for (const id of FISH) if (at[id] > 0) return { id, take: () => { at[id]--; } };
  if (!keep && g.hunt.meat) return { id: 'meat', take: () => { g.hunt.meat--; } };
  if (g.kitchen.out.meat > keep) return { id: 'meat', take: () => { g.kitchen.out.meat--; } };
  return null;
};
/** How many more could go on this part of the grill right now. */
export function canLay(g: Garden, c: Column, keep = 0): number {
  const open = places(c).filter((i) => !g.kitchen.grill[i]).length, some = c === 'fish' ? (keep ? 0 : carriedFish(g.kitchen)) + g.kitchen.out.bluegill + g.kitchen.out.pike + (keep ? 0 : g.hunt.meat) + Math.max(0, g.kitchen.out.meat - keep) : have(g, c, keep);
  return Math.min(open, some);
}
/** Lay one on. A crop leaves `keep` of itself at the stand to be sold raw; the farmhand uses that, and never takes from your hands. */
export function lay(g: Garden, c: Column, keep = 0): boolean {
  const i = places(c).find((p) => !g.kitchen.grill[p]);
  if (i === undefined) return false;
  if (c === 'fish') {
    const f = fishToCook(g, keep);
    if (!f) return false;
    f.take(); g.kitchen.grill[i] = { what: f.id === 'meat' ? 'steak' : f.id === 'pike' ? 'grilledpike' : 'grilledbluegill', done: 0 };
    return true;
  }
  const s = from(g, c, keep);
  if (!s) return false;
  s[c]--; g.kitchen.grill[i] = { what: c === 'corn' ? 'roastcorn' : 'roastpotato', done: 0 };
  return true;
}
/** Take everything that is done off this part of the grill, or the whole of it, and put it out to sell. */
export function takeOff(g: Garden, c?: Column): number {
  let n = 0;
  for (const i of c ? places(c) : g.kitchen.grill.keys()) { const s = g.kitchen.grill[i]; if (ready(s) && serve(g.kitchen, s!.what, 1)) { g.kitchen.grill[i] = null; n++; } }
  return n;
}
/** What is still missing for a salad. */
export const missing = (g: Garden, keep = 0): CropId[] => (Object.keys(SALAD) as CropId[]).filter((c) => have(g, c, keep) < SALAD[c]!);
export function makeSalad(g: Garden, keep = 0): boolean {
  if (missing(g, keep).length) return false;
  for (const c of Object.keys(SALAD) as CropId[]) for (let i = 0; i < SALAD[c]!; i++) from(g, c, keep)![c]--;
  return serve(g.kitchen, 'salad', 1) > 0;
}
/** Sell fish and meals for `hours`, by the stand's own rule, into the stand's box. */
export function sellFood(k: Kitchen, s: Stand, hours: number): number {
  let all = 0;
  if (hours > 0) for (const f of FOOD_IDS) {
    if (!k.out[f] || s.held.includes(f)) continue;
    k.since[f] += hours;
    const sold = Math.min(k.out[f], Math.floor(k.since[f] / BETWEEN + 1e-9));
    k.out[f] -= sold; s.box += sold * FOOD[f].price; all += sold;
    k.since[f] = k.out[f] ? Math.max(0, k.since[f] - sold * BETWEEN) : 0;
  }
  return all;
}
/** Let `hours` pass in the kitchen. */
export function cook(g: Garden, hours: number): void {
  for (const s of g.kitchen.grill) if (s) s.done = Math.min(COOK, s.done + hours);
  sellFood(g.kitchen, g.stand, hours);
}

/** The farmhand leaves this many of each crop at the stand to sell raw, and stops cooking a meal once this many are out. */
export const KEEP = 10, PLENTY = 10;
const wanted = (g: Garden, c: Column) => (c === 'corn' ? g.kitchen.out.roastcorn : c === 'potato' ? g.kitchen.out.roastpotato : g.kitchen.out.grilledbluegill + g.kitchen.out.grilledpike + g.kitchen.out.steak) < PLENTY;
/** What he could do in the kitchen this minute: take off, lay on, and salads to make. */
export function kitchenWork(g: Garden): { off: number; on: number; salads: number } {
  return { off: g.kitchen.grill.filter(ready).length, on: COLUMNS.reduce((n, c) => n + (wanted(g, c) ? canLay(g, c, KEEP) : 0), 0), salads: g.kitchen.out.salad < PLENTY && !missing(g, KEEP).length ? 1 : 0 };
}
/** One turn of his at the kitchen. True if he did anything. */
export function workKitchen(g: Garden): boolean {
  let n = takeOff(g);
  for (const c of COLUMNS) while (wanted(g, c) && lay(g, c, KEEP)) n++;
  for (let i = 0; i < 2 && g.kitchen.out.salad < PLENTY && makeSalad(g, KEEP); i++) n++;
  return n > 0;
}
