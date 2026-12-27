/** The roadside stand's rules: every crop has its own places on the one counter, and whatever does not fit waits in storage. Sold one at a time, with the cash in the box until somebody takes it. */
import { CROP_IDS, none, type CropId, type Goods } from './garden';

/** Dollars each. */
export const PRICE: Goods = { tomato: 1, corn: 2, carrot: 1, potato: 1, onion: 1, lettuce: 2, strawberry: 1 };
/** Places on the counter for each crop, how many of each the stand holds in all, and game hours between sales of each (a game hour is a real minute). */
export const OUT = 40, STORE = 1_000_000, BETWEEN = 0.1;
/** Where it stands, by Home's drive, facing the highway. Metres in the world. */
export const STAND = { x: -170, z: -2.6, yaw: 0 };
/** The counter, from its middle: how wide each crop's part is, the middle of each part, the cash box at the end, and half its length. */
export const PART = 1, PLACE: Goods = { tomato: -4.8, corn: -3.8, carrot: -2.8, potato: -1.8, onion: -0.8, lettuce: 0.2, strawberry: 1.2 }, CASH = 5, HALF = 5.3;
/** Past the crops: fish on ice, and a double part for meals. */
export const FISH_PART = 2.2, MEAL_PART = 3.7;
/** The kitchen, just past the end of the stand: its middle, and how far along from it the grill and the board are (m). */
export const KITCHEN = { x: STAND.x + HALF + 2.1, z: STAND.z }, GRILL = -0.75, BOARD = 0.8;

export type Stand = { /** Everything the stand holds of each crop, on the counter and in storage. */ shelf: Goods; box: number; /** Cash in your pocket. */ cash: number; /** Hours since the last sale of each. */ since: Goods };
export const newStand = (): Stand => ({ shelf: none(), box: 0, cash: 0, since: none() });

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
    if (!s.shelf[c]) continue;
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
