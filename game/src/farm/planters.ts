/**
 * Planter boxes that hook together, with nothing about how they look. A planter is a bed in a box, one square metre. Planters side by side
 * are hooked up, and one barrel anywhere in the row waters them all and picks what is ripe into its crate.
 */
import { BASKET, CROPS, CROP_IDS, GONE, bedKey, noRoom, none, total, type Bed, type Garden, type Goods, type Plant } from './garden';

/** A water barrel with a crate in front, on its own square. */
export type Barrel = { x: number; z: number; crate: Goods };
export const MOST_BOXES = 60, MOST_BARRELS = 12, CRATE = 100;
/** Damp hours a ripe tomato hangs before the row picks it, so there is time to pick it yourself. */
export const HANG = 1;

type Square = { x: number; z: number };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const beside = (s: Square) => SIDES.map(([x, z]) => ({ x: s.x + x, z: s.z + z }));
export const boxes = (g: Garden) => { let n = 0; for (const b of g.beds.values()) n += Number(!!b.box); return n; };

/** Every planter that is hooked up, and the barrel it drinks from. */
export function hookups(g: Garden): Map<Bed, Barrel> {
  const on = new Map<Bed, Barrel>();
  for (const barrel of g.barrels.values()) {
    const todo: Square[] = [barrel];
    for (let s = todo.pop(); s; s = todo.pop()) for (const n of beside(s)) {
      const b = g.beds.get(bedKey(n.x, n.z));
      if (b?.box && !on.has(b)) { on.set(b, barrel); todo.push(b); }
    }
  }
  return on;
}

/** Set a planter down on open soil, or over an empty bed. */
export function placeBox(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z), b = g.beds.get(k);
  if (g.barrels.has(k) || b?.box || b?.plant || boxes(g) >= MOST_BOXES || (!b && noRoom(g, x, z))) return false;
  g.beds.set(k, { x, z, wet: b?.wet ?? 0, plant: null, box: true });
  return true;
}
/** Take an empty planter away again. */
export function takeBox(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z), b = g.beds.get(k);
  return !!b?.box && !b.plant && g.beds.delete(k);
}
export function placeBarrel(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z);
  if (g.barrels.has(k) || g.beds.has(k) || g.barrels.size >= MOST_BARRELS) return false;
  g.barrels.set(k, { x, z, crate: none() });
  return true;
}
export function takeBarrel(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z), b = g.barrels.get(k);
  return !!b && !total(b.crate) && g.barrels.delete(k);
}
/** Move what is in a crate into a basket, as much as fits. Returns how many. */
export function unload(b: Pick<Barrel, 'crate'>, into: Goods, most = BASKET): number {
  let all = 0;
  for (const c of CROP_IDS) { const n = Math.min(b.crate[c], most - total(into)); b.crate[c] -= n; into[c] += n; all += n; }
  return all;
}

/** After `hours` of growing, put what has hung long enough in the crate, which holds `holds`. The next one sets `rest` hours later, or never. One long step and many short ones come to the same thing, while there is room. */
export function selfPick(p: Plant, crate: Goods, hours: number, holds = CRATE, rest = CROPS[p.crop].rest): void {
  const { ripening } = CROPS[p.crop];
  for (let i = 0; i < p.set.length; i++) {
    for (let due = p.set[i] + ripening + HANG; due <= p.grown && total(crate) < holds; due = p.set[i] + ripening + HANG) {
      crate[p.crop]++;
      p.set[i] = rest === null ? GONE : Math.max(due, p.grown - hours) + rest; // what waited for room does not come all at once
    }
  }
}
