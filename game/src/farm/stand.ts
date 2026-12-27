/** The roadside market's selling rules: goods sell one at a time by themselves, with the cash in the box until somebody takes it. What it sells and where each thing goes is in market.ts. */
import { CROP_IDS, none, type CropId, type Goods } from './garden';
import type { ProductId } from './market';

/** Dollars each. */
export const PRICE: Goods = { tomato: 1, corn: 2, carrot: 1, potato: 1, onion: 1, lettuce: 2, strawberry: 1 };
/** Places on the counter for each crop, how many of each the stand holds in all, and game hours between sales of each (a game hour is a real minute). */
export const OUT = 40, STORE = 1_000_000, BETWEEN = 0.1;
/** Where it stands, by Home's drive, facing the highway. Metres in the world. */
export const STAND = { x: -169.4, z: -2.6, yaw: 0 };
/** The market, from the middle of its front: half its width, how far back its wall is, how high its floor is, the way in between the bins, and the cash box. */
export const HALF = 5.05, BACK = -3.72, FLOOR = 0.15, AISLE = -0.44, CASH = 4.7;
/** The kitchen, just past the end of the stand: its middle, and how far along from it the grill and the board are (m). */
export const KITCHEN = { x: STAND.x + HALF + 2.1, z: STAND.z }, GRILL = -0.75, BOARD = 0.8;

/** Trodden ground round the market and the kitchen, with no grass on it. */
export const MARKET_YARD = { x0: STAND.x - HALF - 1, z0: STAND.z + BACK - 1, x1: KITCHEN.x + 2.4, z1: STAND.z + 3 };

export type Stand = { /** Everything the stand holds of each crop, on the counter and in storage. */ shelf: Goods; box: number; /** Cash in your pocket. */ cash: number; /** Hours since the last sale of each. */ since: Goods; /** What you are not selling just now. */ held: ProductId[] };
export const newStand = (): Stand => ({ shelf: none(), box: 0, cash: 0, since: none(), held: [] });

/** How many are on the counter, and how many wait in storage. The counter is always filled up first. */
export const onCounter = (s: Stand, crop: CropId) => Math.min(OUT, s.shelf[crop]);
export const stored = (s: Stand, crop: CropId) => s.shelf[crop] - onCounter(s, crop);

/** Bring up to `n`. Returns how many it took. */
export function stock(s: Stand, crop: CropId, n: number): number {
  const put = Math.max(0, Math.min(Math.floor(n), STORE - s.shelf[crop]));
  s.shelf[crop] += put;
  return put;
}
/** Let `hours` pass at the stand. One long step and many short ones come to the same thing. Returns how many sold. */
export function sell(s: Stand, hours: number): number {
  let all = 0;
  if (hours > 0) for (const c of CROP_IDS) {
    if (!s.shelf[c] || s.held.includes(c)) continue;
    s.since[c] += hours;
    const sold = Math.min(s.shelf[c], Math.floor(s.since[c] / BETWEEN + 1e-9));
    s.shelf[c] -= sold;
    s.box += sold * PRICE[c];
    s.since[c] = s.shelf[c] ? Math.max(0, s.since[c] - sold * BETWEEN) : 0;
    all += sold;
  }
  return all;
}
/** Sales while the game was closed, by the real clock. A clock that went backwards counts as no time at all. */
export const sellWhileAway = (s: Stand, ms: number) => sell(s, ms / 60_000);
/** Empty the box into your pocket. */
export function collect(s: Stand): number {
  const got = s.box;
  s.cash += got;
  s.box = 0;
  return got;
}
