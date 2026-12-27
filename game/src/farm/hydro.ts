/** The hydroponic house's rules, with nothing about how it looks: three channels of plants that stand in water, pick themselves into a crate and grow again, and the store in town that comes for the crate. You can pick them yourself too. */
import { has } from './base';
import { BASKET, CROPS, carried, freshSet, none, ripeness, total, type CropId, type Garden, type Goods, type Plant } from './garden';
import { selfPick, unload } from './planters';
import { PRICE } from './stand';

/** What grows in each channel, from the left as you come in. */
export const ROWS = ['lettuce', 'strawberry', 'tomato'] as const satisfies readonly CropId[];
/** Metres of plants in a channel, each as much as a garden bed; how many the crate holds; how much faster they grow than in soil; and game hours between the store's visits. */
export const LONG = 8, CRATE_HOLDS = 240, QUICK = 1.25, COLLECTS = 6;
export type Hydro = { /** One list for each channel. Empty until it is built. */ rows: Plant[][]; crate: Goods; /** Does the store come for the crate? */ send: boolean; /** Hours until it does. */ next: number; /** What it took, and paid in all ($). */ sold: number; earned: number };
export const newHydro = (): Hydro => ({ rows: [], crate: none(), send: true, next: COLLECTS, sold: 0, earned: 0 });

export const crated = (g: Garden) => total(g.hydro.crate);
export const crateValue = (g: Garden) => ROWS.reduce((n, c) => n + g.hydro.crate[c] * PRICE[c], 0);
/** The damp hours from a pick to the next one setting. A cut lettuce is a new seedling in the same hole. */
export const again = (c: CropId) => CROPS[c].rest ?? CROPS[c].first;

/** Let `hours` of the clock pass, and `growing` of them in soil. It is never dry in here. */
export function passHydro(g: Garden, hours: number, growing: number): void {
  const h = g.hydro;
  if (!has(g, 'hydro')) return;
  if (!h.rows.length) h.rows = ROWS.map((crop, r) => Array.from({ length: LONG }, (_, i) => ({ crop, planted: g.hours, grown: 0, set: freshSet(crop, r * 31 + 7, i * 5 + 3) })));
  const fed = growing * QUICK;
  for (const p of h.rows.flat()) { p.grown += fed; selfPick(p, h.crate, fed, CRATE_HOLDS, again(p.crop)); }
  collectCrate(g, hours);
}
/** The store in town comes round, takes what is in the crate and pays for it. It does while the game is closed too, but nothing grows then. */
export function collectCrate(g: Garden, hours: number): void {
  const h = g.hydro;
  if (!has(g, 'hydro') || (h.next -= hours) > 0) return;
  h.next = COLLECTS - (-h.next % COLLECTS);
  if (!h.send) return;
  const pay = crateValue(g);
  h.sold += crated(g); h.earned += pay; g.stand.cash += pay; h.crate = none();
}
/** Fill your basket from the crate. Returns how many. */
export const takeCrate = (g: Garden) => (has(g, 'hydro') ? unload(g.hydro, g.basket) : 0);
/** Pick one ripe thing by hand. */
export function pickHydro(g: Garden, p: Plant, spot: number): boolean {
  if (!(spot >= 0 && spot < p.set.length) || ripeness(p, spot) < 1 || carried(g) >= BASKET) return false;
  p.set[spot] = p.grown + again(p.crop);
  g.basket[p.crop]++;
  return true;
}
