/** Draws the rooms people live in: what is inside its walls, the doors that swing, the windows and the lamps. No rules in here (room.ts). */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import type { Buildings } from '../world/buildings';
import { Kit, type Look } from '../world/kit';
import { createSigns } from '../world/signs';
import { roomSpot, type Door, type Room } from './room';
import { brass, pine, placesOf, plain, type Home } from './roomHomes';

type Hole = { x: number; low: number; wide: number; tall: number };
const trim: Look = { layer: 'trim' }, green: Look = { layer: 'plain', tint: [0.12, 0.2, 0.15], rough: 0.7 };
const floor: Look = { layer: 'planks', tint: [0.72, 0.56, 0.42] }, ceiling: Look = { layer: 'plain', tint: [0.8, 0.77, 0.7], rough: 0.96 };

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
/** What is there whoever lives in it: the walls, the furniture, the bed made up, and bare hooks. */
function inside(k: Kit, m: Room, home: Home) {
  const { left, right, back, front, wall: t, tall: H, bed, stand, dresser, table, chair, lamp, light, door } = m, l = left + t, r = right - t, b = back + t, f = front - t, low = 0.92, wood = home.wood, plaster = plain(...home.plaster, 0.96), board: Look = { layer: 'planks', tint: home.boards };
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
    const e = w.side === 'front' ? -1 : 1, z = (w.side === 'front' ? f : b) + e * 0.09, [cloth, fold] = home.curtain.map((c) => plain(...c));
    k.box(w.x, w.low + w.tall + 0.1, z, w.wide + 0.44, 0.025, 0.025, brass);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(w.x + s * (w.wide / 2 + 0.17 - i * 0.075), w.low - 0.12, z + (i % 2 ? 0.012 : -0.012), 0.072, w.tall + 0.23, 0.03, i % 2 ? cloth : fold);
  }
  { // the bed: a pine frame, a mattress, a quilt in patches and a pillow
    const { x, z, wide: w, deep: d } = bed, z0 = z - d / 2, z1 = z + d / 2;
    k.box(x, 0, z0 + 0.03, w, 1.05, 0.06, wood).box(x, 0, z1 - 0.03, w, 0.62, 0.06, wood); for (const e of [-1, 1]) k.box(x + e * (w / 2 - 0.02), 0.2, z, 0.04, 0.16, d - 0.1, wood);
    k.box(x, 0.28, z, w - 0.09, 0.2, d - 0.14, plain(0.8, 0.77, 0.7)).box(x, 0.48, z0 + 0.31, w - 0.3, 0.1, 0.36, plain(0.86, 0.84, 0.79)).box(x, 0.5, z0 + 0.31, w - 0.38, 0.1, 0.26, plain(0.86, 0.84, 0.79));
    const patch = home.quilt.map((c) => plain(...c)), cols = 4, rows = 6, qw = (w + 0.02) / cols, q0 = z0 + 0.58, qd = (z1 - 0.07 - q0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.box(x + (i - (cols - 1) / 2) * qw, 0.44, q0 + (j + 0.5) * qd, qw, 0.075, qd, patch[(i * 3 + j) % 4]);
    for (const e of [-1, 1]) k.box(x + e * (w / 2 + 0.005), 0.24, (q0 + z1 - 0.07) / 2, 0.02, 0.26, z1 - 0.07 - q0, patch[0]);
    k.box(x, 0.45, q0 + 0.06, w + 0.025, 0.085, 0.16, plain(0.8, 0.77, 0.7));
  }
  { // by the bed: a small stand
    const { x, z, wide: w, deep: d, tall: h } = stand;
    k.box(x, h - 0.04, z, w, 0.04, d, wood).box(x, h - 0.2, z, w - 0.06, 0.15, d - 0.05, wood).box(x, h - 0.14, z + d / 2 - 0.02, 0.05, 0.03, 0.04, brass).box(x, 0.12, z, w - 0.08, 0.03, d - 0.08, wood);
    for (const e of [-1, 1]) for (const s of [-1, 1]) k.post(x + e * (w / 2 - 0.04), 0, z + s * (d / 2 - 0.04), 0.045, h - 0.04, wood);
  }
  { // the dresser: three drawers
    const { x, z, wide: w, deep: d, tall: h } = dresser, face = x - w / 2;
    k.box(x, 0.06, z, w, h - 0.1, d, wood).box(x, h - 0.04, z, w + 0.05, 0.04, d + 0.05, wood);
    for (let i = 0; i < 3; i++) { const y = 0.11 + i * 0.255; k.box(face - 0.008, y, z, 0.02, 0.235, d - 0.08, wood); for (const s of [-1, 1]) k.box(face - 0.028, y + 0.11, z + s * 0.27, 0.025, 0.025, 0.09, brass); }
  }
  { // the table under the window, and its chair
    const { x, z, wide: w, deep: d, tall: h } = table, c = chair;
    k.box(x, h - 0.04, z, w, 0.04, d, wood).box(x, h - 0.12, z, w - 0.12, 0.08, d - 0.12, wood);
    for (const e of [-1, 1]) for (const s of [-1, 1]) k.post(x + e * (w / 2 - 0.05), 0, z + s * (d / 2 - 0.05), 0.055, h - 0.04, wood);
    k.box(c.x, c.tall - 0.04, c.z, c.wide, 0.04, c.deep, wood); for (const e of [-1, 1]) { k.post(c.x + e * 0.18, 0, c.z + 0.18, 0.04, c.tall - 0.04, wood).post(c.x + e * 0.18, 0, c.z - 0.18, 0.04, 0.95, wood); } for (const y of [0.6, 0.76, 0.9]) k.box(c.x, y, c.z - 0.18, 0.34, 0.06, 0.02, wood);
  }
  // a rag rug, and hooks on the wall
  { const x = (l + r) / 2 - 0.05, z = -0.45; [[1.5, 1.1, ...home.rug[0]], [1.26, 0.88, ...home.rug[1]], [1, 0.64, ...home.rug[2]], [0.72, 0.38, ...home.rug[1]]].forEach(([w, d, ...tint], i) => k.box(x, 0.012 + i * 0.003, z + (b + f) / 2 + 0.45, w, 0.008, d, plain(...(tint as [number, number, number])))); }
  { const { y, z } = placesOf(m).hook; k.box(r - 0.015, y, z, 0.03, 0.1, 0.9, pine); for (const s of [-0.3, 0, 0.3]) k.box(r - 0.06, y + 0.03, z + s, 0.08, 0.025, 0.025, brass); }
  // the lamp on its cord, and its switch
  k.box(lamp.x, lamp.y + 0.1, lamp.z, 0.015, H - lamp.y - 0.1, 0.015, plain(0.1, 0.1, 0.1)).drum([lamp.x, lamp.y + 0.02, lamp.z], [lamp.x, lamp.y + 0.14, lamp.z], 0.19, 18, green, 0.05).drum([lamp.x, lamp.y + 0.139, lamp.z], [lamp.x, lamp.y + 0.021, lamp.z], 0.045, 18, plain(0.85, 0.82, 0.74), 0.185);
  k.box(light.x, light.y - 0.06, f - 0.006, 0.075, 0.12, 0.012, plain(0.85, 0.83, 0.76, 0.5));
}

/** Moves the pieces of one mesh, each on its own: piece `i` is the corners up to `ends[i]`, laid out about the point it turns on. */
function movable(g: BufferGeometry, ends: number[]) {
  const pos = g.getAttribute('position') as BufferAttribute, nor = g.getAttribute('normal') as BufferAttribute, p0 = pos.array.slice(), n0 = nor.array.slice(), v = new Vector3();
  return (i: number, m: Matrix4) => {
    for (let k = i ? ends[i - 1] : 0; k < ends[i]; k++) { v.fromArray(p0, k * 3).applyMatrix4(m).toArray(pos.array, k * 3); v.fromArray(n0, k * 3).transformDirection(m).toArray(nor.array, k * 3); }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}
/** Shows only some pieces of one mesh: piece `i` is the triangles up to `ends[i]`. */
export function pickable(g: BufferGeometry, ends: number[]) {
  const index = g.getIndex()!, all = index.array.slice();
  return (show: (i: number) => boolean) => {
    let n = 0;
    ends.forEach((end, i) => { if (show(i)) for (let k = (i ? ends[i - 1] : 0) * 3; k < end * 3; k++) index.array[n++] = all[k]; });
    index.needsUpdate = true; g.setDrawRange(0, n);
  };
}

/** A room as it is drawn: `floor` is how high its floor is over the building's own, `number` and `name` are on the door, the name only once somebody lives there. */
export type Lodging = { m: Room; floor: number; number: number; name: string; home: Home };
/** How a room is right now. `lived`: somebody lives here, so their things and their name show. */
export type RoomNow = { door: Door; lit: boolean; lived: boolean };
export type RoomsView = { object: Object3D; /** `near`: close enough to see the small things, and the shadows inside. */ update(shown: boolean, near: boolean, now: readonly RoomNow[]): void; ready(on: boolean): void };
/**
 * All the rooms of one building, set at height `y`. Every kind of piece is one mesh for all of them: eight rooms drawn one by one took
 * 96 draws, a third of the whole picture, and slowed it more than everything in them. So nothing here may be a mesh for each room.
 */
export function createRoomsView(rooms: readonly Lodging[], y: number, lamplight: Buildings['room']): RoomsView {
  const { frame, front } = rooms[0].m, object = new Group(), face = roomSpot(rooms[0].m, 0, front), m4 = new Matrix4(), q = new Quaternion(), at = new Vector3(), one = new Vector3(1, 1, 1), upright = new Vector3(0, 1, 0), across = new Vector3(1, 0, 0);
  object.name = 'room'; object.position.set(frame.x, y, frame.z); object.rotation.y = frame.yaw;
  const light = lamplight(rooms.map(({ m, floor }) => { const p = roomSpot(m, m.lamp.x, m.lamp.z); return { x: p.x, y: y + floor + m.lamp.y, z: p.z }; }), { x: face.x, z: face.z, yaw: frame.yaw });
  // what stays put, what belongs to whoever lives there, and what moves: the doors, then the light switches
  const kit = new Kit(), own = new Kit(), moving = new Kit(), kitEnds: number[] = [], ownEnds: number[] = [], ownFaces: number[] = [], moveEnds: number[] = [];
  for (const { m, floor, home } of rooms) {
    kit.at(0, floor, 0); inside(kit, m, home); kitEnds.push(kit.points);
    own.at(0, floor, 0); home.things(own, placesOf(m)); ownEnds.push(own.points); ownFaces.push(own.triangles);
  }
  for (const { m } of rooms) { // a door hangs on its left edge and turns about it
    const w = m.door.wide - 0.05, h = m.door.tall - 0.04;
    moving.box(w / 2, 0.03, 0, w, h - 0.02, 0.045, green);
    for (const s of [-1, 1]) { for (const [low, tall] of [[0.18, 0.72], [1.05, 0.82]]) for (const e of [-1, 1]) moving.box(w / 2 + e * w * 0.215, low, s * 0.022, w * 0.33, tall, 0.012, { ...green, tint: [0.15, 0.245, 0.185] }); moving.box(w - 0.075, 0.98, s * 0.045, 0.05, 0.05, 0.06, brass).box(w - 0.075, 0.94, s * 0.024, 0.06, 0.13, 0.01, brass); }
    moveEnds.push(moving.points);
  }
  for (const _ of rooms) { moving.box(0, -0.0175, 0, 0.018, 0.035, 0.03, plain(0.91, 0.886, 0.824, 0.5)); moveEnds.push(moving.points); }
  const shell = light.mesh(kit, 'room inside', kitEnds), things = light.mesh(own, 'room things', ownEnds), panels = light.mesh(moving, 'room doors', moveEnds); things.castShadow = false;
  // the numbers on the doors: the bare one and the one with a name lie on the same spot, and one of the two shows
  const boards = createSigns(rooms.flatMap(({ m, number, name }) => [`${number}`, `${number} ${name.toUpperCase()}`].map((text) => ({ x: (m.door.wide - 0.05) / 2, y: 1.78, z: 0.031, yaw: 0, text, w: 0.78, h: 0.19, style: 'board' as const }))));
  // glass you can see through, and the bulbs
  const pos: number[] = []; for (const { m, floor } of rooms) for (const w of m.windows) { const z = w.side === 'front' ? m.front - m.wall / 2 : m.back + m.wall / 2, a = w.x - w.wide / 2, b = w.x + w.wide / 2, c = floor + w.low, d = c + w.tall; pos.push(a, c, z, b, c, z, b, d, z, a, c, z, b, d, z, a, d, z); }
  const panes = new BufferGeometry(); panes.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); panes.computeVertexNormals();
  const glass = new Mesh(panes, new MeshStandardNodeMaterial({ color: 0xb9d0d8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }));
  const bulbs = new InstancedMesh(new BoxGeometry(0.07, 0.09, 0.07), new MeshBasicNodeMaterial(), rooms.length), lit = new Color(0xffe2b0), out = new Color(0x8f8a80);
  rooms.forEach(({ m, floor }, i) => { bulbs.setMatrixAt(i, m4.makeTranslation(m.lamp.x, floor + m.lamp.y + 0.05, m.lamp.z)); bulbs.setColorAt(i, out); });
  object.add(shell, things, panels, boards, glass, bulbs);
  panels.geometry.boundingSphere = boards.geometry.boundingSphere = shell.geometry.boundingSphere; // they are laid out about the point they turn on, and hang here
  const move = movable(panels.geometry, moveEnds), hang = movable(boards.geometry, rooms.map((_, i) => (i + 1) * 8)), pickOwn = pickable(things.geometry, ownFaces), pickBoard = pickable(boards.geometry, rooms.flatMap((_, i) => [i * 4 + 2, i * 4 + 4]));
  const was = rooms.map(() => ({ k: -1, lit: null as boolean | null })); let warm = false, homes = '';
  return {
    object,
    update(shown, near, now) {
      if (warm || !(object.visible = shown)) return;
      now.forEach(({ door, lit: on }, i) => {
        const { m, floor } = rooms[i], w = was[i];
        if (door.k !== w.k) {
          w.k = door.k;
          m4.compose(at.set(m.door.x - m.door.wide / 2 + 0.025, floor, m.front - 0.04), q.setFromAxisAngle(upright, door.k * door.k * (3 - 2 * door.k) * 1.52), one); move(i, m4); hang(i, m4);
        }
        if (on !== w.lit) {
          w.lit = on; light.on(i, on ? 1 : 0); bulbs.setColorAt(i, on ? lit : out); bulbs.instanceColor!.needsUpdate = true;
          m4.compose(at.set(m.light.x, floor + m.light.y, m.front - m.wall - 0.02), q.setFromAxisAngle(across, on ? -0.5 : 0.5), one); move(rooms.length + i, m4);
        }
      });
      const key = now.map((r) => Number(r.lived)).join('');
      if (key !== homes) { homes = key; pickOwn((i) => now[i].lived); pickBoard((i) => now[i >> 1].lived === (i % 2 === 1)); }
      things.visible = near && key.includes('1'); bulbs.visible = shell.castShadow = panels.castShadow = near;
    },
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); },
  };
}
