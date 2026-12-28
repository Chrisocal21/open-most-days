/** The chicken coop's rules, with nothing about how it looks: five hens that eat corn from the feeder and lay in the nest boxes. You feed them and gather the eggs, or the farmhand does. A hen with no corn stops laying and nothing worse. */
import { has } from './base';
import type { Garden } from './garden';
import { serve } from './kitchen';

export const HENS = ['Nugget', 'Buttercup', 'Henrietta', 'Biscuit', 'Cluck Norris'];
/** Eggs from one ear of corn; ears the feeder holds, and what is in it when it is built; eggs the nests hold, and how many you can carry; game hours between eggs, from all the hens together. */
export const PER_CORN = 4, FEEDER_HOLDS = 40, STARTER = 10, NESTS_HOLD = 36, EGG_BASKET = 60, EVERY = 0.3;
/** The farmhand comes when there are this many eggs, or this few ears left. He brings this many ears, and leaves this many at the market. */
export const GATHER = 12, LOW = 8, SACK = 30, LEAVE = 10;
export type Coop = { /** What is in the feeder, in eggs' worth: `PER_CORN` to an ear. */ meals: number; /** Hours toward the next egg. */ part: number; /** Eggs in the nests, on you, and in the farmhand's basket; and the corn he is bringing. */ nests: number; bag: number; load: number; sack: number; /** Eggs ever laid. */ laid: number };
export const newCoop = (): Coop => ({ meals: STARTER * PER_CORN, part: 0, nests: 0, bag: 0, load: 0, sack: 0, laid: 0 });

/** Ears left in the feeder, and how many more fit. */
export const feedLeft = (c: Coop) => Math.ceil(c.meals / PER_CORN), feederRoom = (c: Coop) => FEEDER_HOLDS - feedLeft(c);

/** Let `hours` pass at the coop. One long step and many short ones come to the same thing. */
export function passCoop(g: Garden, hours: number): void {
  const c = g.coop;
  if (!has(g, 'coop') || !(hours > 0)) return;
  c.part += hours;
  const most = Math.min(c.meals, NESTS_HOLD - c.nests), n = Math.min(most, Math.floor(c.part / EVERY + 1e-9));
  c.meals -= n; c.nests += n; c.laid += n;
  c.part = n === most ? 0 : Math.max(0, c.part - n * EVERY); // with no corn or no room they wait, and do not save them up
}
/** Pour corn in the feeder out of your basket. Returns how many ears. */
export function feed(g: Garden, n = Infinity): number {
  const k = has(g, 'coop') ? Math.max(0, Math.min(n, g.basket.corn, feederRoom(g.coop))) : 0;
  g.basket.corn -= k; g.coop.meals += k * PER_CORN;
  return k;
}
/** Take the eggs out of the nests, as many as you can carry. Returns how many. */
export function gather(g: Garden): number {
  const c = g.coop, k = has(g, 'coop') ? Math.max(0, Math.min(c.nests, EGG_BASKET - c.bag)) : 0;
  c.nests -= k; c.bag += k;
  return k;
}

// ---------- the farmhand ----------
const spare = (g: Garden) => Math.max(0, g.stand.shelf.corn - LEAVE) + g.silos.corn;
/** Where he should go next for the hens: the market, for corn or with eggs, or the coop. Null if they are fine. */
export function henWork(g: Garden): 'market' | 'coop' | null {
  const c = g.coop, low = feedLeft(c) <= LOW;
  if (!has(g, 'coop')) return null;
  if (c.nests >= GATHER || (low && c.sack)) return 'coop';
  return c.load || (low && spare(g)) ? 'market' : null;
}
/** One visit of his to the coop: corn in, eggs out. */
export function tend(g: Garden): number {
  const c = g.coop, corn = Math.min(c.sack, feederRoom(c)), eggs = c.nests;
  c.sack -= corn; c.meals += corn * PER_CORN; c.load += eggs; c.nests = 0;
  return corn + eggs;
}
/** And to the market: eggs out to sell, and corn for next time, from the counter or the silos. */
export function trade(g: Garden): number {
  const c = g.coop, put = serve(g.kitchen, 'egg', c.load), want = feedLeft(c) <= FEEDER_HOLDS - SACK ? Math.min(SACK - c.sack, spare(g)) : 0, shelf = Math.min(want, Math.max(0, g.stand.shelf.corn - LEAVE));
  c.load -= put; g.stand.shelf.corn -= shelf; g.silos.corn -= want - shelf; c.sack += want;
  return put + want;
}
