/**
 * The garden's rules, with nothing about how it looks: beds, seeds, water, growing and picking.
 * A bed is one square metre. Damp soil grows what is in it; dry soil only makes it wait. Nothing dies.
 * The watering rule (a bed dries in 11 hours, a crop ripens in 12 to 18) is from Stone Age Hunt.
 */
import { newHand, type Hand } from './needs';
import { newStand, sell, type Stand } from './stand';

export type CropId = 'tomato';
export type Tool = 'hands' | 'hoe' | 'seeds' | 'can' | 'basket';
export const TOOLS: Tool[] = ['hands', 'hoe', 'seeds', 'can', 'basket'];

/** Hours a soaked bed stays damp, and seconds of pouring that soak a dry one. */
export const DRY_HOURS = 11, POUR_SECONDS = 1.1;
/** Tomatoes: damp hours until the plant is full size, until the first and last fruit set, and from set to ripe. */
export const FULL_GROWN = 7.5, FIRST_SET = 7, LAST_SET = 11.5, RIPENING = 5.5;
/** Damp hours before a picked spot sets a new tomato. */
export const REST = 1.5;
/** Tomatoes on one plant, how many the basket holds, and how many beds a garden can have. */
export const SPOTS = 15, BASKET = 40, MOST_BEDS = 240;

export type Plant = {
  crop: CropId;
  /** The game hour it was planted. */
  planted: number;
  /** Damp hours it has had. */
  grown: number;
  /** For each spot on the vine, the damp hour its tomato sets. Picking one moves its spot to later. */
  set: number[];
};
/** One square metre, by the whole metres of its corner. */
export type Bed = { x: number; z: number; /** 0 dry to 1 soaked */ wet: number; plant: Plant | null };
export type Garden = { /** Game hours played so far. */ hours: number; beds: Map<string, Bed>; basket: Record<CropId, number>; stand: Stand; hand: Hand };

export const newGarden = (): Garden => ({ hours: 0, beds: new Map(), basket: { tomato: 0 }, stand: newStand(), hand: newHand() });
export const bedKey = (x: number, z: number) => `${x},${z}`;
/** Beds sit on the ridges the ploughed soil already has: one every metre, a quarter metre in. */
export const RIDGE = 0.25;
export const squareAt = (x: number, z: number) => ({ x: Math.floor(x), z: Math.floor(z - RIDGE + 0.5) });
export const middleOf = (b: { x: number; z: number }) => ({ x: b.x + 0.5, z: b.z + RIDGE });

export function dig(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z);
  if (g.beds.has(k) || g.beds.size >= MOST_BEDS) return false;
  g.beds.set(k, { x, z, wet: 0, plant: null });
  return true;
}

export function plant(g: Garden, x: number, z: number, crop: CropId): boolean {
  const b = g.beds.get(bedKey(x, z));
  if (!b || b.plant) return false;
  // low trusses set first, the top ones last, each a little off so they do not all turn at once
  const set = Array.from({ length: SPOTS }, (_, i) => {
    const off = Math.abs(Math.sin((x * 12.9898 + z * 78.233 + i * 37.719) * 0.731) * 43758.5453) % 1;
    return Math.round((FIRST_SET + (LAST_SET - FIRST_SET) * (0.7 * (i / (SPOTS - 1)) + 0.3 * off)) * 100) / 100;
  });
  b.plant = { crop, planted: g.hours, grown: 0, set };
  return true;
}

/** Pour for `seconds`. True if the bed took any. */
export function water(g: Garden, x: number, z: number, seconds: number): boolean {
  const b = g.beds.get(bedKey(x, z));
  if (!b || b.wet >= 1) return false;
  b.wet = Math.min(1, b.wet + seconds / POUR_SECONDS);
  return true;
}

/** Let `hours` pass. One long step and many short ones come to the same thing. */
export function pass(g: Garden, hours: number): void {
  if (!(hours > 0)) return;
  g.hours += hours;
  sell(g.stand, hours);
  for (const b of g.beds.values()) {
    const damp = Math.min(hours, b.wet * DRY_HOURS);
    b.wet = Math.max(0, b.wet - hours / DRY_HOURS);
    if (b.plant) b.plant.grown += damp;
  }
}

/** How big the plant is, 0 seed to 1 full size. */
export const sizeOf = (p: Plant) => Math.min(1, p.grown / FULL_GROWN);
/** How far along one tomato is: 0 not there, 1 ripe. */
export const ripeness = (p: Plant, spot: number) => Math.max(0, Math.min(1, (p.grown - p.set[spot]) / RIPENING));
export const ripeCount = (p: Plant) => p.set.reduce((n, _, i) => n + Number(ripeness(p, i) >= 1), 0);
export const carried = (g: Garden) => g.basket.tomato;

/** Take one ripe tomato into your basket, or into the farmhand's. */
export function pick(g: Garden, x: number, z: number, spot: number, hand?: Hand): boolean {
  const p = g.beds.get(bedKey(x, z))?.plant;
  if (!p || !(spot >= 0 && spot < p.set.length) || ripeness(p, spot) < 1 || (hand ? hand.load : carried(g)) >= BASKET) return false;
  p.set[spot] = p.grown + REST;
  if (hand) hand.load++; else g.basket[p.crop]++;
  return true;
}
