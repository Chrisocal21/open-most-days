/**
 * What the market sells and how it is laid out, with nothing about how it looks. The building, the food on show, what you click and
 * the menu are all made from `SECTIONS`. To sell something new, add it to a section: it gets its place, its price and its row in the
 * menu. A new kind of goods is one more section. Tests check that everything there is to sell is in exactly one.
 */
import { BASKET, CROP_IDS, CROP_NAME, carried, type CropId, type Garden } from './garden';
import { MEAT_BAG } from './hunt';
import { FISH, FOOD, FOOD_IDS, STRINGER, carriedFish, serve, type FishId, type FoodId } from './kitchen';
import { PRICE, stock } from './stand';

export type ProductId = CropId | FoodId;
export const PRODUCT_IDS: ProductId[] = [...CROP_IDS, ...FOOD_IDS];
export type Section = {
  id: string; name: string;
  kind: 'bins' | 'counter' | 'fridge';
  /** Its middle, from the middle of the market's front, and how wide it is (m). Fridges stand along the back wall. */
  x: number; wide: number;
  products: ProductId[];
};
export const SECTIONS: Section[] = [
  { id: 'veggies', name: 'Veggies', kind: 'bins', x: -3.2, wide: 3.45, products: ['corn', 'lettuce', 'potato', 'tomato', 'carrot', 'onion'] },
  { id: 'fruit', name: 'Fruit', kind: 'bins', x: 1.4, wide: 1.6, products: ['strawberry'] },
  { id: 'meat', name: 'Meat', kind: 'fridge', x: -1.25, wide: 1.4, products: ['meat'] },
  { id: 'fish', name: 'Fish', kind: 'fridge', x: 0.35, wide: 1.4, products: ['bluegill', 'pike'] },
  { id: 'hot', name: 'Hot food', kind: 'counter', x: 3.3, wide: 2.1, products: ['roastcorn', 'roastpotato', 'salad', 'grilledbluegill', 'grilledpike', 'steak'] },
];

// ---------- the shapes ----------
/** How deep each kind is, and how high you can click on it (m). Bins and counters start at the front, fridges at the back wall. */
export const FRIDGE = { deep: 0.75, tall: 2.05, front: -2.88 }, BIN = { front: 0.52, back: -0.68, tall: 1.4 };
/** A sloping tray: the middle of its front edge above the floor, its size, and how far it leans toward you. */
export type Tray = { x: number; y: number; z: number; wide: number; deep: number; lean: number };
const ROWS: Record<Section['kind'], [y: number, z: number][]> = {
  bins: [[0.62, 0.48], [0.9, -0.07]], counter: [[0.86, 0.46], [1.02, -0.02]], fridge: [[0.4, -2.98], [0.88, -2.98], [1.36, -2.98]],
};
const SHAPE: Record<Section['kind'], { deep: number; lean: number; trim: number }> = { bins: { deep: 0.55, lean: 0.4, trim: 0 }, counter: { deep: 0.44, lean: 0.12, trim: 0 }, fridge: { deep: 0.48, lean: 0.42, trim: 0.16 } };
/** Every tray in a section and what lies on it. With more trays than products, they go round again, so nothing stands empty. */
export function trays(s: Section): { id: ProductId; at: Tray }[] {
  const rows = ROWS[s.kind], { deep, lean, trim } = SHAPE[s.kind], n = s.products.length, cols = Math.ceil(n / rows.length), wide = (s.wide - trim) / cols;
  return rows.flatMap(([y, z], r) => Array.from({ length: cols }, (_, c) => ({ id: s.products[(r * cols + c) % n], at: { x: s.x + (c - (cols - 1) / 2) * wide, y, z, wide, deep, lean } })));
}

// ---------- the goods ----------
const isCrop = (id: ProductId): id is CropId => (CROP_IDS as string[]).includes(id), isFish = (id: ProductId): id is FishId => (FISH as string[]).includes(id);
export const nameOf = (id: ProductId, n = 2) => (isCrop(id) ? CROP_NAME[id] : FOOD[id].name)[n === 1 ? 0 : 1];
export const priceOf = (id: ProductId) => (isCrop(id) ? PRICE[id] : FOOD[id].price);
/** How many the market has. */
export const inStock = (g: Garden, id: ProductId) => (isCrop(id) ? g.stand.shelf[id] : g.kitchen.out[id]);
/** How many you have with you. Cooked meals go straight on the counter, so you never carry one. */
export const onYou = (g: Garden, id: ProductId) => (isCrop(id) ? g.basket[id] : isFish(id) ? g.kitchen.fish[id] : id === 'meat' ? g.hunt.meat : 0);
/** Can you carry it at all? */
export const carriable = (id: ProductId) => isCrop(id) || isFish(id) || id === 'meat';
/** How many more you could carry. */
export const roomFor = (g: Garden, id: ProductId) => Math.max(0, isCrop(id) ? BASKET - carried(g) : isFish(id) ? STRINGER - carriedFish(g.kitchen) : id === 'meat' ? MEAT_BAG - g.hunt.meat : 0);
const carry = (g: Garden, id: ProductId, n: number) => { if (isCrop(id)) g.basket[id] += n; else if (isFish(id)) g.kitchen.fish[id] += n; else if (id === 'meat') g.hunt.meat += n; };
/** Put up to `n` of yours out to sell. Returns how many went. */
export function putOut(g: Garden, id: ProductId, n = Infinity): number {
  const want = Math.min(n, onYou(g, id)), put = isCrop(id) ? stock(g.stand, id, want) : serve(g.kitchen, id, want);
  carry(g, id, -put);
  return put;
}
/** Take up to `n` back. Returns how many you got. */
export function takeBack(g: Garden, id: ProductId, n: number): number {
  const got = Math.max(0, Math.min(n, inStock(g, id), roomFor(g, id)));
  if (isCrop(id)) g.stand.shelf[id] -= got; else g.kitchen.out[id] -= got;
  carry(g, id, got);
  return got;
}
/** Everything sells by itself unless you hold it back. */
export const selling = (g: Garden, id: ProductId) => !g.stand.held.includes(id);
export function setSelling(g: Garden, id: ProductId, on: boolean): void { g.stand.held = g.stand.held.filter((p) => p !== id); if (!on) g.stand.held.push(id); }

// ---------- what you are looking at ----------
type Ray = { x: number; y: number; z: number };
/** The section a look from `eye` along `ahead` lands on, both in metres from the middle of the market's front, floor up. */
export function sectionAt(eye: Ray, ahead: Ray, reach = 4.5): Section | null {
  let best: Section | null = null, least = reach;
  for (const s of SECTIONS) {
    const [z0, z1, tall] = s.kind === 'fridge' ? [FRIDGE.front - FRIDGE.deep, FRIDGE.front, FRIDGE.tall + 0.35] : [BIN.back, BIN.front, BIN.tall];
    let near = 0, far = Infinity;
    for (const [o, d, lo, hi] of [[eye.x, ahead.x, s.x - s.wide / 2, s.x + s.wide / 2], [eye.y, ahead.y, 0, tall], [eye.z, ahead.z, z0, z1]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) far = -1; continue; }
      const a = (lo - o) / d, b = (hi - o) / d;
      near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
    }
    if (near <= far && near < least) { least = near; best = s; }
  }
  return best;
}
