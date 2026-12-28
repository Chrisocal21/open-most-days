/** A small room somebody lives in: how it is laid out, the door that opens, and what you bump into. Nothing about how it looks (roomView.ts). The bunkhouse uses it first; the cabins can use the same one. */
import { pushOutOf, toWorld, type Building } from '../world/farmyard';

type Rect = { x: number; z: number; wide: number; deep: number; tall: number };
type Solid = Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>;
export type Window = { side: 'front' | 'back'; x: number; low: number; wide: number; tall: number };
/** In the metres of the building it is in, heights from the room's own floor. `left` to `front` are the outside of its walls. */
export type Room = {
  frame: { x: number; z: number; yaw: number }; left: number; right: number; back: number; front: number; /** How thick its walls are. */ wall: number; tall: number;
  /** Hinged on its left, seen from outside, and swings in. */ door: { x: number; wide: number; tall: number }; windows: Window[];
  bed: Rect; stand: Rect; dresser: Rect; table: Rect; chair: Rect; lamp: { x: number; y: number; z: number }; /** On the wall by the door. */ light: { x: number; y: number };
};
/** The furniture goes where it fits from the corners: the bed along the left wall, the dresser along the right, and the table under the front window. */
export function layRoom(at: Pick<Room, 'frame' | 'left' | 'right' | 'back' | 'front' | 'wall' | 'tall' | 'door' | 'windows'>): Room {
  const { left, right, back, front, wall: t, door } = at, l = left + t, r = right - t, b = back + t, f = front - t, table = at.windows.find((w) => w.side === 'front')?.x ?? r - 0.7;
  return { ...at, bed: { x: l + 0.52, z: b + 1.05, wide: 1, deep: 2.04, tall: 0.55 }, stand: { x: l + 1.32, z: b + 0.25, wide: 0.44, deep: 0.4, tall: 0.56 }, dresser: { x: r - 0.25, z: b + 1.75, wide: 0.46, deep: 1.1, tall: 0.92 },
    table: { x: table, z: f - 0.36, wide: 1.05, deep: 0.6, tall: 0.74 }, chair: { x: table, z: f - 0.92, wide: 0.42, deep: 0.42, tall: 0.45 }, lamp: { x: (l + r) / 2, y: at.tall - 0.42, z: (b + f) / 2 - 0.2 }, light: { x: door.x + door.wide / 2 + 0.26, y: 1.22 } };
}
const box = (m: Room, ...b: [number, number, number, number]): Solid => ({ ...m.frame, solid: { box: b } }), around = (m: Room, q: Rect) => box(m, q.x - q.wide / 2, q.z - q.deep / 2, q.x + q.wide / 2, q.z + q.deep / 2);
/** Its walls, with a gap where the door is, and its furniture. Not its right wall, which is the rest of the building. */
export const roomWalls = (m: Room): Solid[] => {
  const { left, right, back, front, wall: t, door: d } = m;
  return [box(m, left, back, left + t, front), box(m, left, back, right, back + t), box(m, left, front - t, d.x - d.wide / 2, front), box(m, d.x + d.wide / 2, front - t, right, front), ...[m.bed, m.stand, m.dresser, m.table, m.chair].map((q) => around(m, q))];
};

/** Seconds the door takes to swing. */
export const SWING = 0.55;
export type Door = { /** What you asked of it. */ open: boolean; /** How far it is, 0 shut to 1 open. */ k: number };
export const shutDoor = (): Door => ({ open: false, k: 0 });
export function swing(d: Door, dt: number): void { d.k = d.open ? Math.min(1, d.k + dt / SWING) : Math.max(0, d.k - dt / SWING); }
/** Where the open door stands. The gap behind it is too narrow to stand in, so it counts as solid too. */
export const openLeaf = (m: Room): Rect => { const x0 = m.left + m.wall, x1 = m.door.x - m.door.wide / 2 + 0.05; return { x: (x0 + x1) / 2, z: m.front - m.wall - m.door.wide / 2, wide: x1 - x0, deep: m.door.wide, tall: m.door.tall }; };
/** What the door itself blocks: the way in until it is half open, and its own place by the wall after. */
export const doorSolid = (m: Room, d: Door): Solid => { const { x, wide } = m.door; return d.k < 0.5 ? box(m, x - wide / 2, m.front - m.wall, x + wide / 2, m.front) : around(m, openLeaf(m)); };
/** The spot in the building's own metres. */
export const inFrame = (m: Room, x: number, z: number) => { const dx = x - m.frame.x, dz = z - m.frame.z, c = Math.cos(m.frame.yaw), s = Math.sin(m.frame.yaw); return { x: dx * c - dz * s, z: dx * s + dz * c }; };
/** Somebody this wide stands in the doorway, so it cannot shut. */
export const inDoorway = (m: Room, x: number, z: number, r = 0.35) => { const p = inFrame(m, x, z), { door } = m; return Math.abs(p.x - door.x) < door.wide / 2 + r && p.z > m.front - m.wall - r && p.z < m.front + r; };
/** Between its walls. */
export const inRoom = (m: Room, x: number, z: number) => { const p = inFrame(m, x, z); return p.x > m.left && p.x < m.right && p.z > m.back && p.z < m.front; };
/** Out of every one of these at once, so that a corner holds you too. Null if you are in none. */
export function pushOutOfAll(walls: Solid[], x: number, z: number, r: number): { x: number; z: number } | null {
  let at = { x, z }, moved = false;
  for (let pass = 0; pass < 4; pass++) {
    let hit = false;
    for (const w of walls) { const p = pushOutOf(w, at.x, at.z, r); if (p && Math.hypot(p.x - at.x, p.z - at.z) > 1e-6) { at = p; hit = moved = true; } }
    if (!hit) break;
  }
  return moved ? at : null;
}
export const roomSpot = (m: Room, x: number, z: number) => toWorld(m.frame, x, z);
