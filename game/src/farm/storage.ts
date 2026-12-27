/** The farm storage's rules, with nothing about how it looks: the vegetables and fruit it holds, the crates packed at its bench, and the grocery store's truck that comes for them. Corn has the silos. */
import { has } from './base';
import { BASKET, CROP_IDS, carried, none, type CropId, type Garden, type Goods } from './garden';
import { OUT, PRICE, STORE } from './stand';

export type Storage = { /** Loose, by crop. */ loose: Goods; /** Packed, waiting for the store's truck. */ crates: Goods; /** What is picked and harvested comes here instead of the market. */ keep: boolean; /** Hours until the store's truck comes. */ next: number; /** Crates sold, and what they brought in all ($). */ sold: number; earned: number };
/** What it is for. */
export const KEPT: CropId[] = ['potato', 'carrot', 'onion', 'tomato', 'lettuce', 'strawberry'];
/** How many it holds, loose: more than the whole field can give. In a crate. Game hours between the store's visits. */
export const STORAGE_HOLDS = 12_000, CRATEFUL = 20, VISITS = 6;
/** What a crate brings over the same things sold loose. */
export const PACKED = 1.25;
export const newStorage = (): Storage => ({ loose: none(), crates: none(), keep: true, next: VISITS, sold: 0, earned: 0 });

const count = (g: Goods) => KEPT.reduce((n, c) => n + g[c], 0);
export const held = (g: Garden) => count(g.storage.loose);
export const waiting = (g: Garden) => count(g.storage.crates);
export const roomInStorage = (g: Garden) => (has(g, 'storage') ? STORAGE_HOLDS - held(g) : 0);
/** Does what is picked and harvested come here now? */
export const saving = (g: Garden) => g.storage.keep && roomInStorage(g) > 0;
/** How many of these it could take in. */
export const storable = (goods: Goods) => count(goods);
/** What one crate sells for ($). */
export const crateWorth = (c: CropId) => Math.round(PRICE[c] * CRATEFUL * PACKED);
/** What all the crates waiting will bring. */
export const crateMoney = (g: Garden) => KEPT.reduce((n, c) => n + g.storage.crates[c] * crateWorth(c), 0);

/** Put up to `n` of these away, out of a basket or a truck. Returns how many went. */
export function putAway(g: Garden, from: Goods, n = Infinity): number {
  let left = Math.min(n, roomInStorage(g)), all = 0;
  for (const c of KEPT) { const k = Math.max(0, Math.min(from[c], left)); from[c] -= k; g.storage.loose[c] += k; left -= k; all += k; }
  return all;
}
const most = (g: Garden) => KEPT.reduce((m, c) => (g.storage.loose[c] > g.storage.loose[m] ? c : m));
/** By hand, at the bin: put in what you carry, or with none, fill your basket with whatever there is the most of. Returns how many went in, or came out as less than none. */
export function bin(g: Garden): number {
  if (count(g.basket)) return putAway(g, g.basket);
  const c = most(g), out = Math.min(g.storage.loose[c], Math.max(0, BASKET - carried(g)));
  g.storage.loose[c] -= out; g.basket[c] += out;
  return -out;
}
/** What the bench would pack next: whatever there is the most of, if it fills a crate. */
export const nextCrate = (g: Garden): CropId | null => { const c = most(g); return has(g, 'storage') && g.storage.loose[c] >= CRATEFUL ? c : null; };
export function packCrate(g: Garden): CropId | null {
  const c = nextCrate(g);
  if (c) { g.storage.loose[c] -= CRATEFUL; g.storage.crates[c]++; }
  return c;
}
/** Let `hours` pass: the store's truck comes round, takes every crate and pays for them. */
export function passStorage(g: Garden, hours: number): void {
  const s = g.storage;
  if (!has(g, 'storage') || (s.next -= hours) > 0) return;
  s.next = VISITS - (-s.next % VISITS);
  const pay = crateMoney(g);
  s.sold += waiting(g); s.earned += pay; g.stand.cash += pay; s.crates = none();
}

/** The market's counter is kept from running out: a crop is short there when fewer than this are left. */
const SHORT = OUT / 4;
/** Is the market short of anything in this load? */
export const marketWants = (g: Garden, load: Goods) => CROP_IDS.some((c) => load[c] && g.stand.shelf[c] < OUT / 2);
/** What is stored that the market has nearly run out of. */
export const runningOut = (g: Garden): CropId[] => (has(g, 'storage') ? KEPT.filter((c) => g.storage.loose[c] >= CRATEFUL && g.stand.shelf[c] < SHORT && g.stand.shelf[c] < STORE) : []);
/** Fill a load with those, a crate's worth of each. Returns how many. */
export function restock(g: Garden, load: Goods): number {
  let all = 0;
  for (const c of runningOut(g)) { const k = Math.min(CRATEFUL, BASKET - CROP_IDS.reduce((n, i) => n + load[i], 0)); if (k > 0) { g.storage.loose[c] -= k; load[c] += k; all += k; } }
  return all;
}
