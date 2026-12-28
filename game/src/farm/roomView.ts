/** Draws a room somebody lives in: what is inside its walls, the door that swings, its windows and its lamp. No rules in here (room.ts). */
import { BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, type Object3D } from 'three/webgpu';
import type { Buildings } from '../world/buildings';
import { Kit, type Look } from '../world/kit';
import { createSigns } from '../world/signs';
import { roomSpot, type Door, type Room } from './room';

type Hole = { x: number; low: number; wide: number; tall: number };
const trim: Look = { layer: 'trim' }, green: Look = { layer: 'plain', tint: [0.12, 0.2, 0.15], rough: 0.7 }, brass: Look = { layer: 'plain', tint: [0.6, 0.5, 0.25], rough: 0.4 };
const plaster: Look = { layer: 'plain', tint: [0.6, 0.54, 0.42], rough: 0.96 }, board: Look = { layer: 'planks', tint: [0.9, 0.84, 0.72] }, floor: Look = { layer: 'planks', tint: [0.72, 0.56, 0.42] }, ceiling: Look = { layer: 'plain', tint: [0.8, 0.77, 0.7], rough: 0.96 }, pine: Look = { layer: 'wood', tint: [0.86, 0.62, 0.42] }, dark: Look = { layer: 'wood', tint: [0.5, 0.34, 0.24] };
const plain = (r: number, g: number, b: number, rough = 0.95): Look => ({ layer: 'plain', tint: [r, g, b], rough });

/** The windows and the door of a room, as gaps in the wall on one side, heights from the room's floor. */
export const holesOf = (m: Room, side: 'front' | 'back'): Hole[] => [...m.windows.filter((w) => w.side === side), ...(side === 'front' ? [{ ...m.door, low: 0 }] : [])];
/** A flat wall that looks out along z (`way` 1) or in against it (-1), with gaps in it. All cut from one board, so the siding lines up across the pieces. */
export function wallWithHoles(k: Kit, z: number, way: 1 | -1, [x0, x1]: [number, number], [y0, y1]: [number, number], holes: Hole[], look: Look): void {
  const cuts = (a: number, b: number, at: number[]) => [a, ...at.filter((v) => v > a && v < b), b].sort((p, q) => p - q);
  const xs = cuts(x0, x1, holes.flatMap((h) => [h.x - h.wide / 2, h.x + h.wide / 2])), ys = cuts(y0, y1, holes.flatMap((h) => [h.low, h.low + h.tall])), from: [number, number, number] = [way > 0 ? x0 : x1, y0, z];
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const a = xs[i - 1], b = xs[i], c = ys[j - 1], d = ys[j], mx = (a + b) / 2, my = (c + d) / 2;
    if (b - a < 1e-6 || d - c < 1e-6 || holes.some((h) => Math.abs(mx - h.x) < h.wide / 2 && my > h.low && my < h.low + h.tall)) continue;
    const [p, q] = way > 0 ? [a, b] : [b, a];
    k.face([[p, c, z], [q, c, z], [q, d, z], [p, d, z]], look, from);
  }
}
/** Trim all round a gap, inside and out, over the edges of the wall. */
function casing(k: Kit, h: Hole, z: number, thick: number, sill: boolean) {
  const t = 0.1, d = thick + 0.09, w = h.wide / 2;
  for (const e of [-1, 1]) k.box(h.x + e * (w + t / 2 - 0.02), h.low, z, t, h.tall, d, trim);
  k.box(h.x, h.low + h.tall - 0.02, z, h.wide + 2 * t - 0.04, t, d, trim);
  if (sill) k.box(h.x, h.low - t + 0.02, z, h.wide + 2 * t, t, d + 0.06, trim);
}
function inside(k: Kit, m: Room) {
  const { left, right, back, front, wall: t, tall: H, bed, stand, dresser, table, chair, lamp, light, door } = m, l = left + t, r = right - t, b = back + t, f = front - t, low = 0.92;
  // floor, ceiling and walls: boards up to the waist, then plaster
  k.face([[l, 0.01, front], [r, 0.01, front], [r, 0.01, b], [l, 0.01, b]], floor).face([[l, H, b], [r, H, b], [r, H, f], [l, H, f]], ceiling);
  for (const [y, look] of [[[0, low], board], [[low, H], plaster]] as [[number, number], Look][]) {
    wallWithHoles(k, f, -1, [l, r], y, holesOf(m, 'front'), look); wallWithHoles(k, b, 1, [l, r], y, holesOf(m, 'back'), look);
    k.face([[l, y[0], f], [l, y[0], b], [l, y[1], b], [l, y[1], f]], look).face([[r, y[0], b], [r, y[0], f], [r, y[1], f], [r, y[1], b]], look);
  }
  k.box(l + 0.015, low - 0.03, (b + f) / 2, 0.03, 0.06, f - b, trim).box(r - 0.015, low - 0.03, (b + f) / 2, 0.03, 0.06, f - b, trim).box(l + 0.01, 0, (b + f) / 2, 0.02, 0.1, f - b, trim).box(r - 0.01, 0, (b + f) / 2, 0.02, 0.1, f - b, trim).box((l + r) / 2, 0, b + 0.01, r - l, 0.1, 0.02, trim);
  casing(k, { ...door, low: 0 }, front - t / 2, t, false); k.box(door.x, 0, front - t / 2, door.wide, 0.025, t + 0.06, pine);
  for (const w of m.windows) { const z = w.side === 'front' ? front - t / 2 : back + t / 2; casing(k, w, z, t, true); k.box(w.x, w.low, z, 0.04, w.tall, 0.04, trim).box(w.x, w.low + w.tall / 2 - 0.02, z, w.wide, 0.04, 0.04, trim); }
  for (const w of m.windows) { // curtains, pulled back, on a rod
    const e = w.side === 'front' ? -1 : 1, z = (w.side === 'front' ? f : b) + e * 0.09, cloth = plain(0.42, 0.2, 0.15);
    k.box(w.x, w.low + w.tall + 0.1, z, w.wide + 0.44, 0.025, 0.025, brass);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(w.x + s * (w.wide / 2 + 0.17 - i * 0.075), w.low - 0.12, z + (i % 2 ? 0.012 : -0.012), 0.072, w.tall + 0.23, 0.03, i % 2 ? cloth : plain(0.36, 0.17, 0.13));
  }
  { // the bed: a pine frame, a mattress, a quilt in patches and a pillow
    const { x, z, wide: w, deep: d } = bed, z0 = z - d / 2, z1 = z + d / 2;
    k.box(x, 0, z0 + 0.03, w, 1.05, 0.06, pine).box(x, 0, z1 - 0.03, w, 0.62, 0.06, pine); for (const e of [-1, 1]) k.box(x + e * (w / 2 - 0.02), 0.2, z, 0.04, 0.16, d - 0.1, pine);
    k.box(x, 0.28, z, w - 0.09, 0.2, d - 0.14, plain(0.8, 0.77, 0.7)).box(x, 0.48, z0 + 0.31, w - 0.3, 0.1, 0.36, plain(0.86, 0.84, 0.79)).box(x, 0.5, z0 + 0.31, w - 0.38, 0.1, 0.26, plain(0.86, 0.84, 0.79));
    const patch = [plain(0.18, 0.25, 0.34), plain(0.6, 0.5, 0.33), plain(0.42, 0.14, 0.1), plain(0.24, 0.31, 0.22)], cols = 4, rows = 6, qw = (w + 0.02) / cols, q0 = z0 + 0.58, qd = (z1 - 0.07 - q0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.box(x + (i - (cols - 1) / 2) * qw, 0.44, q0 + (j + 0.5) * qd, qw, 0.075, qd, patch[(i * 3 + j) % 4]);
    for (const e of [-1, 1]) k.box(x + e * (w / 2 + 0.005), 0.24, (q0 + z1 - 0.07) / 2, 0.02, 0.26, z1 - 0.07 - q0, patch[0]);
    k.box(x, 0.45, q0 + 0.06, w + 0.025, 0.085, 0.16, plain(0.8, 0.77, 0.7));
  }
  { // by the bed: a small stand with a book and a mug
    const { x, z, wide: w, deep: d, tall: h } = stand;
    k.box(x, h - 0.04, z, w, 0.04, d, pine).box(x, h - 0.2, z, w - 0.06, 0.15, d - 0.05, pine).box(x, h - 0.14, z + d / 2 - 0.02, 0.05, 0.03, 0.04, brass).box(x, 0.12, z, w - 0.08, 0.03, d - 0.08, pine);
    for (const e of [-1, 1]) for (const s of [-1, 1]) k.post(x + e * (w / 2 - 0.04), 0, z + s * (d / 2 - 0.04), 0.045, h - 0.04, pine);
    k.box(x - 0.08, h, z + 0.05, 0.14, 0.035, 0.2, plain(0.16, 0.24, 0.34)).drum([x + 0.12, h, z - 0.05], [x + 0.12, h + 0.09, z - 0.05], 0.038, 10, plain(0.7, 0.68, 0.6, 0.5));
  }
  { // the dresser: three drawers, folded shirts, a tin and a picture over it
    const { x, z, wide: w, deep: d, tall: h } = dresser, face = x - w / 2;
    k.box(x, 0.06, z, w, h - 0.1, d, dark).box(x, h - 0.04, z, w + 0.05, 0.04, d + 0.05, dark);
    for (let i = 0; i < 3; i++) { const y = 0.11 + i * 0.255; k.box(face - 0.008, y, z, 0.02, 0.235, d - 0.08, pine); for (const s of [-1, 1]) k.box(face - 0.028, y + 0.11, z + s * 0.27, 0.025, 0.025, 0.09, brass); }
    k.box(x, h, z - 0.3, 0.3, 0.05, 0.26, plain(0.2, 0.3, 0.42)).box(x, h + 0.05, z - 0.3, 0.29, 0.045, 0.25, plain(0.5, 0.18, 0.14)).drum([x, h, z + 0.3], [x, h + 0.13, z + 0.3], 0.05, 12, plain(0.35, 0.4, 0.42, 0.4));
    k.box(r - 0.015, 1.42, z, 0.03, 0.42, 0.56, dark).box(r - 0.032, 1.46, z, 0.01, 0.34, 0.48, plain(0.55, 0.66, 0.72)).box(r - 0.034, 1.46, z, 0.01, 0.14, 0.48, plain(0.42, 0.42, 0.18)).box(r - 0.036, 1.58, z - 0.08, 0.01, 0.09, 0.12, plain(0.5, 0.12, 0.08));
  }
  { // the table under the window with seed packets and a pot, and its chair
    const { x, z, wide: w, deep: d, tall: h } = table, c = chair;
    k.box(x, h - 0.04, z, w, 0.04, d, pine).box(x, h - 0.12, z, w - 0.12, 0.08, d - 0.12, pine);
    for (const e of [-1, 1]) for (const s of [-1, 1]) k.post(x + e * (w / 2 - 0.05), 0, z + s * (d / 2 - 0.05), 0.055, h - 0.04, pine);
    k.drum([x + 0.34, h, z + 0.1], [x + 0.34, h + 0.13, z + 0.1], 0.055, 12, plain(0.5, 0.24, 0.14), 0.075);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.035; k.beam([x + 0.34, h + 0.12, z + 0.1], [x + 0.34 + Math.cos(a) * q, h + 0.24 + (i % 4) * 0.025, z + 0.1 + Math.sin(a) * q], 0.028, 0.008, plain(0.16, 0.32, 0.1)); }
    [[-0.3, 0.02, 0.55, 0.2, 0.12], [-0.17, -0.05, 0.6, 0.45, 0.14], [-0.05, 0.05, 0.25, 0.4, 0.2]].forEach(([dx, dz, ...tint]) => k.box(x + dx, h, z + dz, 0.09, 0.008, 0.13, plain(...(tint as [number, number, number]))));
    k.box(c.x, c.tall - 0.04, c.z, c.wide, 0.04, c.deep, pine); for (const e of [-1, 1]) { k.post(c.x + e * 0.18, 0, c.z + 0.18, 0.04, c.tall - 0.04, pine).post(c.x + e * 0.18, 0, c.z - 0.18, 0.04, 0.95, pine); } for (const y of [0.6, 0.76, 0.9]) k.box(c.x, y, c.z - 0.18, 0.34, 0.06, 0.02, pine);
  }
  // a rag rug, and hooks on the wall with a coat and a straw hat
  { const x = (l + r) / 2 - 0.05, z = -0.45; [[1.5, 1.1, 0.42, 0.14, 0.1], [1.26, 0.88, 0.66, 0.58, 0.44], [1, 0.64, 0.18, 0.25, 0.34], [0.72, 0.38, 0.66, 0.58, 0.44]].forEach(([w, d, ...tint], i) => k.box(x, 0.012 + i * 0.003, z + (b + f) / 2 + 0.45, w, 0.008, d, plain(...(tint as [number, number, number])))); }
  { const z = b + 2.95, y = 1.72, coat = plain(0.2, 0.24, 0.17), straw = plain(0.7, 0.55, 0.28); k.box(r - 0.015, y, z, 0.03, 0.1, 0.9, pine); for (const s of [-0.3, 0, 0.3]) k.box(r - 0.06, y + 0.03, z + s, 0.08, 0.025, 0.025, brass);
    k.box(r - 0.09, y - 0.82, z - 0.3, 0.1, 0.84, 0.34, coat).box(r - 0.1, y - 0.62, z - 0.49, 0.08, 0.62, 0.09, coat).box(r - 0.1, y - 0.62, z - 0.11, 0.08, 0.62, 0.09, coat);
    k.drum([r - 0.05, y - 0.02, z + 0.28], [r - 0.065, y - 0.02, z + 0.28], 0.18, 18, straw).drum([r - 0.065, y - 0.02, z + 0.28], [r - 0.16, y - 0.02, z + 0.28], 0.1, 14, straw, 0.08); }
  // the lamp on its cord, and its switch
  k.box(lamp.x, lamp.y + 0.1, lamp.z, 0.015, H - lamp.y - 0.1, 0.015, plain(0.1, 0.1, 0.1)).drum([lamp.x, lamp.y + 0.02, lamp.z], [lamp.x, lamp.y + 0.14, lamp.z], 0.19, 18, green, 0.05).drum([lamp.x, lamp.y + 0.139, lamp.z], [lamp.x, lamp.y + 0.021, lamp.z], 0.045, 18, plain(0.85, 0.82, 0.74), 0.185);
  k.box(light.x, light.y - 0.06, f - 0.006, 0.075, 0.12, 0.012, plain(0.85, 0.83, 0.76, 0.5));
}

export type RoomView = { object: Object3D; update(shown: boolean, door: Door, on: boolean): void; ready(on: boolean): void };
/** `y`: how high the room's floor is in the world. `name`: on the door. */
export function createRoomView(m: Room, y: number, name: string, room: Buildings['room']): RoomView {
  const object = new Group(), house = new Group(), hinge = new Group(), { x, z, yaw } = m.frame, at = roomSpot(m, m.lamp.x, m.lamp.z), face = roomSpot(m, 0, m.front), light = room({ x: at.x, y: y + m.lamp.y, z: at.z }, { x: face.x, z: face.z, yaw });
  object.name = 'room'; house.position.set(x, y, z); house.rotation.y = yaw; object.add(house);
  const kit = new Kit(); inside(kit, m); house.add(light.mesh(kit, 'room inside'));
  // the door hangs on its left edge and turns about it
  const leaf = new Kit(), w = m.door.wide - 0.05, h = m.door.tall - 0.04; hinge.position.set(m.door.x - m.door.wide / 2 + 0.025, 0, m.front - 0.04); house.add(hinge);
  leaf.box(w / 2, 0.03, 0, w, h - 0.02, 0.045, green);
  for (const s of [-1, 1]) { for (const [low, tall] of [[0.18, 0.72], [1.05, 0.82]]) for (const e of [-1, 1]) leaf.box(w / 2 + e * w * 0.215, low, s * 0.022, w * 0.33, tall, 0.012, { ...green, tint: [0.15, 0.245, 0.185] }); leaf.box(w - 0.075, 0.98, s * 0.045, 0.05, 0.05, 0.06, brass).box(w - 0.075, 0.94, s * 0.024, 0.06, 0.13, 0.01, brass); }
  hinge.add(light.mesh(leaf, 'room door'), createSigns([{ x: w / 2, y: 1.68 + 0.1, z: 0.031, yaw: 0, text: name, w: 0.78, h: 0.19, style: 'board' }]));
  // glass you can see through, and the bulb
  const pos: number[] = []; for (const q of m.windows) { const pz = q.side === 'front' ? m.front - m.wall / 2 : m.back + m.wall / 2, a = q.x - q.wide / 2, b = q.x + q.wide / 2, c = q.low, d = q.low + q.tall; pos.push(a, c, pz, b, c, pz, b, d, pz, a, c, pz, b, d, pz, a, d, pz); }
  const panes = new BufferGeometry(); panes.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); panes.computeVertexNormals();
  house.add(new Mesh(panes, new MeshStandardNodeMaterial({ color: 0xb9d0d8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide })));
  const glow = new MeshBasicNodeMaterial({ color: 0xffe2b0 }), bulb = new Mesh(new BoxGeometry(0.07, 0.09, 0.07), glow), toggle = new Mesh(new BoxGeometry(0.018, 0.035, 0.03), new MeshStandardNodeMaterial({ color: 0xe8e2d2, roughness: 0.5 }));
  bulb.position.set(m.lamp.x, m.lamp.y + 0.05, m.lamp.z); toggle.position.set(m.light.x, m.light.y, m.front - m.wall - 0.02); house.add(bulb, toggle);
  let warm = false, was: boolean | null = null;
  return {
    object,
    update(shown, door, on) {
      if (warm) return;
      object.visible = shown;
      const e = door.k * door.k * (3 - 2 * door.k); hinge.rotation.y = e * 1.52;
      if (on !== was) { was = on; light.on(on ? 1 : 0); glow.color.set(on ? 0xffe2b0 : 0x8f8a80); toggle.rotation.x = on ? -0.5 : 0.5; }
    },
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); },
  };
}
