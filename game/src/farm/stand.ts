/** The roadside market's selling rules: goods sell one at a time by themselves, with the cash in the box until somebody takes it. What it sells and where each thing goes is in market.ts. */
import { SHOP, STAND } from './spots';
import type { CutPlace } from './cutPlace';
import { CROP_IDS, none, type CropId, type Goods } from './garden';
import type { ProductId } from './market';
export { SHOP, STAND };

/** Dollars each. */
export const PRICE: Goods = { tomato: 1, corn: 2, carrot: 1, potato: 1, onion: 1, lettuce: 2, strawberry: 1 };
/** Places on the counter for each crop, how many of each the stand holds in all, and game hours between sales of each (a game hour is a real minute). */
export const OUT = 40, STORE = 1_000_000, BETWEEN = 0.1;
/** The market, from the middle of its front: half its width, how far back its wall is, how high its floor is, the way in between the bins, and the cash box. */
export const HALF = 5.05, BACK = -3.72, FLOOR = 0.15, AISLE = -0.44, CASH = 4.7;
/** The kitchen, just past the end of the stand: its middle, and how far along from it the grill and the board are (m). */
export const KITCHEN = { x: STAND.x + HALF + 2.1, z: STAND.z }, GRILL = -0.75, BOARD = 0.8;

/** The stew pot over its fire, past the end of the kitchen table (m along). */
export const POT = 2.35;
/** Its walls, west, east, back and front, how tall they are, its way in and its window. */
export const SHOP_WALLS = { x0: -3.6, x1: 3.35, back: -3.8, front: 2.1, tall: 2.9 }, SHOP_DOOR = { x0: -2.3, x1: -0.4, tall: 2.25 }, SHOP_GLASS = { x0: 0.45, x1: 2.9, y0: 0.95, y1: 2.2 };
/** The two hide racks outside it. What stands inside is in cutPlace.ts. */
export const RACKS = [{ x: 4.7, z: -1.6 }, { x: 7.05, z: -1.6 }];

export const BUTCHERS: CutPlace = { ...SHOP, yaw: 0, floor: FLOOR, racks: RACKS };

/** The smokehouse, next along the highway: the middle of the smoke room's front. */
export const SMOKE = { x: -67, z: SHOP.z };
/** Round the smoke room: the store room on its west side, and the roofed yard on its east side where the fire, the block and the wood are (m). */
export const STORE_ROOM = { x0: -4.6, x1: -1.23, front: 0.2, back: -3.4, tall: 2.5 }, WOOD_YARD = { x0: 1.23, x1: 5, front: 0.5, back: -3.4, tall: 2.5 };
/** From there: the shed (half its width, its front and back walls, its doorway), the firebox on its side, the chopping block, the woodpile, and where the smoker stands (m). */
export const SHED = { half: 1.2, front: -0.9, back: -2.9, tall: 2.35, door: 0.68, high: 1.95 }, FIRE = { x: 1.62, z: -1.75, wide: 0.75, deep: 1, tall: 0.8 }, BLOCK = { x: 3.35, z: -0.9, round: 0.27, tall: 0.48 }, PILE = { x: 3.35, z: -2.6, wide: 1.8, deep: 0.5 }, TENDS = { x: 2.45, z: -1.3 };

/** The market's whole site, with the trees cleared and the grass left, so more can be built there. In it, the gravel you drive in on: along the front, and round the west side for the trucks. */
export const MARKET_SITE = { x0: -292, z0: -34, x1: -206, z1: 3 };
export const MARKET_LOTS = [{ x0: -281, z0: -11.5, x1: -211, z1: 4.6 }, { x0: -269.5, z0: -27.5, x1: -252, z1: -11 }];
/** Gravel, with no grass on it: round the market and the kitchen, and at the butcher shop and the smokehouse. */
export const MARKET_YARD = { x0: STAND.x - HALF - 1, z0: STAND.z + BACK - 1, x1: KITCHEN.x + POT + 1.6, z1: STAND.z + 3 };
export const SHOP_YARD = { x0: SHOP.x - 4, z0: SHOP.z - 4.2, x1: SHOP.x + 8.4, z1: SHOP.z + 4.4 }, SMOKE_YARD = { x0: SMOKE.x - 5, z0: SMOKE.z - 3.8, x1: SMOKE.x + 5.4, z1: SMOKE.z + 2.2 };

export type Stand = { /** Everything the stand holds of each crop, on the counter and in storage. */ shelf: Goods; box: number; /** Cash in your pocket. */ cash: number; /** Hours since the last sale of each. */ since: Goods; /** How many ever sold. */ sold: Goods; /** What you are not selling just now. */ held: ProductId[] };
export const newStand = (): Stand => ({ shelf: none(), box: 0, cash: 0, since: none(), sold: none(), held: [] });

// ---------- the store worker (what he does and says is in clerk.ts) ----------
export type Clerk = { /** Whether he is at the market. You turn him on and off on your phone. */ works: boolean; /** Whether he cooks, between customers. */ cooks: boolean };
export const newClerk = (): Clerk => ({ works: true, cooks: true });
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
