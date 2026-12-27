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

/** The stew pot over its fire, past the end of the kitchen table (m along). */
export const POT = 2.35;
/** The butcher shop, past the kitchen: the middle of its front, half its width, and how far back its wall is (m). */
export const SHOP = { x: -152.4, z: STAND.z }, SHOP_HALF = 3, SHOP_BACK = -3.6;
/** In the shop, from the middle of its front: the cutting table, the rail animals hang from, the cooler of finished cuts, and the two hide racks outside. */
export const TABLE = { x: 0.35, z: -1.5, wide: 1.9, deep: 0.85, tall: 0.92 }, RAIL = { x: -1.95, z: -2.75, wide: 1.7, tall: 2.15 }, COOLER = { x: 2.25, z: -2.6, wide: 1.2, deep: 0.8, tall: 0.95 }, RACKS = [{ x: 4.7, z: -1.6 }, { x: 7.05, z: -1.6 }];

/** The smokehouse, past the hide racks and the power pole: the middle of its front. */
export const SMOKE = { x: -137.6, z: STAND.z };
/** From there: the shed (half its width, its front and back walls, its doorway), the firebox on its side, the chopping block, the woodpile, and where the smoker stands (m). */
export const SHED = { half: 1.2, front: -0.9, back: -2.9, tall: 2.35, door: 0.68, high: 1.95 }, FIRE = { x: 1.62, z: -1.75, wide: 0.75, deep: 1, tall: 0.8 }, BLOCK = { x: 3.35, z: -0.9, round: 0.27, tall: 0.48 }, PILE = { x: 3.35, z: -2.6, wide: 1.8, deep: 0.5 }, TENDS = { x: 2.45, z: -1.3 };

/** Trodden ground round the market, the kitchen, the butcher shop and the smokehouse, with no grass on it. */
export const MARKET_YARD = { x0: STAND.x - HALF - 1, z0: STAND.z + BACK - 1, x1: SMOKE.x + PILE.x + PILE.wide / 2 + 0.7, z1: STAND.z + 3 };

export type Stand = { /** Everything the stand holds of each crop, on the counter and in storage. */ shelf: Goods; box: number; /** Cash in your pocket. */ cash: number; /** Hours since the last sale of each. */ since: Goods; /** How many ever sold. */ sold: Goods; /** What you are not selling just now. */ held: ProductId[] };
export const newStand = (): Stand => ({ shelf: none(), box: 0, cash: 0, since: none(), sold: none(), held: [] });

// ---------- the store worker (what he does and says is in clerk.ts) ----------
export type Clerk = { /** Whether he is at the market. You turn him on and off on your phone. */ works: boolean };
export const newClerk = (): Clerk => ({ works: true });
/** How much faster everything sells while he is there. */
export const HELP = 1.25;
export const pace = (g: { clerk: Clerk }) => (g.clerk.works ? HELP : 1);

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
    s.sold[c] += sold;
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
