/** The grain silos' rules, with nothing about how they look: how much corn they hold, whether the field's corn goes in, and what the grain buyer pays for it. */
import { has } from './base';
import { BASKET, carried, type Garden } from './garden';

export type Silos = { corn: number; /** The field's corn goes in here instead of to the market. */ keep: boolean; /** Ears sold to the grain buyer, and what they brought in all ($). */ sold: number; earned: number };
export const newSilos = (): Silos => ({ corn: 0, keep: true, sold: 0, earned: 0 });
/** Ears both hold between them: three or four whole fields. */
export const SILO_HOLDS = 20_000;
/** Game hours the grain buyer's price stands for. */
export const PRICE_LASTS = 24;

/** Cents an ear in the `day`th day of the farm: 60 to 140, up and down again over about a week. The market pays more, but only one ear at a time. */
export const centsOn = (day: number) => Math.round(100 + 28 * Math.sin(day * 0.95 + 0.4) + 12 * Math.sin(day * 2.3));
const dayOf = (g: Garden) => Math.floor(g.hours / PRICE_LASTS);
export const market = (g: Garden) => { const day = dayOf(g); return { now: centsOn(day), next: centsOn(day + 1), /** Hours until then. */ left: (day + 1) * PRICE_LASTS - g.hours }; };

export const roomInSilos = (g: Garden) => (has(g, 'silos') ? SILO_HOLDS - g.silos.corn : 0);
/** Does corn from the field go in now? */
export const keeping = (g: Garden) => g.silos.keep && roomInSilos(g) > 0;
/** Put up to `n` in. Returns how many went. */
export function store(g: Garden, n: number): number { const put = Math.max(0, Math.min(Math.floor(n), roomInSilos(g))); g.silos.corn += put; return put; }
/** What the grain buyer would pay for `n` now, in whole dollars. */
export const offer = (g: Garden, n: number) => Math.floor((Math.min(n, g.silos.corn) * market(g).now) / 100);
/** Sell up to `n` to the grain buyer, for cash. Returns what it brought. */
export function sellCorn(g: Garden, n: number): number {
  const got = offer(g, n), gone = Math.min(n, g.silos.corn);
  if (!got) return 0;
  g.silos.corn -= gone; g.silos.sold += gone; g.silos.earned += got; g.stand.cash += got;
  return got;
}
/** By hand, at the hatch: put in the corn you carry, or with none, fill your basket. Returns how many went in, or came out as less than none. */
export function hatch(g: Garden): number {
  if (g.basket.corn) { const put = store(g, g.basket.corn); g.basket.corn -= put; return put; }
  const out = Math.min(g.silos.corn, Math.max(0, BASKET - carried(g)));
  g.silos.corn -= out; g.basket.corn += out;
  return -out;
}
