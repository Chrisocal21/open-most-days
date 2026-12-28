/**
 * Everything people built that is not a whole house: docks, bridges, the depot, the mill, hunting blinds, grain bins, fences,
 * bales, the railroad and the power line. All cut from one kit in the worn building textures.
 */
import type { Valley } from '../land/valley/valley';
import type { Building } from './farmyard';
import { BIN, FRIDGE, SECTIONS, trays } from '../farm/market';
import { COOLER, RAIL, TABLE } from '../farm/cutPlace';
import { AISLE, BACK, BLOCK, BOARD, CASH, FIRE, FLOOR, HALF, KITCHEN, PILE, POT, RACKS, SHED, SHOP, SHOP_DOOR, SHOP_GLASS, SHOP_WALLS, SMOKE, STAND, STORE_ROOM, WOOD_YARD } from '../farm/stand';
import { Kit, type Look } from './kit';
import { FIELDS, HIGHWAY_Z, RAIL_Z, ROADS } from './plan';
import type { Sign } from './signs';

export type Solid = Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>;
/** A floor you can stand on, over the ground or the water: a box in its own frame at height `y`. */
export type Deck = { x: number; z: number; yaw: number; half: [number, number]; y: number };
export type Works = { kits: Map<string, Kit>; solids: Solid[]; decks: Deck[]; signs: Sign[] };

const gray: Look = { layer: 'wood', tint: [0.86, 0.84, 0.8] }, dark: Look = { layer: 'wood', tint: [0.5, 0.47, 0.43] }, plank: Look = { layer: 'planks' };
const paint = (r: number, g: number, b: number, rough = 0.85): Look => ({ layer: 'plain', tint: [r, g, b], rough });
const steel = paint(0.42, 0.43, 0.43, 0.6), rust = paint(0.2, 0.1, 0.06, 0.9), black = paint(0.025, 0.025, 0.028, 0.85), concrete: Look = { layer: 'concrete' }, tin: Look = { layer: 'tin' }, stone: Look = { layer: 'stone' };
const CELL = 200;

export function createWorks(valley: Valley): Works {
  const kits = new Map<string, Kit>(), solids: Solid[] = [], decks: Deck[] = [], signs: Sign[] = [];
  const ground = (x: number, z: number) => valley.heightAt(x, z), wet = (x: number, z: number) => valley.isWater(x, z);
  /** The kit for this part of the map, set up at a place. Left out, the height is the ground's. */
  const at = (x: number, z: number, yaw = 0, y = ground(x, z)) => {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    let k = kits.get(key);
    if (!k) kits.set(key, (k = new Kit()));
    return k.at(x, y, z, yaw);
  };
  const world = (x: number, z: number, yaw: number, lx: number, lz: number) => ({ x: x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z: z - lx * Math.sin(yaw) + lz * Math.cos(yaw) });
  const wall = (x: number, z: number, yaw: number, w: number, d: number, lx = 0, lz = 0) => solids.push({ x, z, yaw, solid: { box: [lx - w / 2, lz - d / 2, lx + w / 2, lz + d / 2] } });
  const sign = (text: string, x: number, y: number, z: number, yaw: number, w: number, h: number, style: Sign['style'] = 'board') => signs.push({ text, x, y, z, yaw, w, h, style });
  /** The lowest ground under a footprint. */
  const footing = (x: number, z: number, yaw: number, w: number, d: number) =>
    Math.min(...[[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const p = world(x, z, yaw, (i * w) / 2, (j * d) / 2); return ground(p.x, p.z); }));
  /** From (x, z) along (dx, dz), the first place with water, or null. */
  const shore = (x: number, z: number, dx: number, dz: number, reach = 60) => {
    for (let t = 0; t < reach; t += 0.4) if (wet(x + dx * t, z + dz * t)) return { x: x + dx * t, z: z + dz * t };
    return null;
  };

  // ---------- fences ----------
  const fence = (x0: number, z0: number, x1: number, z1: number, gates: { x: number; z: number }[] = []) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3.2), p = (i: number) => ({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n });
    const yaw = Math.atan2(-(z1 - z0), x1 - x0), open = (q: { x: number; z: number }) => gates.some((g) => Math.hypot(g.x - q.x, g.z - q.z) < 3.4) || wet(q.x, q.z);
    for (let i = 0; i <= n; i++) {
      const q = p(i);
      if (!wet(q.x, q.z)) at(q.x, q.z, yaw).post(0, -0.3, 0, 0.13, 1.62, gray);
      if (i === n) break;
      const r = p(i + 1), mid = { x: (q.x + r.x) / 2, z: (q.z + r.z) / 2 };
      if (open(mid) || open(q) || open(r)) continue;
      const k = at(q.x, q.z, yaw), rise = ground(r.x, r.z) - ground(q.x, q.z), l = L / n;
      for (const h of [0.42, 0.8, 1.16]) k.beam([-0.05, h, 0.08], [l + 0.05, h + rise, 0.08], 0.04, 0.14, gray);
      wall(mid.x, mid.z, yaw, l, 0.12);
    }
  };
  for (const f of FIELDS) {
    if (f.crop === 'pasture') {
      fence(f.x0, f.z0, f.x1, f.z0, f.gates); fence(f.x1, f.z0, f.x1, f.z1, f.gates); fence(f.x1, f.z1, f.x0, f.z1, f.gates); fence(f.x0, f.z1, f.x0, f.z0, f.gates);
    }
    // hay: cut, rolled and left where the baler dropped it
    if (f.crop === 'hay') for (let z = f.z0 + 16; z < f.z1 - 8; z += 27) for (let x = f.x0 + 14; x < f.x1 - 8; x += 31) {
      const j = Math.sin(x * 12.9 + z * 78.2) * 43758.5, h = j - Math.floor(j), bx = x + (h - 0.5) * 13, bz = z + (((h * 9) % 1) - 0.5) * 9, a = h * 0.8 - 0.4;
      at(bx, bz, a).drum([-0.75, 0.72, 0], [0.75, 0.72, 0], 0.77, 14, { layer: 'bale' }, 0.77, { layer: 'bale', tint: [0.85, 0.8, 0.7] });
      solids.push({ x: bx, z: bz, yaw: a, solid: { box: [-0.75, -0.7, 0.75, 0.7] } });
    }
  }

  // ---------- the power line, along the north side of the highway ----------
  {
    const drives = ROADS.filter((r) => r.points.length > 1 && r.points[0].z === HIGHWAY_Z && r.name !== 'Highway').map((r) => r.points[0].x), Z = HIGHWAY_Z - 11.5;
    const poles: { x: number; y: number }[] = [];
    for (let x = -786; x < 790; x += 43) {
      let px = x;
      while (drives.some((d) => Math.abs(d - px) < 6) || [-6, 0, 6].some((o) => wet(px + o, Z))) px += 3;
      const y = ground(px, Z), k = at(px, Z);
      k.drum([0, -0.5, 0], [0, 9.4, 0], 0.16, 7, dark, 0.11).beam([0, 8.7, -1.15], [0, 8.7, 1.15], 0.1, 0.12, dark);
      for (const o of [-1, 0, 1]) k.drum([0, o ? 8.76 : 9.4, o], [0, o ? 8.95 : 9.58, o], 0.045, 5, steel);
      solids.push({ x: px, z: Z, yaw: 0, solid: { round: 0.16 } });
      poles.push({ x: px, y });
    }
    for (let i = 1; i < poles.length; i++) {
      const a = poles[i - 1], b = poles[i], L = b.x - a.x, k = at(a.x, Z, 0, a.y);
      for (const o of [-1, 0, 1]) for (let s = 0; s < 6; s++) {
        const p = (t: number): [number, number, number] => [L * t, (o ? 8.95 : 9.58) + (b.y - a.y) * t - 4 * 0.75 * t * (1 - t), o];
        k.beam(p(s / 6), p((s + 1) / 6), 0.028, 0.028, black);
      }
    }
    for (const [d, side] of [[-182, -1], [612, 1], [-555, -1], [262, 0]] as const) {
      const [x, z, yaw] = side ? [d + side * 4.2, HIGHWAY_Z - 5.6, 0] : [d + 4, 394 + 4.4, Math.PI], k = at(x, z, yaw);
      k.post(0, -0.2, 0, 0.1, 1.25, gray).box(0, 1.05, 0.08, 0.2, 0.2, 0.5, paint(0.5, 0.51, 0.52, 0.5)).box(0.12, 1.18, 0.02, 0.02, 0.14, 0.04, paint(0.5, 0.05, 0.03));
    }
  }

  // ---------- the railroad ----------
  /** Where a west-to-east line at `z` meets the river: the dry ground on each side. */
  const river = (z: number, from = -520, to = -390) => {
    let a = from, b = to;
    while (a < to && !wet(a, z)) a += 0.5;
    while (b > from && !wet(b, z)) b -= 0.5;
    return { a, b };
  };
  {
    const { a, b } = river(RAIL_Z), ya = ground(a - 7, RAIL_Z), yb = ground(b + 7, RAIL_Z);
    const bed = (x: number) => (x > a - 7 && x < b + 7 ? ya + ((yb - ya) * (x - a + 7)) / (b - a + 14) : ground(x, RAIL_Z)) + 0.1;
    for (let x = -800; x < 800; x += 8) for (const side of [-0.72, 0.72]) {
      const k = at(x, RAIL_Z, 0, 0);
      k.beam([0, bed(x) + 0.17, side], [8.02, bed(x + 8) + 0.17, side], 0.07, 0.15, { layer: 'plain', tint: [0.2, 0.13, 0.1], rough: 0.55 });
    }
    for (let x = -799.7; x < 800; x += 0.62) if (Math.abs(x - 15) > 4.4) at(x, RAIL_Z, 0, bed(x)).box(0, -0.06, 0, 0.22, 0.15, 2.5, dark);
    at(15, RAIL_Z, 0, bed(15)).box(0, -0.03, 0, 7.6, 0.24, 1.2, gray).box(0, -0.03, 1.5, 7.6, 0.2, 1.3, gray).box(0, -0.03, -1.5, 7.6, 0.2, 1.3, gray); // boards where County Road crosses
    for (const s of [-1, 1]) {
      const x = 15 + s * 5, z = RAIL_Z - s * 4.2, k = at(x, z, s > 0 ? 0 : Math.PI);
      k.drum([0, -0.2, 0], [0, 3.6, 0], 0.07, 8, paint(0.75, 0.75, 0.74)).box(0, 2.35, 0, 0.95, 0.1, 0.08, black);
      for (const o of [-0.42, 0.42]) k.drum([o, 2.4, -0.06], [o, 2.4, 0.1], 0.19, 10, black).drum([o, 2.4, 0.1], [o, 2.4, 0.13], 0.12, 10, paint(0.35, 0.02, 0.015, 0.3));
      k.beam([-0.55, 2.95, 0.06], [0.55, 3.55, 0.06], 0.04, 0.2, paint(0.8, 0.8, 0.78)).beam([-0.55, 3.55, 0.09], [0.55, 2.95, 0.09], 0.04, 0.2, paint(0.8, 0.8, 0.78));
      solids.push({ x, z, yaw: 0, solid: { round: 0.1 } });
    }
    // its bridge: two deep girders on stone piers. Trains only.
    const L = b - a + 14, y = (ya + yb) / 2, k = at((a + b) / 2, RAIL_Z, 0, y);
    for (const s of [-1.55, 1.55]) k.beam([-L / 2, -0.55, s], [L / 2, -0.55, s], 0.32, 1.5, rust);
    k.beam([-L / 2, -0.35, 0], [L / 2, -0.35, 0], 2.9, 0.2, rust);
    for (const s of [-L / 2 + 6.5, L / 2 - 6.5]) k.box(s, -6, 0, 1.6, 4.9, 4.4, stone);
    for (const [x, yaw] of [[a - 8.5, -Math.PI / 2], [b + 8.5, Math.PI / 2]] as const) {
      wall(x, RAIL_Z, yaw, 6.4, 0.3);
      for (const o of [-3.1, 3.1]) { const p = world(x, RAIL_Z, yaw, o, 0); at(p.x, p.z, yaw).post(0, -0.3, 0, 0.12, 1.9, steel); }
      at(x, RAIL_Z, yaw).beam([-3.1, 1.15, 0], [3.1, 1.15, 0], 0.06, 0.16, paint(0.7, 0.5, 0.05));
      sign('TRAINS ONLY', x, ground(x, RAIL_Z) + 1.15, RAIL_Z, yaw, 1.5, 0.42, 'warn');
    }
  }

  const barricade = (x: number, z: number, yaw: number, w: number, text: string) => {
    const k = at(x, z, yaw), n = Math.round(w / 0.55);
    for (const s of [-w / 2 + 0.15, w / 2 - 0.15]) k.post(s, -0.2, 0, 0.12, 1.65, gray).beam([s, 0.08, -0.6], [s, 0.08, 0.6], 0.12, 0.12, gray);
    for (const h of [0.5, 0.95, 1.38]) for (let i = 0; i < n; i++) k.beam([-w / 2 + (i * w) / n, h, 0.08], [-w / 2 + ((i + 1) * w) / n, h, 0.08], 0.04, 0.24, i % 2 ? paint(0.68, 0.67, 0.64) : paint(0.62, 0.17, 0.02));
    wall(x, z, yaw, w, 0.3);
    sign(text, x + Math.sin(yaw) * 0.14, ground(x, z) + 1.75, z + Math.cos(yaw) * 0.14, yaw, 2, 0.6, 'warn');
  };

  // ---------- the highway bridge: closed ----------
  {
    const { a, b } = river(HIGHWAY_Z), x0 = a - 7, x1 = b + 7, y = (ground(x0, HIGHWAY_Z) + ground(x1, HIGHWAY_Z)) / 2 + 0.04, L = x1 - x0, mx = (x0 + x1) / 2, k = at(mx, HIGHWAY_Z, 0, y);
    k.box(0, -0.7, 0, L, 0.68, 10, concrete).box(0, -0.03, 0, L, 0.035, 7.6, { layer: 'asphalt', tint: [0.75, 0.75, 0.76], rough: 0.96 });
    for (const s of [-4.75, 4.75]) { k.box(0, -0.7, s, L, 1.55, 0.36, concrete); wall(mx, HIGHWAY_Z, 0, L, 0.4, 0, s); }
    for (const s of [-L / 2 + 6.5, 0, L / 2 - 6.5]) k.box(s, -6.5, 0, 1.1, 5.9, 8.6, concrete);
    decks.push({ x: mx, z: HIGHWAY_Z, yaw: 0, half: [L / 2, 4.6], y });
    barricade(x1 + 1, HIGHWAY_Z, Math.PI / 2, 9.4, 'BRIDGE CLOSED'); barricade(x0 - 1, HIGHWAY_Z, -Math.PI / 2, 9.4, 'BRIDGE CLOSED');
    for (let i = 0; i < 7; i++) { const cx = x1 + 5 + i * 3.2, cz = HIGHWAY_Z + 3.2 - i * 1.05; at(cx, cz).drum([0, 0, 0], [0, 0.72, 0], 0.17, 9, paint(0.68, 0.16, 0.02), 0.03).box(0, 0, 0, 0.42, 0.04, 0.42, black); }
    { const x = x1 + 60, z = HIGHWAY_Z - 6.2; at(x, z, Math.PI / 2).post(-0.7, 0, 0, 0.09, 2.2, gray).post(0.7, 0, 0, 0.09, 2.2, gray); sign('BRIDGE CLOSED AHEAD', x + 0.1, ground(x, z) + 1.75, z, Math.PI / 2, 2, 0.85, 'warn'); }
  }

  // ---------- the old covered bridge: rotten ----------
  {
    const z = -205, { a, b } = river(z, -500, -400), x0 = a - 5, x1 = b + 5, L = x1 - x0, mx = (x0 + x1) / 2, y = Math.max(ground(x0, z), ground(x1, z)) + 0.12, k = at(mx, z, 0, y);
    const red: Look = { layer: 'red' }, W = 4.6, H = 3.7, gap = (x: number, w = 3.4) => Math.abs(x + 2) < w, off = (i: number, share: number) => Math.abs(Math.sin(i * 91.7) * 4375.3) % 1 < share;
    for (const s of [-W / 2, W / 2]) {
      k.beam([-L / 2, -0.3, s], [L / 2, -0.3, s], 0.3, 0.45, dark).beam([-L / 2, H, s], [L / 2, H, s], 0.22, 0.26, dark);
      const bays = Math.round(L / 3.4);
      for (let i = 0; i <= bays; i++) k.post(-L / 2 + (i * L) / bays, 0, s, 0.2, H, dark);
      for (let i = 0; i < bays; i++) k.beam([-L / 2 + (i * L) / bays, i % 2 ? H : 0, s], [-L / 2 + ((i + 1) * L) / bays, i % 2 ? 0 : H, s], 0.14, 0.18, dark);
      for (let i = 0; i * 0.31 < L - 0.2; i++) if (!off(i + s * 40, gap(-L / 2 + i * 0.31, 4.4) ? 0.62 : 0.13)) k.box(-L / 2 + 0.15 + i * 0.31, -0.35, s * 1.055, 0.28, H - 0.35, 0.035, red);
      wall(mx, z, 0, L, 0.3, 0, s);
    }
    for (let i = 0; i * 0.3 < L; i++) { const x = -L / 2 + i * 0.3; if (!gap(x) && !off(i + 7, 0.05)) k.box(x + 0.14, -0.07, 0, 0.27, 0.07, W, gray); }
    for (let i = 0; i * 1.3 < L; i++) for (const s of [-1, 1]) if (!off(i * 3 + s, gap(-L / 2 + i * 1.3, 5) ? 0.6 : 0.06)) k.beam([-L / 2 + i * 1.3 + 0.62, H + 1.75, 0], [-L / 2 + i * 1.3 + 0.62, H - 0.18, s * (W / 2 + 0.55)], 1.26, 0.05, tin);
    for (const s of [-1, 1]) k.face([[s * (L / 2), H + 0.1, -W / 2], [s * (L / 2), H + 0.1, W / 2], [s * (L / 2), H + 1.7, 0]].slice(0).sort((p, q) => (s > 0 ? q[2] - p[2] : p[2] - q[2])).map((p) => p as [number, number, number]), red);
    for (const s of [-L / 2 + 3.4, L / 2 - 3.4]) k.box(s, -6, 0, 1.4, 5.5, W + 0.6, stone);
    const west = (-5.4 + L / 2) / 2, east = (L / 2 - 1.4) / 2;
    decks.push({ x: x0 + west, z, yaw: 0, half: [west, W / 2], y }, { x: x1 - east, z, yaw: 0, half: [east, W / 2], y });
    barricade(x1 + 1.2, z, Math.PI / 2, 5.4, 'BRIDGE OUT'); barricade(x0 - 1.2, z, -Math.PI / 2, 5.4, 'BRIDGE OUT');
  }

  // ---------- where North Road's bridge washed away ----------
  for (const [z, yaw, d] of [[-391, 0, -1], [-437, Math.PI, 1]] as const) {
    barricade(15, z, yaw, 6, 'BRIDGE OUT');
    const edge = shore(15, z, 0, d);
    if (edge) for (let i = 0; i < 3; i++) for (const s of [-1.9, 1.9]) at(15 + s, edge.z + d * i * 1.7, 0, valley.waterLevelAt(edge.x, edge.z)).beam([0, -1.6, 0], [s * 0.05 * i, 0.9 - i * 0.35, d * 0.12 * i], 0.24, 0.24, dark);
  }

  // ---------- docks ----------
  /** A dock straight out from the shore, `long` metres over the water, with a platform across its end. */
  const dock = (from: { x: number; z: number }, dx: number, dz: number, long: number, wide: number, head: number) => {
    const s = shore(from.x, from.z, dx, dz);
    if (!s) return null;
    const yaw = Math.atan2(dx, dz), level = valley.waterLevelAt(s.x, s.z), y = level + 0.5, back = 2.4, L = long + back, x = s.x - dx * back, z = s.z - dz * back, k = at(x, z, yaw, y);
    for (let i = 0; i * 0.2 < L; i++) k.box(0, -0.05, i * 0.2 + 0.1, wide + Math.sin(i * 7.7) * 0.05, 0.05, 0.18, gray);
    for (const o of [-wide / 2 + 0.12, wide / 2 - 0.12]) k.beam([o, -0.16, 0], [o, -0.16, L], 0.09, 0.2, dark);
    for (let q = 0.4; q <= L; q += 3.1) for (const o of [-wide / 2 - 0.06, wide / 2 + 0.06]) k.drum([o, -3.6, q], [o, 0.55, q], 0.1, 7, dark);
    decks.push({ x: x + (dx * L) / 2, z: z + (dz * L) / 2, yaw, half: [wide / 2, L / 2], y });
    if (head) {
      for (let i = 0; i * 0.2 < 2.8; i++) k.box(0, -0.045, L - 2.8 + i * 0.2 + 0.1, head, 0.05, 0.18, gray);
      for (const o of [-head / 2 + 0.1, head / 2 - 0.1]) for (const q of [L - 2.6, L - 0.2]) k.drum([o, -4.6, q], [o, 0.6, q], 0.1, 7, dark);
      const c = world(x, z, yaw, 0, L - 1.4);
      decks.push({ x: c.x, z: c.z, yaw, half: [head / 2, 1.4], y });
    }
    return { x, z, yaw, y, L, level };
  };
  /** A flat-bottomed fishing boat, tied up. */
  const boat = (x: number, z: number, yaw: number, y: number, c: Look) => {
    const k = at(x, z, yaw, y), h = 0.42;
    k.box(0, -0.1, 0, 1.1, 0.05, 3.6, c);
    for (const s of [-1, 1]) k.beam([s * 0.6, h / 2 - 0.08, -1.8], [s * 0.6, h / 2 - 0.08, 1.2], 0.05, h, c).beam([s * 0.6, h / 2 - 0.08, 1.2], [s * 0.34, h / 2 + 0.02, 2.1], 0.05, h, c);
    k.box(0, -0.1, -1.8, 1.24, h, 0.05, c).box(0, -0.06, 2.1, 0.72, h, 0.05, c).box(0, -0.12, 1.65, 0.8, 0.06, 0.95, c);
    for (const q of [-1.1, 0.4]) k.box(0, 0.12, q, 1.14, 0.05, 0.3, gray);
  };
  {
    const jon = paint(0.16, 0.2, 0.13, 0.6), blue = paint(0.12, 0.2, 0.3, 0.6);
    const main = dock({ x: -352, z: -480 }, 0, -1, 20, 2, 7);
    if (main) { boat(main.x + 2, main.z - 13, 0, main.level, jon); boat(main.x - 2, main.z - 17, Math.PI, main.level, blue); }
    const small = dock({ x: -262, z: -490 }, 0, -1, 13, 1.5, 0);
    if (small) boat(small.x + 1.6, small.z - 9, 0.1, small.level, blue);
    const cabin = dock({ x: -392, z: -480 }, 0, -1, 10, 1.5, 4);
    if (cabin) boat(cabin.x - 1.7, cabin.z - 7, 0, cabin.level, jon);
    dock({ x: -404, z: -250 }, -1, 0, 5.5, 1.6, 0);
    // the ramp, and a boathouse beside it
    const s = shore(-333, -480, 0, -1);
    if (s) { const k = at(-333, s.z, 0, 0); k.beam([0, ground(-333, s.z + 9) + 0.02, 9], [0, valley.waterLevelAt(s.x, s.z) - 1, -6], 4.4, 0.16, concrete); }
    const h = shore(-314, -470, 0, -1);
    if (h) {
      const z = h.z + 7.5, y = footing(-314, z, 0, 6, 8), k = at(-314, z, 0, y);
      k.box(0, -0.4, 0, 6.2, 0.6, 8.2, concrete).box(-2.95, 0.2, 0, 0.1, 2.8, 8, plank).box(2.95, 0.2, 0, 0.1, 2.8, 8, plank).box(0, 0.2, 3.95, 6, 2.8, 0.1, plank);
      k.box(-2.4, 0.2, -3.95, 1.2, 2.8, 0.1, plank).box(2.4, 0.2, -3.95, 1.2, 2.8, 0.1, plank).box(0, 2.6, -3.95, 3.6, 0.4, 0.1, plank).box(0, 0.2, -3.85, 3.6, 2.4, 0.04, black);
      k.gable(0, 3, 0, 6, 8, 1.7, 0.4, tin, plank, true).box(1.2, 0.2, 4.02, 0.95, 2.05, 0.06, { layer: 'green' });
      wall(-314, z, 0, 6.1, 8.1);
      sign('BAIT', -315.6, y + 1.9, z + 4.03, 0, 1.4, 0.5);
    }
    at(-324, -455).post(-0.8, -0.2, 0, 0.1, 1.9, gray).post(0.8, -0.2, 0, 0.1, 1.9, gray); sign('BOAT RAMP', -324, ground(-324, -455) + 1.4, -454.92, 0, 2, 0.5);
  }

  // ---------- Home's roadside market ----------
  {
    // an open front you walk into: bins along the front, fridges on the back wall, the cash box at the end by the grill. What stands where is SECTIONS in farm/market.ts.
    const { x, z, yaw } = STAND, y = ground(x, z), k = at(x, z, yaw, y + FLOOR), green = paint(0.1, 0.17, 0.12), white = paint(0.78, 0.8, 0.79, 0.45), W = HALF, tall = 2.95;
    const roof = (q: number) => 2.98 + (q - 0.72) * 0.105, wood: Look = { layer: 'planks', tint: [0.92, 0.88, 0.8] };
    const label = (text: string, lx: number, ly: number, lz: number, w: number, h: number, style?: Sign['style']) => sign(text, x + lx, y + FLOOR + ly, z + lz, yaw, w, h, style);
    k.box(0, -0.5, (BACK + 0.85) / 2, W * 2 + 0.2, 0.5, 0.85 - BACK + 0.1, concrete); decks.push({ x, z: z + (BACK + 0.85) / 2, yaw, half: [W + 0.1, (0.95 - BACK) / 2], y: y + FLOOR });
    // posts, walls and a tin roof that drains to the back
    for (const i of [-W, AISLE - 1.02, AISLE + 1.02, W]) k.post(i, 0, 0.72, 0.12, tall - 0.08, gray);
    for (const i of [-W, 0, W]) k.post(i, 0, BACK, 0.12, roof(BACK) - 0.06, gray);
    k.box(0, 0, BACK, W * 2, roof(BACK) - 0.08, 0.05, wood);
    for (const s of [-1, 1]) {
      k.box(s * W, 0, (BACK - 0.7) / 2, 0.05, roof(BACK) - 0.08, -0.7 - BACK, wood).beam([s * W, roof(BACK) - 0.06, BACK], [s * W, roof(0.72) - 0.06, 0.72], 0.1, 0.14, gray);
      wall(x, z, yaw, 0.14, -0.7 - BACK, s * W, (BACK - 0.7) / 2);
    }
    wall(x, z, yaw, W * 2, 0.14, 0, BACK);
    for (const i of [-3.2, AISLE - 1.02, AISLE + 1.02, 3.2]) k.beam([i, roof(BACK) - 0.05, BACK], [i, roof(0.72) - 0.05, 0.72], 0.06, 0.12, gray);
    k.beam([-W - 0.3, roof(-1.45) + 0.04, -1.45], [W + 0.3, roof(-1.45) + 0.04, -1.45], 5.3, 0.05, tin, [0, 1, -0.105]).box(0, tall - 0.24, 0.72, W * 2 + 0.1, 0.2, 0.09, gray);
    label('FARM MARKET', AISLE, tall + 0.06, 1.23, 3.5, 0.62);
    for (const s of SECTIONS) {
      const all = trays(s), text = s.name.toUpperCase();
      if (s.kind === 'fridge') {
        const back = FRIDGE.front - FRIDGE.deep, mid = FRIDGE.front - FRIDGE.deep / 2;
        k.box(s.x, 0, mid, s.wide, 0.32, FRIDGE.deep, white).box(s.x, 0.04, FRIDGE.front + 0.005, s.wide - 0.16, 0.18, 0.01, black).box(s.x, 0.32, back + 0.03, s.wide, FRIDGE.tall - 0.32, 0.05, white).box(s.x, FRIDGE.tall - 0.1, mid, s.wide, 0.42, FRIDGE.deep, white);
        for (const e of [-1, 1]) k.box(s.x + e * (s.wide / 2 - 0.03), 0.32, mid, 0.06, FRIDGE.tall - 0.42, FRIDGE.deep, white);
        k.box(s.x, 0.32, FRIDGE.front, 0.05, FRIDGE.tall - 0.42, 0.03, white);
        for (const { at: t } of all) k.beam([t.x, t.y - 0.012, t.z + 0.02], [t.x, t.y + Math.sin(t.lean) * t.deep - 0.012, t.z - Math.cos(t.lean) * t.deep], t.wide, 0.02, steel);
        label(text, s.x, FRIDGE.tall + 0.11, FRIDGE.front, 1.25, 0.32, 'paint');
        wall(x, z, yaw, s.wide, FRIDGE.deep, s.x, mid);
        continue;
      }
      if (s.kind === 'shelf') {
        // boards on two uprights, for piles of hides
        const mid = FRIDGE.front - FRIDGE.deep / 2;
        for (const e of [-1, 1]) for (const d of [-0.34, 0.34]) k.post(s.x + e * (s.wide / 2 - 0.03), 0, mid + d, 0.06, 1.75, gray);
        for (const y of new Set(all.map((t) => t.at.y))) k.box(s.x, y - 0.03, mid, s.wide, 0.03, FRIDGE.deep, plank);
        label(text, s.x, FRIDGE.tall + 0.11, FRIDGE.front, 1.25, 0.32, 'paint');
        wall(x, z, yaw, s.wide, FRIDGE.deep, s.x, mid);
        continue;
      }
      // a boarded front, a sloping tray for each thing with a lip and sides, and the section's one big sign
      const top = Math.min(...all.map((t) => t.at.y)), mid = (BIN.front + BIN.back) / 2;
      k.box(s.x, 0, BIN.front - 0.03, s.wide, top - 0.02, 0.05, plank);
      for (const e of [-1, 1]) k.box(s.x + e * (s.wide / 2 - 0.02), 0, mid, 0.04, top, BIN.front - BIN.back, plank);
      k.box(s.x, 0, BIN.back + 0.03, s.wide, Math.max(...all.map(({ at: t }) => t.y + Math.sin(t.lean) * t.deep)), 0.04, plank);
      for (const { at: t } of all) {
        const up = Math.sin(t.lean) * t.deep, zb = t.z - Math.cos(t.lean) * t.deep;
        k.beam([t.x, t.y - 0.015, t.z], [t.x, t.y + up - 0.015, zb], t.wide, 0.03, gray).box(t.x, t.y - 0.03, t.z + 0.015, t.wide, 0.1, 0.03, gray);
        for (const e of [-1, 1]) k.beam([t.x + (e * t.wide) / 2, t.y + 0.03, t.z], [t.x + (e * t.wide) / 2, t.y + up + 0.03, zb], 0.025, 0.12, gray);
        if (t.y > top + 0.01) k.box(t.x, top, t.z, t.wide, t.y - top, 0.02, dark);
      }
      const w = Math.min(s.wide - 0.1, 1.7);
      label(text, s.x, 2.3, 0.72, w, w * 0.2);
      sign(text, x + s.x, y + FLOOR + 2.3, z + 0.69, yaw + Math.PI, w, w * 0.2); // so it reads from inside too
      for (const e of [-1, 1]) k.box(s.x + e * w * 0.4, 2.4, 0.72, 0.012, 0.32, 0.012, black);
      wall(x, z, yaw, s.wide, BIN.front - BIN.back, s.x, mid);
    }
    k.box(CASH, 0, -0.08, 0.66, 0.9, 1.1, plank).box(CASH, 0.9, -0.08, 0.7, 0.04, 1.16, gray); wall(x, z, yaw, 0.7, BIN.front - BIN.back, CASH, (BIN.front + BIN.back) / 2);
    k.box(CASH, 0.94, 0.1, 0.3, 0.16, 0.2, green).box(CASH, 1.1, 0.1, 0.32, 0.03, 0.22, green).box(CASH, 1.131, 0.1, 0.12, 0.004, 0.02, black);
    // the kitchen table, past the end; the grill beside it is drawn with the food
    const t = at(KITCHEN.x + BOARD, KITCHEN.z, yaw);
    for (const i of [-0.68, 0.68]) for (const j of [-0.3, 0.3]) t.post(i, -0.3, j, 0.08, 1.16, gray);
    for (let i = 0; i < 4; i++) t.box(0, 0.86, -0.285 + i * 0.19, 1.6, 0.045, 0.18, plank);
    t.box(0, 0.3, 0, 1.4, 0.04, 0.6, gray);
    wall(KITCHEN.x, KITCHEN.z, yaw, 3.1, 0.9); wall(KITCHEN.x + POT, KITCHEN.z, yaw, 0.7, 0.7);
  }

  // ---------- the butcher shop ----------
  {
    // a shop of its own: red boards on a stone foot, a tin roof, boarded inside, an open doorway, a window on the highway and a porch. A rail for animals, a cutting table and a cooler inside, hide racks outside. Where each stands is in farm/stand.ts.
    const { x, z } = SHOP, y = ground(x, z), k = at(x, z, 0, y + FLOOR), { x0, x1, back: B, front: F, tall: T } = SHOP_WALLS, D = SHOP_DOOR, G = SHOP_GLASS, white = paint(0.8, 0.81, 0.79, 0.45), cream = paint(0.78, 0.74, 0.64, 0.7), lining: Look = { layer: 'planks', tint: [1.05, 0.92, 0.72] }, red: Look = { layer: 'red' }, block: Look = { layer: 'planks', tint: [1.05, 0.95, 0.78] };
    const wide = x1 - x0, cx = (x0 + x1) / 2, mid = (B + F) / 2, deep = F - B, porch = F + 1.7;
    k.box(cx, -0.5, (B + porch) / 2, wide + 0.3, 0.5, porch - B + 0.2, concrete); decks.push({ x: x + cx, z: z + (B + porch) / 2, yaw: 0, half: [wide / 2 + 0.15, (porch - B) / 2 + 0.1], y: y + FLOOR });
    // walls: red outside, bare boards inside, stone round the foot
    const side = (px: number, pz: number, w: number, d: number, y0 = 0, y1 = T) => { const alongX = w > d, s = alongX ? Math.sign(pz - mid) : Math.sign(px - cx); k.box(px, y0, pz, w, y1 - y0, d, red); if (alongX) k.box(px, y0, pz - s * (d / 2 + 0.008), w, y1 - y0, 0.014, lining); else k.box(px - s * (w / 2 + 0.008), y0, pz, 0.014, y1 - y0, d, lining); if (!y0) { if (alongX) k.box(px, -0.02, pz + s * (d / 2 + 0.03), w + 0.04, 0.5, 0.06, stone); else k.box(px + s * (w / 2 + 0.03), -0.02, pz, 0.06, 0.5, d + 0.04, stone); } };
    side(cx, B, wide, 0.12); side(x0, mid, 0.12, deep); side(x1, mid, 0.12, deep); wall(x, z, 0, wide + 0.12, 0.16, cx, B); for (const e of [x0, x1]) wall(x, z, 0, 0.16, deep, e, mid);
    const front = (a: number, b: number, y0 = 0, y1 = T) => side((a + b) / 2, F, b - a, 0.12, y0, y1);
    front(x0, D.x0); front(D.x1, G.x0); front(G.x1, x1); front(D.x0, D.x1, D.tall); front(G.x0, G.x1, 0, G.y0); front(G.x0, G.x1, G.y1);
    wall(x, z, 0, D.x0 - x0, 0.16, (x0 + D.x0) / 2, F); wall(x, z, 0, x1 - D.x1, 0.16, (x1 + D.x1) / 2, F);
    for (const e of [x0, x1]) for (const g of [B, F]) k.box(e, 0, g, 0.18, T, 0.18, cream);
    // trim round the doorway and the window, the window's bars, and the door folded back against the wall
    for (const e of [D.x0, D.x1]) k.box(e, 0, F, 0.12, D.tall + 0.1, 0.2, cream); k.box((D.x0 + D.x1) / 2, D.tall, F, D.x1 - D.x0 + 0.24, 0.14, 0.2, cream);
    for (const e of [G.x0, G.x1, (G.x0 + G.x1) / 2]) k.box(e, G.y0, F, 0.08, G.y1 - G.y0, 0.18, cream); for (const h of [G.y0 - 0.06, G.y1]) k.box((G.x0 + G.x1) / 2, h, F, G.x1 - G.x0 + 0.2, 0.09, 0.24, cream);
    k.box((x0 + D.x0) / 2 - 0.02, 0.04, F + 0.1, 1.05, D.tall - 0.1, 0.05, { layer: 'planks', tint: [0.5, 0.4, 0.3] });
    k.gable(cx, T, mid, wide, deep, 1.35, 0.35, tin, red).box(cx, T - 0.04, mid, wide - 0.12, 0.03, deep - 0.12, lining);
    // the porch: a tin roof on posts, and the big sign over it
    for (const e of [x0 + 0.1, D.x1 + 0.45, x1 - 0.1]) { k.post(e, 0, porch - 0.15, 0.13, 2.5, cream); wall(x, z, 0, 0.16, 0.16, e, porch - 0.15); }
    k.box(cx, 2.44, porch - 0.15, wide, 0.14, 0.12, cream).beam([cx, 2.88, F], [cx, 2.6, porch + 0.15], wide + 0.5, 0.05, tin);
    sign('BUTCHER SHOP', x + cx, y + FLOOR + 3.3, z + F + 0.5, 0, 3.6, 0.66);
    k.drum([1.6, 0, F + 0.75], [1.6, 0.75, F + 0.75], 0.3, 14, plank, 0.3, gray); solids.push({ x: x + 1.6, z: z + F + 0.75, yaw: 0, solid: { round: 0.3 } });
    // the rail
    for (const e of [-1, 1]) k.post(RAIL.x + e * (RAIL.wide / 2 + 0.05), 0, RAIL.z, 0.07, RAIL.tall + 0.08, steel);
    k.drum([RAIL.x - RAIL.wide / 2 - 0.12, RAIL.tall, RAIL.z], [RAIL.x + RAIL.wide / 2 + 0.12, RAIL.tall, RAIL.z], 0.025, 8, steel);
    for (let i = -2; i <= 2; i++) k.beam([RAIL.x + i * 0.36, RAIL.tall, RAIL.z], [RAIL.x + i * 0.36, RAIL.tall - 0.11, RAIL.z], 0.012, 0.012, steel);
    // the table: a thick block on legs, with a shelf under it
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.post(TABLE.x + i * (TABLE.wide / 2 - 0.09), 0, TABLE.z + j * (TABLE.deep / 2 - 0.09), 0.1, TABLE.tall - 0.1, gray);
    k.box(TABLE.x, TABLE.tall - 0.1, TABLE.z, TABLE.wide, 0.1, TABLE.deep, block).box(TABLE.x, 0.28, TABLE.z, TABLE.wide - 0.2, 0.04, TABLE.deep - 0.2, gray); wall(x, z, 0, TABLE.wide, TABLE.deep, TABLE.x, TABLE.z);
    // the cooler, open at the top, and its sign
    k.box(COOLER.x, 0, COOLER.z, COOLER.wide, COOLER.tall - 0.24, COOLER.deep, white).box(COOLER.x, 0.03, COOLER.z + COOLER.deep / 2 + 0.003, COOLER.wide - 0.1, 0.1, 0.01, black);
    for (const e of [-1, 1]) k.box(COOLER.x + e * (COOLER.wide / 2 - 0.03), COOLER.tall - 0.24, COOLER.z, 0.06, 0.24, COOLER.deep, white).box(COOLER.x, COOLER.tall - 0.24, COOLER.z + e * (COOLER.deep / 2 - 0.03), COOLER.wide, 0.24, 0.06, white);
    wall(x, z, 0, COOLER.wide, COOLER.deep, COOLER.x, COOLER.z);
    sign('CUTS', x + COOLER.x, y + FLOOR + 1.75, z + B + 0.09, 0, 0.95, 0.24, 'paint'); sign('HANG HERE', x + RAIL.x, y + FLOOR + RAIL.tall + 0.15, z + RAIL.z + 0.04, 0, 1.1, 0.24, 'paint');
    // a crate for bones and a tub for fat
    k.box(-2.45, 0, -0.7, 0.62, 0.05, 0.5, plank); for (const e of [-1, 1]) k.box(-2.45 + e * 0.3, 0, -0.7, 0.03, 0.36, 0.5, plank).box(-2.45, 0, -0.7 + e * 0.24, 0.62, 0.36, 0.03, plank);
    k.drum([-2.45, 0, -0.05], [-2.45, 0.05, -0.05], 0.21, 16, steel); wall(x, z, 0, 0.65, 1.2, -2.45, -0.4);
    for (const r of RACKS) wall(x, z, 0, 2.15, 0.9, r.x, r.z);
  }

  // ---------- the smokehouse ----------
  {
    // a building of its own: the smoke room in the middle with its vent, a store room on one side and a roofed yard for the fire and the wood on the other. The doors, what hangs inside and the smoke are drawn in farm/smokeView.ts. Where each part stands is in farm/stand.ts.
    const { x, z } = SMOKE, y = ground(x, z), k = at(x, z, 0, y), { half: W, front: F, back: B, tall: T, door: D, high: H } = SHED, mid = (F + B) / 2, deep = F - B, side: Look = { layer: 'planks', tint: [0.62, 0.52, 0.42] }, soot = paint(0.05, 0.042, 0.036, 0.95);
    k.box(0, -0.4, mid, W * 2 + 0.24, 0.5, deep + 0.24, stone).box(0, 0.1, mid, W * 2 - 0.1, 0.02, deep - 0.1, soot);
    k.box(0, 0.1, B, W * 2, T - 0.1, 0.06, side); for (const e of [-1, 1]) k.box(e * W, 0.1, mid, 0.06, T - 0.1, deep, side).box(e * (D + W) / 2, 0.1, F, W - D, T - 0.1, 0.06, side);
    k.box(0, H, F, D * 2, T - H, 0.06, side);
    // smoked black inside
    k.box(0, 0.12, B + 0.04, W * 2 - 0.08, T - 0.14, 0.01, soot); for (const e of [-1, 1]) k.box(e * (W - 0.04), 0.12, mid, 0.01, T - 0.14, deep - 0.08, soot); k.box(0, T - 0.03, mid, W * 2 - 0.08, 0.01, deep - 0.08, soot);
    for (const i of [-W, W]) for (const j of [F, B]) k.post(i, 0, j, 0.14, T, gray);
    for (const e of [-1, 1]) k.post(e * (D + 0.05), 0.1, F + 0.03, 0.09, H - 0.02, gray); k.box(0, H, F + 0.04, D * 2 + 0.2, 0.1, 0.07, gray);
    k.gable(0, T, mid, W * 2, deep, 0.62, 0.26, tin, side, true);
    // the vent on the ridge, where the smoke comes out
    k.box(0, T + 0.5, mid, 0.42, 0.34, 0.5, side).box(0, T + 0.62, mid, 0.44, 0.1, 0.4, black).gable(0, T + 0.84, mid, 0.42, 0.5, 0.16, 0.1, tin, side, true);
    wall(x, z, 0, W * 2 + 0.2, deep + 0.2, 0, mid);
    sign('SMOKEHOUSE', x, y + T + 0.18, z + F + 0.34, 0, 2.3, 0.44);
    // the firebox: stone, open at the front, with a pipe into the shed
    const { x: f, z: g, wide, deep: d, tall } = FIRE;
    for (const e of [-1, 1]) k.box(f + e * (wide / 2 - 0.08), -0.3, g, 0.16, tall + 0.3, d, stone); k.box(f, -0.3, g - d / 2 + 0.08, wide, tall + 0.3, 0.16, stone).box(f, -0.3, g, wide, 0.42, d, stone).box(f, tall, g, wide + 0.08, 0.1, d + 0.08, concrete).box(f, tall - 0.14, g + d / 2 - 0.08, wide, 0.14, 0.16, stone);
    for (const e of [-1, 1]) k.box(f + e * (wide / 2 - 0.165), 0.12, g, 0.01, tall - 0.12, d - 0.1, soot);
    k.drum([W, 0.62, g - 0.1], [f - wide / 2 + 0.05, 0.62, g - 0.1], 0.11, 12, black); wall(x, z, 0, wide + 0.1, d + 0.1, f, g);
    // the store room: boarded, with a shut door and a small window
    {
      const R = STORE_ROOM, w = R.x1 - R.x0, d = R.front - R.back, m = (R.x0 + R.x1) / 2, n = (R.front + R.back) / 2;
      k.box(m, -0.4, n, w + 0.2, 0.52, d + 0.2, stone).box(m, 0.1, n, w, R.tall - 0.1, d, side); for (const e of [R.x0, R.x1]) for (const g of [R.front, R.back]) k.post(e, 0.1, g, 0.15, R.tall - 0.1, gray);
      k.box(m + 0.7, 0.12, R.front + 0.03, 1, 2.05, 0.06, dark).box(m + 1.08, 1.05, R.front + 0.08, 0.05, 0.16, 0.05, black); for (const e of [0.16, 1.24]) k.box(m + e, 0.1, R.front + 0.04, 0.09, 2.15, 0.08, gray); k.box(m + 0.7, 2.2, R.front + 0.04, 1.2, 0.1, 0.09, gray);
      k.box(m - 0.75, 1.15, R.front + 0.02, 0.8, 0.75, 0.04, black); for (const h of [1.1, 1.88]) k.box(m - 0.75, h, R.front + 0.05, 0.96, 0.08, 0.08, gray); for (const e of [-1.19, -0.75, -0.31]) k.box(m + e, 1.12, R.front + 0.05, 0.06, 0.8, 0.06, gray);
      wall(x, z, 0, w + 0.1, d + 0.1, m, n);
      k.gable(m - 0.1, R.tall, n, w + 0.1, d, 0.95, 0.25, tin, side);
    }
    // the roofed yard: a back and an end wall, posts at the front, and a tin roof that lets the heat out
    {
      const R = WOOD_YARD, w = R.x1 - R.x0, m = (R.x0 + R.x1) / 2;
      k.box(m, 0, R.back, w, R.tall - 0.1, 0.06, side).box(R.x1, 0, (R.back - 1.2) / 2, 0.06, R.tall - 0.05, -1.2 - R.back, side); wall(x, z, 0, w, 0.14, m, R.back); wall(x, z, 0, 0.14, -1.2 - R.back, R.x1, (R.back - 1.2) / 2);
      for (const e of [R.x0 + 0.08, R.x1]) { k.post(e, -0.3, R.front, 0.14, 3.2, gray); wall(x, z, 0, 0.16, 0.16, e, R.front); } k.post(R.x1, -0.3, R.back, 0.14, R.tall + 0.3, gray).box(m, 2.76, R.front, w + 0.1, 0.16, 0.1, gray);
      k.beam([m + 0.1, R.tall + 0.02, R.back - 0.3], [m + 0.1, 2.96, R.front + 0.35], w + 0.1, 0.05, tin); for (let i = 0; i < 5; i++) k.beam([R.x0 + 0.2 + (i * (w - 0.25)) / 4, R.tall - 0.08, R.back], [R.x0 + 0.2 + (i * (w - 0.25)) / 4, 2.86, R.front], 0.07, 0.12, gray);
    }
    // the woodpile's rack, and the chopping block
    for (const e of [-1, 1]) k.post(PILE.x + e * PILE.wide / 2, -0.3, PILE.z, 0.09, 1.55, gray); k.box(PILE.x, 0.1, PILE.z, PILE.wide, 0.06, 0.12, gray); wall(x, z, 0, PILE.wide + 0.1, PILE.deep, PILE.x, PILE.z);
    k.drum([BLOCK.x, -0.1, BLOCK.z], [BLOCK.x, BLOCK.tall, BLOCK.z], BLOCK.round, 14, { layer: 'wood', tint: [0.42, 0.33, 0.25] }, BLOCK.round * 0.94, { layer: 'planks', tint: [1.1, 0.95, 0.72] }); solids.push({ x, z, yaw: 0, solid: { box: [BLOCK.x - 0.27, BLOCK.z - 0.27, BLOCK.x + 0.27, BLOCK.z + 0.27] } });
  }

  // ---------- hunting ----------
  /** A box blind on stilts, its window to the front. */
  const stand = (x: number, z: number, yaw: number, high: number) => {
    const y = footing(x, z, yaw, 2.4, 2.4), k = at(x, z, yaw, y), green: Look = { layer: 'planks', tint: [0.42, 0.45, 0.3] };
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.beam([i * 1.2, -0.4, j * 1.2], [i * 0.85, high, j * 0.85], 0.13, 0.13, gray);
    for (const s of [-1, 1]) k.beam([-1.13, 0.6, s * 1.13], [0.92, high - 0.4, s * 0.92], 0.05, 0.1, gray).beam([s * 1.13, 0.6, -1.13], [s * 0.92, high - 0.4, 0.92], 0.05, 0.1, gray);
    k.box(0, high, 0, 2, 0.09, 2, gray).box(-0.95, high, 0, 0.05, 1.95, 1.9, green).box(0.95, high, 0, 0.05, 1.95, 1.9, green);
    k.box(0, high, 0.95, 1.9, 0.95, 0.05, green).box(0, high + 1.5, 0.95, 1.9, 0.45, 0.05, green).box(-0.68, high, -0.95, 0.54, 1.95, 0.05, green).box(0.68, high, -0.95, 0.54, 1.95, 0.05, green).box(0, high + 0.95, 0.9, 1.7, 0.55, 0.02, black);
    k.beam([-1.2, high + 1.98, 0], [1.2, high + 2.12, 0], 2.4, 0.05, tin);
    for (const s of [-0.24, 0.24]) k.beam([s, -0.2, -2.3], [s, high + 0.1, -1.02], 0.07, 0.07, gray);
    for (let h = 0.3; h < high; h += 0.34) { const t = (h + 0.2) / (high + 0.3); k.box(0, h, -2.3 + 1.28 * t, 0.5, 0.05, 0.05, gray); }
    wall(x, z, yaw, 2.6, 2.6);
  };
  stand(150, -544, 2.6, 3.8); stand(470, -520, -0.5, 4.2); stand(690, -500, 0.4, 3.8); stand(228, -217.5, Math.PI, 3.6); stand(-296, -390, 0.3, 3.4);
  // a boardwalk out over the marsh to a duck blind
  {
    const z = 252, x0 = 74, x1 = 172, y = 1.95;
    for (let x = x0; x < x1; x += 0.21) at(x, z, 0, y).box(0, -0.05, 0, 0.18, 0.05, 1.5 + Math.sin(x * 9) * 0.05, gray);
    for (let x = x0; x < x1; x += 4) { const k = at(x, z, 0, y); for (const s of [-0.6, 0.6]) k.beam([0, -0.15, s], [4, -0.15, s], 0.08, 0.18, dark).post(0, -1.7, s, 0.12, 1.6, dark); }
    decks.push({ x: (x0 + x1) / 2, z, yaw: 0, half: [(x1 - x0) / 2, 0.75], y });
    const cx = x1 + 1.6, k = at(cx, z, 0, y), reed: Look = { layer: 'bale', tint: [0.42, 0.4, 0.33] };
    k.box(0, -0.05, 0, 3.2, 0.06, 4.4, gray).box(1.6, 0, 0, 0.12, 1.15, 4.4, reed).box(0, 0, 2.2, 3.2, 1.15, 0.12, reed).box(0, 0, -2.2, 3.2, 1.15, 0.12, reed).box(-1.6, 0, 1.55, 0.12, 1.9, 1.3, reed).box(-1.6, 0, -1.55, 0.12, 1.9, 1.3, reed);
    for (const i of [-1.55, 1.55]) for (const j of [-2.1, 2.1]) k.post(i, -1.9, j, 0.12, 4, dark);
    k.beam([-1.8, 2.05, 0], [0.3, 2.25, 0], 4.8, 0.09, reed).box(0.95, 0.42, 0, 0.35, 0.05, 3.6, gray);
    decks.push({ x: cx, z, yaw: 0, half: [1.6, 2.2], y });
    wall(cx, z, 0, 0.12, 4.4, 1.6); wall(cx, z, 0, 3.2, 0.12, 0, 2.2); wall(cx, z, 0, 3.2, 0.12, 0, -2.2); wall(cx, z, 0, 0.12, 1.3, -1.6, 1.55); wall(cx, z, 0, 0.12, 1.3, -1.6, -1.55);
  }
  const table = (x: number, z: number, yaw: number) => {
    const k = at(x, z, yaw);
    k.box(0, 0.7, 0, 1.8, 0.05, 0.75, gray);
    for (const s of [-1, 1]) k.box(0, 0.42, s * 0.68, 1.8, 0.05, 0.26, gray).beam([s * 0.65, 0, -0.75], [s * 0.65, 0.72, 0.25], 0.05, 0.1, gray).beam([s * 0.65, 0, 0.75], [s * 0.65, 0.72, -0.25], 0.05, 0.1, gray).box(s * 0.65, 0.35, 0, 0.05, 0.08, 1.5, gray);
    wall(x, z, yaw, 1.8, 1.6);
  };
  const fire = (x: number, z: number) => {
    const k = at(x, z);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; k.box(Math.cos(a) * 0.72, -0.05, Math.sin(a) * 0.72, 0.36, 0.27, 0.3, stone); }
    k.beam([-0.4, 0.12, -0.2], [0.4, 0.18, 0.2], 0.13, 0.13, black).beam([-0.3, 0.2, 0.3], [0.35, 0.12, -0.3], 0.12, 0.12, black);
  };
  /** Cordwood under a little roof. */
  const wood = (x: number, z: number, yaw: number) => {
    const k = at(x, z, yaw);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 12; i++) k.drum([-1.45 + i * 0.26 + (r % 2) * 0.12, 0.16 + r * 0.22, -0.42], [-1.45 + i * 0.26 + (r % 2) * 0.12, 0.16 + r * 0.22, 0.42], 0.12, 6, { layer: 'log', tint: [0.75, 0.68, 0.6] });
    for (const i of [-1.65, 1.65]) k.post(i, 0, 0.5, 0.1, 1.75, gray).post(i, 0, -0.5, 0.1, 1.45, gray);
    k.beam([0, 1.8, 0.75], [0, 1.45, -0.75], 3.7, 0.05, tin); wall(x, z, yaw, 3.4, 1.1);
  };
  table(346, -489, 0.3); fire(343, -483.5); wood(325.5, -494, Math.PI / 2); table(-381, -476, 0.4); fire(-384, -479.5); wood(-399.5, -472, Math.PI / 2); table(-114, 92, 0.1); table(-110, 96, -0.2);
  { const x = 341, z = -473; at(x, z).post(-1.5, -0.2, 0, 0.2, 2.8, dark).post(1.5, -0.2, 0, 0.2, 2.8, dark).beam([-1.9, 2.6, 0], [1.9, 2.6, 0], 0.2, 0.2, dark); sign('HUNTING CAMP', x, ground(x, z) + 2.1, z + 0.02, 0, 2.6, 0.6); wall(x, z, 0, 0.2, 0.2, -1.5); wall(x, z, 0, 0.2, 0.2, 1.5); }

  // ---------- the depot, boarded up ----------
  {
    const x = -181, z = 52, y = footing(x, z, 0, 20, 7), k = at(x, z, 0, y), side: Look = { layer: 'siding', tint: [0.62, 0.47, 0.25] }, trim: Look = { layer: 'trim', tint: [0.36, 0.2, 0.13] };
    k.box(0, -0.5, 0, 20.3, 1.05, 7.3, stone).box(0, 0.5, 3.45, 20, 3.5, 0.12, side).box(0, 0.5, -3.45, 20, 3.5, 0.12, side).box(-9.95, 0.5, 0, 0.12, 3.5, 7, side).box(9.95, 0.5, 0, 0.12, 3.5, 7, side);
    for (const s of [-1, 1]) {
      for (const q of [-9.95, -5, 0, 5, 9.95]) k.box(q, 0.5, s * 3.5, 0.18, 3.5, 0.12, trim);
      for (const q of [-7.5, -2.5, 7.5]) {
        k.box(q, 1.5, s * 3.51, 1.5, 1.8, 0.06, trim).box(q, 1.6, s * 3.54, 1.26, 1.6, 0.05, black);
        for (const [h, t] of [[1.75, 0.05], [2.25, -0.07], [2.75, 0.04]]) k.beam([q - 0.95, h - t, s * 3.6], [q + 0.95, h + t, s * 3.6], 0.04, 0.24, gray);
      }
      k.box(2.5, 0.5, s * 3.51, 1.6, 2.6, 0.08, trim).box(2.5, 0.5, s * 3.56, 1.3, 2.4, 0.05, { layer: 'green' });
      k.beam([1.6, 1.2, s * 3.62], [3.4, 2.5, s * 3.62], 0.04, 0.22, gray).beam([1.6, 2.5, s * 3.66], [3.4, 1.2, s * 3.66], 0.04, 0.22, gray);
      for (const q of [-8.6, -4.3, 0, 4.3, 8.6]) k.beam([q, 2.7, s * 3.5], [q, 3.85, s * 5], 0.1, 0.12, trim);
    }
    k.gable(0, 4, 0, 20, 7, 2.5, 1.9, { layer: 'shingle' }, side);
    k.box(6, 5, 0.6, 0.8, 2.6, 0.8, { layer: 'brick' });
    // the platform, along the track
    k.box(0, -0.4, -9.5, 34, 0.9, 11.6, { layer: 'wood', tint: [0.8, 0.77, 0.73] });
    decks.push({ x, z: z - 9.5, yaw: 0, half: [17, 5.8], y: y + 0.5 }); wall(x, z, 0, 20.4, 7.4);
    for (const s of [-1, 1]) k.box(s * 5, 0.95, -4.4, 2.2, 0.06, 0.5, gray).box(s * 5 - 0.9, 0.5, -4.4, 0.08, 0.45, 0.5, dark).box(s * 5 + 0.9, 0.5, -4.4, 0.08, 0.45, 0.5, dark).box(s * 5, 1.2, -4.15, 2.2, 0.4, 0.05, gray);
    k.box(0, 0.05, 4.2, 4, 0.5, 1.2, concrete); decks.push({ x: x + 0, z: z + 4.2, yaw: 0, half: [2, 0.6], y: y + 0.55 });
    sign('CROSSROADS', x, y + 3.55, z + 3.6, 0, 3.8, 0.55, 'depot'); sign('CROSSROADS', x, y + 3.55, z - 3.6, Math.PI, 3.8, 0.55, 'depot'); sign('CLOSED', x + 2.5, y + 2.75, z + 3.72, 0, 0.9, 0.3);
  }

  // ---------- grain ----------
  const bin = (x: number, z: number, r: number, h: number) => {
    const k = at(x, z), skin: Look = { layer: 'plain', tint: [0.55, 0.57, 0.57], rough: 0.5 };
    k.drum([0, -0.4, 0], [0, 0.25, 0], r + 0.25, 24, concrete);
    for (let i = 0; i < h; i += 1.2) { const c = i % 2.4 < 1.2 ? 1 : 0.92; k.drum([0, 0.25 + i, 0], [0, 0.25 + Math.min(h, i + 1.2), 0], r + (i % 2.4 < 1.2 ? 0.02 : 0), 24, { ...skin, tint: [0.55 * c, 0.57 * c, 0.57 * c] }); }
    k.drum([0, h + 0.2, 0], [0, h + r * 0.55, 0], r + 0.15, 24, skin, 0.4).drum([0, h + r * 0.5, 0], [0, h + r * 0.55 + 0.4, 0], 0.42, 10, steel);
    k.box(0, 0.6, r + 0.02, 0.8, 1.8, 0.08, steel);
    for (const s of [-0.22, 0.22]) k.beam([r * 0.7 + s, 0.4, r * 0.72 + 0.1], [r * 0.7 + s, h, r * 0.72 + 0.1], 0.05, 0.05, steel);
    solids.push({ x, z, yaw: 0, solid: { round: r + 0.25 } });
  };
  bin(-86, 54, 4.6, 9.6); bin(-97, 54, 4.6, 9.6); bin(-108, 54, 4.6, 9.6); bin(664, -46, 3.5, 6.4); bin(664, -36, 3.5, 6.4);
  {
    const x = -70, z = 54, y = footing(x, z, 0, 8, 9), k = at(x, z, 0, y);
    k.box(0, -0.4, 0, 8.4, 0.8, 9.4, concrete).box(0, 0.4, 0, 8, 17, 9, tin).gable(0, 17.4, 0, 8, 9, 2, 0.3, tin, tin, true).box(0, 18.6, 0, 3.6, 5.4, 5, tin).gable(0, 24, 0, 3.6, 5, 1.2, 0.25, tin, tin, true);
    k.box(0, 0.4, 4.55, 4.2, 4.2, 0.1, black).box(0, 4.6, 5.6, 5.4, 0.12, 2.4, tin);
    for (const [bx, h] of [[-16, 12.2], [-27, 12.2], [-38, 12.2]]) k.beam([-1.8, 22, 0], [bx, h, 0], 0.4, 0.4, steel);
    wall(x, z, 0, 8.4, 9.4);
    sign('CROSSROADS CO-OP', x, y + 13.5, z + 4.56, 0, 6.4, 1.3, 'paint'); sign('CROSSROADS CO-OP', x, y + 13.5, z - 4.56, Math.PI, 6.4, 1.3, 'paint');
  }
  // the water tower, seen from everywhere
  {
    const x = -304, z = 57, k = at(x, z), white: Look = { layer: 'plain', tint: [0.68, 0.72, 0.74], rough: 0.55 };
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a + Math.PI / 2), s2 = Math.sin(a + Math.PI / 2);
      k.beam([c * 5.6, -0.4, s * 5.6], [c * 3.5, 18, s * 3.5], 0.36, 0.36, white).box(c * 5.6, -0.4, s * 5.6, 1.3, 0.7, 1.3, concrete);
      for (const [h0, r0, h1, r1] of [[0.6, 5.5, 9, 4.6], [9, 4.6, 17.5, 3.55]]) k.beam([c * r0, h0, s * r0], [c2 * r1, h1, s2 * r1], 0.09, 0.09, white).beam([c2 * r0, h0, s2 * r0], [c * r1, h1, s * r1], 0.09, 0.09, white).beam([c * r1, h1, s * r1], [c2 * r1, h1, s2 * r1], 0.18, 0.18, white);
      const p = world(x, z, 0, c * 5.6, s * 5.6); solids.push({ x: p.x, z: p.z, yaw: 0, solid: { round: 0.7 } });
    }
    k.drum([0, 16.2, 0], [0, 18, 0], 2.2, 20, white, 4.4).drum([0, 18, 0], [0, 23, 0], 4.4, 20, white).drum([0, 23, 0], [0, 25.2, 0], 4.7, 20, { ...white, tint: [0.5, 0.55, 0.58] }, 0.2).drum([0, -0.3, 0], [0, 16.4, 0], 0.5, 10, white);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2, p = (t: number, h: number): [number, number, number] => [Math.cos(t) * 5.1, h, Math.sin(t) * 5.1]; k.beam(p(a, 18), p(b, 18), 0.9, 0.06, white).beam(p(a, 19), p(b, 19), 0.05, 0.05, white).beam(p(a, 18), p(a, 19), 0.05, 0.05, white); }
    for (const yaw of [0, Math.PI]) sign('CROSSROADS', x, ground(x, z) + 20.6, z + Math.cos(yaw) * 4.46, yaw, 5.4, 1.2, 'paint');
  }

  // ---------- the lumber yard, and the shop signs ----------
  for (let i = 0; i < 5; i++) for (const [x, w] of [[-321, 2.4], [-251, 2.4]]) {
    const z = 209 + i * 6.4, y = 0.2, k = at(x, z);
    for (let h = 0; h < 5 + ((i * 7) % 4); h++) for (let b = 0; b < 5; b++) k.box(-w / 2 + 0.24 + b * 0.48, y + h * 0.17, 0, 0.44, 0.12, 4.6 - ((b + h) % 3) * 0.1, { layer: 'wood', tint: i % 2 ? [1, 0.86, 0.62] : [1, 0.93, 0.78] });
    for (const q of [-1.6, 0, 1.6]) k.box(0, 0, q, w, y, 0.14, dark);
    wall(x, z, 0, w, 4.7);
  }
  const shop = (text: string, x: number, z: number, h: number, yaw: number, w = 5, s = 0.9) => sign(text, x, ground(x, z) + h, z, yaw, w, s);
  shop('FEED & SEED', -270, 97 - 8.35, 4.9, Math.PI, 5); shop('LUMBER', -304, 238 - 8.35, 4.9, Math.PI, 4); shop('HARDWARE', -270, 238 - 8.35, 4.9, Math.PI, 4);
  for (const [text, x, z] of [['MILLER FARM', 604.5, 0], ['ORCHARD', 21.5, 478], ['CROSSROADS  POP. 212', 22, 62]] as const) {
    const yaw = text === 'MILLER FARM' ? 0 : text === 'ORCHARD' ? Math.PI / 2 : 0;
    at(x, z, yaw).post(-1, -0.2, -0.06, 0.1, 1.9, gray).post(1, -0.2, -0.06, 0.1, 1.9, gray);
    sign(text, x, ground(x, z) + 1.4, z, yaw, 2.4, 0.62);
  }

  // ---------- the old mill, on the river bend ----------
  {
    const z = 205, s = shore(-500, z, 1, 0) ?? { x: -472, z }, x = s.x - 5.6, y = footing(x, z, 0, 9, 11), k = at(x, z, 0, y), wide = 9, deep = 11;
    k.box(0, -1, 0, wide + 0.4, 3, deep + 0.4, stone).box(0, 2, 0, wide, 5.6, deep, plank).gable(0, 7.6, 0, wide, deep, 3.6, 0.5, { layer: 'shingle' }, plank, true);
    for (const h of [0.5, 3, 5.3]) for (const q of [-3, 0, 3]) k.box(-wide / 2 - (h < 2 ? 0.2 : 0), h, q, 0.12, 1.2, 0.95, { layer: 'trim' }).box(-wide / 2 - (h < 2 ? 0.24 : 0.04), h + 0.1, q, 0.1, 1, 0.75, black);
    k.box(0, 0.1, deep / 2 + 0.2, 1.7, 2.6, 0.12, { layer: 'door' }).box(0, 3, deep / 2, 1.6, 2, 0.12, { layer: 'door' }).beam([0, 9.4, deep / 2], [0, 9.4, deep / 2 + 1.6], 0.2, 0.24, dark);
    const R = 3.5, cy = valley.waterLevelAt(s.x + 2, z), hub = (Number.isFinite(cy) ? cy : 0) + 2.9 - y, wx = wide / 2 + 1.5, n = 16;
    for (const o of [-0.6, 0.6]) for (let i = 0; i < n; i++) {
      const p = (q: number, r: number): [number, number, number] => [wx + o, hub + Math.sin((q / n) * Math.PI * 2) * r, Math.cos((q / n) * Math.PI * 2) * r];
      k.beam(p(i, R), p(i + 1, R), 0.08, 0.34, dark, [1, 0, 0]);
      if (i % 2 === 0) k.beam(p(i, 0.2), p(i, R), 0.1, 0.14, dark, [1, 0, 0]);
    }
    for (let i = 0; i < n; i++) if (i !== 5 && i !== 11) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); k.beam([wx, hub + q * (R - 0.55), c * (R - 0.55)], [wx, hub + q * (R + 0.12), c * (R + 0.12)], 1.2, 0.05, gray, [-0, -c, q]); }
    k.drum([wide / 2 - 0.4, hub, 0], [wx + 1, hub, 0], 0.17, 10, dark);
    wall(x, z, 0, wide + 0.4, deep + 0.4); sign('OLD MILL', x, y + 6.6, z + deep / 2 + 0.07, 0, 2.6, 0.6);
  }
  return { kits, solids, decks, signs };
}

/** Height of the highest deck under (x, z), or -Infinity. */
export function deckAt(decks: readonly Deck[], x: number, z: number): number {
  let y = -Infinity;
  for (const d of decks) {
    const dx = x - d.x, dz = z - d.z;
    if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue;
    const c = Math.cos(d.yaw), s = Math.sin(d.yaw);
    if (Math.abs(dx * c - dz * s) <= d.half[0] && Math.abs(dx * s + dz * c) <= d.half[1] && d.y > y) y = d.y;
  }
  return y;
}
