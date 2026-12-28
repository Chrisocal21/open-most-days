/** Whose room it is: the colours of each one, and what its owner keeps in it. Change a colour or a thing here and the game follows. The furniture is the same in all of them (roomView.ts). */
import type { Kit, Look } from '../world/kit';
import type { Room } from './room';

type Rgb = [number, number, number];
export const plain = (r: number, g: number, b: number, rough = 0.95): Look => ({ layer: 'plain', tint: [r, g, b], rough });
export const pine: Look = { layer: 'wood', tint: [0.86, 0.62, 0.42] }, dark: Look = { layer: 'wood', tint: [0.5, 0.34, 0.24] }, brass: Look = { layer: 'plain', tint: [0.6, 0.5, 0.25], rough: 0.4 };
const leaf = plain(0.16, 0.32, 0.1), clay = plain(0.5, 0.24, 0.14), white = plain(0.8, 0.77, 0.7), black = plain(0.08, 0.08, 0.08, 0.5), leather = plain(0.2, 0.11, 0.06, 0.8), soil = plain(0.12, 0.08, 0.05), tomato = plain(0.62, 0.09, 0.05, 0.4);

/** Where things go: on top of the stand, the dresser and the table, and flat on the right wall (`r`) where the picture and the hooks are. */
type Places = { stand: Rgb; dresser: Rgb; table: Rgb; /** The inside of its left and right walls. */ l: number; r: number; /** The picture's middle. */ pic: number; /** The middle hook. */ hook: { y: number; z: number }; m: Room };
export type Home = { boards: Rgb; plaster: Rgb; wood: Look; /** The four patches of the quilt. */ quilt: [Rgb, Rgb, Rgb, Rgb]; curtain: [Rgb, Rgb]; /** From the edge in. */ rug: [Rgb, Rgb, Rgb]; things: (k: Kit, p: Places) => void };

export function placesOf(m: Room): Places {
  const r = m.right - m.wall;
  return { stand: [m.stand.x, m.stand.tall, m.stand.z], dresser: [m.dresser.x, m.dresser.tall, m.dresser.z], table: [m.table.x, m.table.tall, m.table.z], l: m.left + m.wall, r, pic: m.dresser.z, hook: { y: 1.72, z: m.back + m.wall + 2.95 }, m };
}
const book = (k: Kit, [x, y, z]: Rgb, look: Look) => k.box(x - 0.08, y, z + 0.05, 0.14, 0.035, 0.2, look);
const mug = (k: Kit, x: number, y: number, z: number, look: Look) => k.drum([x, y, z], [x, y + 0.09, z], 0.038, 10, look);
const folded = (k: Kit, [x, y, z]: Rgb, a: Look, b: Look) => k.box(x, y, z - 0.3, 0.3, 0.05, 0.26, a).box(x, y + 0.05, z - 0.3, 0.29, 0.045, 0.25, b);
/** A frame on the right wall, and what is behind its glass from the back forward: how wide, how tall, how far up and along, and the colour. */
const picture = (k: Kit, { r, pic }: Places, back: Look, parts: [number, number, number, number, Look][]) => {
  k.box(r - 0.015, 1.42, pic, 0.03, 0.42, 0.56, dark).box(r - 0.032, 1.46, pic, 0.01, 0.34, 0.48, back);
  parts.forEach(([w, h, up, along, look], i) => k.box(r - 0.034 - i * 0.002, 1.46 + up, pic + along, 0.01, h, w, look));
};
const coat = (k: Kit, { r, hook: { y, z } }: Places, look: Look, collar = look) => k.box(r - 0.09, y - 0.82, z - 0.3, 0.1, 0.84, 0.34, look).box(r - 0.1, y - 0.62, z - 0.49, 0.08, 0.62, 0.09, look).box(r - 0.1, y - 0.62, z - 0.11, 0.08, 0.62, 0.09, look).box(r - 0.095, y - 0.06, z - 0.3, 0.12, 0.1, 0.26, collar);
const brimmed = (k: Kit, { r, hook: { y, z } }: Places, wide: number, look: Look, band = look) => k.drum([r - 0.05, y - 0.02, z + 0.28], [r - 0.065, y - 0.02, z + 0.28], wide, 18, look).drum([r - 0.065, y - 0.02, z + 0.28], [r - 0.095, y - 0.02, z + 0.28], 0.102, 14, band).drum([r - 0.095, y - 0.02, z + 0.28], [r - 0.16, y - 0.02, z + 0.28], 0.098, 14, look, 0.08);
/** Leaves out of a pot or a jar. */
const sprig = (k: Kit, x: number, y: number, z: number, n: number, tall: number, look = leaf) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.035; k.beam([x, y, z], [x + Math.cos(a) * q, y + tall + (i % 4) * 0.025, z + Math.sin(a) * q], 0.028, 0.008, look); } };
/** Work boots on the porch by the door, the way Eli and Dale leave theirs. */
const porchBoots = (k: Kit, m: Room) => { for (const e of [0, 0.14]) k.box(m.door.x - 0.72 + e, 0, m.front + 0.25, 0.1, 0.26, 0.12, leather).box(m.door.x - 0.72 + e, 0, m.front + 0.35, 0.1, 0.09, 0.16, leather); };

const eli: Home = {
  boards: [0.9, 0.84, 0.72], plaster: [0.6, 0.54, 0.42], wood: pine, quilt: [[0.18, 0.25, 0.34], [0.6, 0.5, 0.33], [0.42, 0.14, 0.1], [0.24, 0.31, 0.22]], curtain: [[0.42, 0.2, 0.15], [0.36, 0.17, 0.13]], rug: [[0.42, 0.14, 0.1], [0.66, 0.58, 0.44], [0.18, 0.25, 0.34]],
  things(k, p) { // folded shirts and a tin, the farm in a frame, seed packets and a pot
    const { stand: s, dresser: d, table: t } = p;
    book(k, s, plain(0.16, 0.24, 0.34)); mug(k, s[0] + 0.12, s[1], s[2] - 0.05, plain(0.7, 0.68, 0.6, 0.5));
    folded(k, d, plain(0.2, 0.3, 0.42), plain(0.5, 0.18, 0.14)); k.drum([d[0], d[1], d[2] + 0.3], [d[0], d[1] + 0.13, d[2] + 0.3], 0.05, 12, plain(0.35, 0.4, 0.42, 0.4));
    picture(k, p, plain(0.55, 0.66, 0.72), [[0.48, 0.14, 0, 0, plain(0.42, 0.42, 0.18)], [0.12, 0.09, 0.12, -0.08, plain(0.5, 0.12, 0.08)]]);
    k.drum([t[0] + 0.34, t[1], t[2] + 0.1], [t[0] + 0.34, t[1] + 0.13, t[2] + 0.1], 0.055, 12, clay, 0.075); sprig(k, t[0] + 0.34, t[1] + 0.12, t[2] + 0.1, 9, 0.12);
    [[-0.3, 0.02, 0.55, 0.2, 0.12], [-0.17, -0.05, 0.6, 0.45, 0.14], [-0.05, 0.05, 0.25, 0.4, 0.2]].forEach(([x, z, ...tint]) => k.box(t[0] + x, t[1], t[2] + z, 0.09, 0.008, 0.13, plain(...(tint as Rgb))));
    coat(k, p, plain(0.2, 0.24, 0.17)); brimmed(k, p, 0.18, plain(0.7, 0.55, 0.28));
  },
};
const dale: Home = {
  boards: [0.62, 0.48, 0.34], plaster: [0.4, 0.42, 0.32], wood: dark, quilt: [[0.36, 0.07, 0.05], [0.1, 0.1, 0.1], [0.36, 0.07, 0.05], [0.22, 0.05, 0.04]], curtain: [[0.16, 0.22, 0.13], [0.13, 0.18, 0.11]], rug: [[0.2, 0.14, 0.09], [0.44, 0.35, 0.23], [0.14, 0.2, 0.12]],
  things(k, p) { // a lantern, a map with a compass on it, antlers over a mountain, and his fur coat and hat
    const { stand: s, dresser: d, table: t, r, pic, hook } = p, bone = plain(0.62, 0.54, 0.4), fur = plain(0.24, 0.15, 0.09), pale = plain(0.46, 0.35, 0.23);
    book(k, s, plain(0.12, 0.17, 0.1)); { const x = s[0] + 0.12, z = s[2] - 0.05, y = s[1]; k.drum([x, y, z], [x, y + 0.05, z], 0.06, 12, black).drum([x, y + 0.05, z], [x, y + 0.17, z], 0.042, 12, plain(0.75, 0.68, 0.45, 0.3)).drum([x, y + 0.17, z], [x, y + 0.22, z], 0.055, 12, black, 0.025); }
    folded(k, d, plain(0.34, 0.08, 0.06), plain(0.2, 0.24, 0.15)); k.drum([d[0], d[1], d[2] + 0.3], [d[0], d[1] + 0.24, d[2] + 0.3], 0.045, 12, plain(0.12, 0.2, 0.14, 0.4)).drum([d[0], d[1] + 0.24, d[2] + 0.3], [d[0], d[1] + 0.3, d[2] + 0.3], 0.038, 12, plain(0.5, 0.5, 0.48, 0.3));
    picture(k, p, plain(0.5, 0.58, 0.64), [[0.3, 0.2, 0, 0.06, plain(0.3, 0.34, 0.4)], [0.16, 0.25, 0, 0.06, plain(0.3, 0.34, 0.4)], [0.08, 0.05, 0.22, 0.06, plain(0.8, 0.8, 0.8)], [0.48, 0.09, 0, 0, plain(0.09, 0.15, 0.08)]]);
    k.box(r - 0.02, 1.98, pic, 0.04, 0.16, 0.14, dark);
    for (const e of [-1, 1]) { const q: Rgb[] = [[r - 0.04, 2.06, pic + e * 0.03], [r - 0.13, 2.14, pic + e * 0.14], [r - 0.15, 2.26, pic + e * 0.27], [r - 0.1, 2.42, pic + e * 0.32]]; for (let i = 1; i < 4; i++) k.beam(q[i - 1], q[i], 0.024, 0.024, bone); k.beam(q[1], [r - 0.16, 2.28, pic + e * 0.12], 0.018, 0.018, bone).beam(q[2], [r - 0.18, 2.4, pic + e * 0.22], 0.018, 0.018, bone); }
    k.box(t[0] - 0.12, t[1], t[2], 0.5, 0.005, 0.38, plain(0.66, 0.58, 0.4)).box(t[0] - 0.2, t[1] + 0.003, t[2], 0.03, 0.005, 0.38, plain(0.25, 0.38, 0.48)).box(t[0], t[1] + 0.003, t[2] - 0.08, 0.2, 0.005, 0.14, plain(0.3, 0.38, 0.2)).drum([t[0] - 0.05, t[1] + 0.005, t[2] + 0.1], [t[0] - 0.05, t[1] + 0.025, t[2] + 0.1], 0.035, 14, brass); mug(k, t[0] + 0.32, t[1], t[2] - 0.08, plain(0.16, 0.24, 0.34, 0.5));
    coat(k, p, fur, pale); k.drum([r - 0.03, hook.y - 0.04, hook.z + 0.28], [r - 0.17, hook.y - 0.04, hook.z + 0.28], 0.125, 14, pale).drum([r - 0.17, hook.y - 0.04, hook.z + 0.28], [r - 0.2, hook.y - 0.04, hook.z + 0.28], 0.11, 14, fur, 0.07);
  },
};
const owen: Home = {
  boards: [0.6, 0.72, 0.55], plaster: [0.66, 0.6, 0.42], wood: pine, quilt: [[0.2, 0.32, 0.18], [0.62, 0.45, 0.12], [0.68, 0.62, 0.48], [0.62, 0.45, 0.12]], curtain: [[0.6, 0.44, 0.14], [0.54, 0.39, 0.12]], rug: [[0.2, 0.32, 0.18], [0.68, 0.6, 0.42], [0.62, 0.45, 0.12]],
  things(k, p) { // crates stacked by personality, a tray of seedlings, a blue ribbon, and boots with a farm of their own
    const { stand: s, dresser: d, table: t, r, hook, m } = p, denim = plain(0.13, 0.2, 0.33), blue = plain(0.08, 0.18, 0.5, 0.6);
    book(k, s, plain(0.55, 0.38, 0.1)); k.drum([s[0] + 0.12, s[1] + 0.055, s[2] - 0.08], [s[0] + 0.12, s[1] + 0.055, s[2] - 0.03], 0.055, 14, plain(0.5, 0.12, 0.08, 0.4)).drum([s[0] + 0.12, s[1] + 0.055, s[2] - 0.03], [s[0] + 0.12, s[1] + 0.055, s[2] - 0.026], 0.045, 14, white);
    [[0, -0.28, 0.3], [0.145, -0.25, 0.25], [0, 0.22, 0.27]].forEach(([up, along, w]) => { const y = d[1] + up, z = d[2] + along; k.box(d[0], y, z, w - 0.02, 0.09, w + 0.02, soil); for (const h of [0.01, 0.075]) k.box(d[0], y + h, z, w, 0.05, w + 0.05, pine); });
    for (let i = 0; i < 6; i++) { const x = d[0] + ((i % 2) - 0.5) * 0.11, z = d[2] + 0.13 + Math.floor(i / 2) * 0.09, y = d[1] + 0.09; k.drum([x, y, z], [x, y + 0.07, z], 0.045, 10, plain(0.46, 0.32, 0.17), 0.028); }
    picture(k, p, plain(0.74, 0.69, 0.55), []); { const x = r - 0.036, y = 1.68, z = p.pic; for (const e of [-1, 1]) k.beam([x, y, z + e * 0.02], [x, y - 0.18, z + e * 0.055], 0.045, 0.01, blue); k.drum([x, y, z], [x - 0.012, y, z], 0.08, 16, blue).drum([x - 0.012, y, z], [x - 0.018, y, z], 0.045, 16, plain(0.75, 0.62, 0.25)); }
    k.box(t[0] - 0.1, t[1], t[2] + 0.02, 0.46, 0.055, 0.28, black).box(t[0] - 0.1, t[1] + 0.05, t[2] + 0.02, 0.43, 0.01, 0.25, soil); for (let i = 0; i < 15; i++) sprig(k, t[0] - 0.27 + (i % 5) * 0.085, t[1] + 0.055, t[2] - 0.06 + Math.floor(i / 5) * 0.08, 2, 0.05 + (i % 3) * 0.012); mug(k, t[0] + 0.34, t[1], t[2] - 0.05, plain(0.2, 0.32, 0.18, 0.5));
    // overalls, and a cap
    { const x = r - 0.08, { y } = hook, z = hook.z - 0.3; k.box(x, y - 0.46, z, 0.06, 0.24, 0.24, denim).box(x, y - 0.62, z, 0.08, 0.17, 0.34, denim).box(x - 0.034, y - 0.4, z, 0.012, 0.11, 0.13, plain(0.1, 0.16, 0.27)); for (const e of [-1, 1]) k.beam([x, y + 0.03, z], [x, y - 0.23, z + e * 0.1], 0.03, 0.014, denim).box(x, y - 1.2, z + e * 0.09, 0.075, 0.6, 0.15, denim).box(x - 0.04, y - 0.27, z + e * 0.1, 0.012, 0.03, 0.03, brass);
      const c = hook.z + 0.28, cap = plain(0.5, 0.36, 0.1); k.drum([r - 0.03, y, c], [r - 0.14, y, c], 0.1, 14, cap, 0.075).box(r - 0.045, y - 0.18, c, 0.02, 0.12, 0.15, plain(0.2, 0.32, 0.18)); }
    // his old boots, under the hooks
    for (const e of [0, 0.15]) { const x = r - 0.17, z = hook.z + 0.12 + e; k.box(x + 0.03, 0.01, z, 0.12, 0.25, 0.1, leather).box(x - 0.05, 0.01, z, 0.16, 0.09, 0.1, leather).box(x + 0.03, 0.255, z, 0.1, 0.012, 0.08, soil); sprig(k, x + 0.03, 0.26, z, e ? 8 : 5, e ? 0.14 : 0.07); }
    porchBoots(k, m);
  },
};
const tess: Home = {
  boards: [0.92, 0.82, 0.74], plaster: [0.66, 0.46, 0.35], wood: pine, quilt: [[0.58, 0.14, 0.09], [0.76, 0.68, 0.54], [0.66, 0.36, 0.2], [0.76, 0.68, 0.54]], curtain: [[0.76, 0.69, 0.56], [0.68, 0.61, 0.49]], rug: [[0.58, 0.16, 0.1], [0.76, 0.68, 0.54], [0.22, 0.32, 0.2]],
  things(k, p) { // a tomato plant she asks nicely, jars of saved seed, wildflowers, and herbs drying over the bed
    const { stand: s, dresser: d, table: t, l, r, hook, m } = p, glass = plain(0.55, 0.64, 0.62, 0.25), slicker = plain(0.68, 0.48, 0.08, 0.5);
    book(k, s, plain(0.5, 0.14, 0.1)); { const x = s[0] + 0.12, z = s[2] - 0.05; k.drum([x, s[1], z], [x, s[1] + 0.11, z], 0.036, 12, glass); sprig(k, x, s[1] + 0.1, z, 6, 0.12); [[0.03, 0.04, 0.75, 0.62, 0.12], [-0.05, 0.01, 0.8, 0.78, 0.74], [0.01, -0.05, 0.42, 0.24, 0.5], [0, 0.01, 0.75, 0.62, 0.12]].forEach(([a, b, ...tint], i) => k.box(x + a, s[1] + 0.22 + (i % 3) * 0.03, z + b, 0.035, 0.03, 0.035, plain(...(tint as Rgb)))); }
    folded(k, d, plain(0.7, 0.62, 0.5), plain(0.22, 0.34, 0.4)); [[0.62, 0.5, 0.26], [0.24, 0.14, 0.08], [0.7, 0.66, 0.54], [0.45, 0.3, 0.12]].forEach((tint, i) => { const z = d[2] + 0.02 + i * 0.13, x = d[0] + 0.05; k.drum([x, d[1], z], [x, d[1] + 0.1, z], 0.045, 12, plain(...(tint as Rgb), 0.3)).drum([x, d[1] + 0.1, z], [x, d[1] + 0.14, z], 0.045, 12, glass).drum([x, d[1] + 0.14, z], [x, d[1] + 0.16, z], 0.048, 12, brass); });
    picture(k, p, plain(0.76, 0.7, 0.56), []); { const x = r - 0.036, y = 1.61, z = p.pic; k.drum([x, y, z], [x - 0.01, y, z], 0.115, 20, tomato); for (let i = 0; i < 5; i++) { const a = -0.5 + i * 1.03; k.beam([x - 0.014, y + 0.075, z], [x - 0.014, y + 0.075 + Math.cos(a) * 0.06, z + Math.sin(a) * 0.075], 0.02, 0.006, leaf); } }
    { const x = t[0] + 0.28, y = t[1], z = t[2] + 0.06; k.drum([x, y, z], [x, y + 0.17, z], 0.075, 14, clay, 0.1).post(x, y + 0.15, z, 0.014, 0.52, pine); for (const h of [0.16, 0.3, 0.44]) sprig(k, x, y + h, z, 9, 0.07); [[0.07, 0.3, -0.05], [-0.075, 0.27, -0.03], [0.02, 0.42, -0.085], [-0.05, 0.45, 0.05]].forEach(([a, h, b]) => k.drum([x + a, y + h, z + b], [x + a, y + h + 0.045, z + b], 0.028, 10, tomato, 0.022)); }
    k.box(t[0] - 0.2, t[1], t[2], 0.21, 0.004, 0.28, white).box(t[0] - 0.14, t[1] + 0.004, t[2] - 0.03, 0.2, 0.004, 0.27, plain(0.74, 0.7, 0.6)).beam([t[0] - 0.2, t[1] + 0.013, t[2] - 0.05], [t[0] - 0.08, t[1] + 0.013, t[2] + 0.02], 0.009, 0.009, plain(0.6, 0.42, 0.1));
    coat(k, p, slicker, plain(0.6, 0.41, 0.06, 0.5)); brimmed(k, p, 0.22, plain(0.72, 0.6, 0.36), plain(0.55, 0.12, 0.08));
    k.box(r - 0.07, hook.y - 0.5, hook.z - 0.03, 0.025, 0.54, 0.07, plain(0.22, 0.34, 0.4)).box(r - 0.085, hook.y - 0.38, hook.z + 0.03, 0.025, 0.42, 0.07, plain(0.26, 0.4, 0.46));
    { const x = l + 0.07, y = 2.05, a = m.bed.z - 0.7, b = m.bed.z + 0.7; k.beam([x, y, a], [x, y, b], 0.012, 0.012, plain(0.6, 0.5, 0.34)); for (const z of [a, b]) k.box(l + 0.035, y - 0.015, z, 0.07, 0.03, 0.03, brass);
      [[0.2, 0.28, 0.12], [0.4, 0.28, 0.42], [0.3, 0.33, 0.18], [0.55, 0.42, 0.16], [0.18, 0.26, 0.13]].forEach((tint, i) => { const z = a + 0.18 + i * 0.26, look = plain(...(tint as Rgb)); for (let j = 0; j < 7; j++) k.beam([x, y - 0.02, z], [x + ((j % 3) - 0.6) * 0.03, y - 0.24 - (j % 2) * 0.04, z + (j - 3) * 0.022], 0.02, 0.012, look); k.box(x, y - 0.075, z, 0.035, 0.02, 0.035, clay); }); }
    porchBoots(k, m);
  },
};
const reed: Home = {
  boards: [0.7, 0.62, 0.5], plaster: [0.46, 0.46, 0.43], wood: dark, quilt: [[0.14, 0.2, 0.3], [0.5, 0.52, 0.52], [0.14, 0.2, 0.3], [0.42, 0.32, 0.2]], curtain: [[0.44, 0.35, 0.22], [0.38, 0.3, 0.19]], rug: [[0.14, 0.2, 0.3], [0.5, 0.45, 0.34], [0.26, 0.34, 0.42]],
  things(k, p) { // field notes everywhere, some of them about the field notes, and the squirrel that checked his route
    const { stand: s, dresser: d, table: t, l, r, hook, m } = p, paper = plain(0.74, 0.7, 0.58), slate = plain(0.13, 0.18, 0.26), rust = plain(0.42, 0.17, 0.06), covers = [plain(0.12, 0.2, 0.13), plain(0.4, 0.12, 0.08), plain(0.14, 0.2, 0.34), plain(0.45, 0.32, 0.12)];
    for (let i = 0; i < 5; i++) k.box(s[0] - 0.06 + (i % 2) * 0.012, s[1] + i * 0.024, s[2] + 0.03, 0.14, 0.022, 0.2, covers[i % 4]); mug(k, s[0] + 0.13, s[1], s[2] - 0.05, slate);
    folded(k, d, plain(0.3, 0.32, 0.34), slate); for (let i = 0; i < 7; i++) k.box(d[0] + 0.02, d[1], d[2] + 0.08 + i * 0.048, 0.17, 0.2 + (i % 3) * 0.02, 0.04, covers[(i * 3) % 4]);
    picture(k, p, plain(0.5, 0.58, 0.6), [[0.48, 0.05, 0, 0, plain(0.2, 0.26, 0.1)], [0.1, 0.14, 0.05, 0.02, rust], [0.075, 0.07, 0.17, -0.03, rust], [0.07, 0.2, 0.05, 0.11, plain(0.5, 0.24, 0.1)], [0.05, 0.06, 0.1, -0.05, paper]]);
    // notes pinned over the bed, joined with red thread
    const pins: Rgb[] = []; for (let i = 0; i < 9; i++) { const z = m.bed.z - 0.62 + (i % 5) * 0.31, y = 1.42 + Math.floor(i / 5) * 0.36 + ((i * 7) % 3) * 0.035; k.box(l + 0.006, y, z, 0.012, 0.22, 0.17, i % 4 === 2 ? plain(0.62, 0.66, 0.5) : paper); for (let j = 0; j < 4; j++) k.box(l + 0.013, y + 0.04 + j * 0.035, z, 0.003, 0.008, 0.12 - ((i + j) % 3) * 0.025, slate); k.box(l + 0.018, y + 0.19, z, 0.02, 0.02, 0.02, plain(0.6, 0.08, 0.05)); pins.push([l + 0.026, y + 0.2, z]); }
    for (const [a, b] of [[0, 6], [6, 2], [2, 8], [8, 4]]) k.beam(pins[a], pins[b], 0.006, 0.006, plain(0.6, 0.08, 0.05));
    k.box(t[0] - 0.13, t[1], t[2], 0.17, 0.018, 0.24, paper).box(t[0] + 0.045, t[1], t[2], 0.17, 0.018, 0.24, paper).beam([t[0] + 0.02, t[1] + 0.024, t[2] - 0.08], [t[0] + 0.12, t[1] + 0.024, t[2] + 0.03], 0.009, 0.009, plain(0.6, 0.42, 0.1));
    { const x = t[0] + 0.35, y = t[1], z = t[2]; for (const e of [-1, 1]) k.drum([x + e * 0.042, y + 0.04, z - 0.07], [x + e * 0.036, y + 0.04, z + 0.08], 0.038, 12, black, 0.027); k.box(x, y + 0.03, z, 0.05, 0.025, 0.05, black); }
    coat(k, p, slate, plain(0.3, 0.32, 0.33)); brimmed(k, p, 0.17, plain(0.32, 0.25, 0.15), slate); k.box(r - 0.075, hook.y - 0.38, hook.z, 0.07, 0.24, 0.2, leather).beam([r - 0.06, hook.y + 0.03, hook.z], [r - 0.06, hook.y - 0.15, hook.z - 0.08], 0.02, 0.01, leather).beam([r - 0.06, hook.y + 0.03, hook.z], [r - 0.06, hook.y - 0.15, hook.z + 0.08], 0.02, 0.01, leather);
    porchBoots(k, m);
  },
};
const mae: Home = {
  boards: [0.66, 0.68, 0.5], plaster: [0.62, 0.56, 0.5], wood: pine, quilt: [[0.26, 0.28, 0.12], [0.29, 0.12, 0.16], [0.62, 0.55, 0.45], [0.29, 0.12, 0.16]], curtain: [[0.27, 0.12, 0.15], [0.23, 0.1, 0.13]], rug: [[0.26, 0.28, 0.12], [0.62, 0.55, 0.45], [0.29, 0.12, 0.16]],
  things(k, p) { // Gerald the rabbit in a frame, snowshoes, a bell for service, pine cones and a candle
    const { stand: s, dresser: d, table: t, l, r, hook, m } = p, olive = plain(0.15, 0.15, 0.075), gray = plain(0.42, 0.38, 0.34), pink = plain(0.62, 0.36, 0.34), plum = plain(0.24, 0.09, 0.12), cone = plain(0.27, 0.16, 0.08);
    book(k, s, plum); k.drum([s[0] + 0.12, s[1], s[2] - 0.05], [s[0] + 0.12, s[1] + 0.015, s[2] - 0.05], 0.06, 14, brass).drum([s[0] + 0.12, s[1] + 0.015, s[2] - 0.05], [s[0] + 0.12, s[1] + 0.12, s[2] - 0.05], 0.03, 12, plain(0.78, 0.74, 0.62));
    folded(k, d, olive, plain(0.55, 0.48, 0.38)); k.drum([d[0], d[1], d[2] + 0.28], [d[0], d[1] + 0.06, d[2] + 0.28], 0.1, 16, plain(0.4, 0.27, 0.15), 0.15); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = d[0] + Math.cos(a) * 0.075, z = d[2] + 0.28 + Math.sin(a) * 0.075; k.drum([x, d[1] + 0.035, z], [x, d[1] + 0.12, z], 0.037, 8, cone, 0.012); }
    picture(k, p, plain(0.58, 0.64, 0.55), [[0.48, 0.06, 0, 0, plain(0.24, 0.32, 0.12)], [0.19, 0.13, 0.04, 0.03, gray], [0.1, 0.09, 0.13, -0.05, gray], [0.026, 0.1, 0.21, -0.075, gray], [0.026, 0.1, 0.21, -0.03, gray], [0.012, 0.07, 0.22, -0.075, pink], [0.012, 0.07, 0.22, -0.03, pink], [0.014, 0.014, 0.18, -0.07, black], [0.05, 0.05, 0.06, 0.125, plain(0.78, 0.76, 0.72)]]);
    // snowshoes over the bed
    for (const e of [-1, 1]) { const x = l + 0.03, y = 1.75, z = m.bed.z + e * 0.2, at = (a: number): Rgb => [x, y + Math.sin(a) * 0.36, z + Math.cos(a) * 0.13]; for (let i = 0; i < 14; i++) k.beam(at((i / 14) * Math.PI * 2), at(((i + 1) / 14) * Math.PI * 2), 0.024, 0.02, plain(0.5, 0.33, 0.17)); for (const h of [-0.2, -0.08, 0.04, 0.16]) k.beam([x, y + h, z - 0.11], [x, y + h + 0.05, z + 0.11], 0.012, 0.008, gray).beam([x, y + h + 0.05, z - 0.11], [x, y + h, z + 0.11], 0.012, 0.008, gray); k.beam([x, y - 0.34, z], [x, y - 0.52, z], 0.03, 0.02, plain(0.5, 0.33, 0.17)); }
    k.drum([t[0] - 0.32, t[1], t[2] - 0.08], [t[0] - 0.32, t[1] + 0.012, t[2] - 0.08], 0.055, 16, black).drum([t[0] - 0.32, t[1] + 0.012, t[2] - 0.08], [t[0] - 0.32, t[1] + 0.055, t[2] - 0.08], 0.05, 16, brass, 0.018).drum([t[0] - 0.32, t[1] + 0.055, t[2] - 0.08], [t[0] - 0.32, t[1] + 0.068, t[2] - 0.08], 0.008, 8, brass);
    k.box(t[0] + 0.02, t[1], t[2], 0.25, 0.015, 0.19, plum).box(t[0] + 0.02, t[1] + 0.015, t[2], 0.23, 0.006, 0.17, white); mug(k, t[0] + 0.34, t[1], t[2] + 0.02, plain(0.5, 0.2, 0.3, 0.5));
    coat(k, p, olive, plain(0.5, 0.42, 0.32)); k.drum([r - 0.03, hook.y - 0.04, hook.z + 0.28], [r - 0.17, hook.y - 0.04, hook.z + 0.28], 0.125, 14, plain(0.5, 0.42, 0.32)).drum([r - 0.17, hook.y - 0.04, hook.z + 0.28], [r - 0.2, hook.y - 0.04, hook.z + 0.28], 0.11, 14, olive, 0.07);
    k.box(r - 0.07, hook.y - 0.52, hook.z - 0.03, 0.025, 0.56, 0.07, plum).box(r - 0.085, hook.y - 0.4, hook.z + 0.03, 0.025, 0.44, 0.07, plain(0.32, 0.13, 0.17));
    porchBoots(k, m);
  },
};
/** A fish on the right wall, its nose this way along it. */
const fish = (k: Kit, x: number, y: number, z: number, long: number, way: 1 | -1, back: Look, belly: Look) => {
  const n = 7; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, tall = long * 0.3 * Math.sin(Math.PI * (0.12 + u * 0.82)), at = z + way * (0.5 - u) * long; k.box(x, y - tall * 0.1, at, 0.045, tall * 0.6, long / n + 0.002, back).box(x, y - tall * 0.5, at, 0.04, tall * 0.42, long / n + 0.002, belly); }
  const tail = z - way * long * 0.5; for (const e of [-1, 1]) k.beam([x, y, tail], [x, y + e * long * 0.13, tail - way * long * 0.16], 0.05, 0.02, back);
  k.box(x - 0.026, y + 0.005, z + way * long * 0.4, 0.008, 0.02, 0.02, black);
};
/** Fishing rods on two pegs along the left wall, over the bed. */
const rods = (k: Kit, { l, m }: Places, looks: Look[]) => { for (const z of [m.bed.z - 0.6, m.bed.z + 0.6]) k.box(l + 0.05, 1.5, z, 0.1, 0.03 + looks.length * 0.16, 0.03, pine); looks.forEach((look, i) => { const y = 1.55 + i * 0.16, x = l + 0.08, a = m.bed.z + 0.95; k.beam([x, y, a], [x, y + 0.02, a - 0.35], 0.032, 0.032, plain(0.55, 0.4, 0.25)).beam([x, y + 0.02, a - 0.35], [x, y + 0.05, a - 1.85], 0.014, 0.014, look).drum([x + 0.01, y - 0.05, a - 0.3], [x + 0.05, y - 0.05, a - 0.3], 0.04, 12, black); }); };
const earl: Home = {
  boards: [0.78, 0.84, 0.86], plaster: [0.55, 0.64, 0.68], wood: pine, quilt: [[0.14, 0.26, 0.42], [0.76, 0.76, 0.72], [0.34, 0.48, 0.58], [0.76, 0.76, 0.72]], curtain: [[0.72, 0.74, 0.72], [0.24, 0.38, 0.52]], rug: [[0.14, 0.26, 0.42], [0.72, 0.72, 0.68], [0.34, 0.48, 0.58]],
  things(k, p) { // two rods, one very reasonable fish, a tackle box, a radio and slippers
    const { stand: s, dresser: d, table: t, r, pic, hook, m } = p, navy = plain(0.08, 0.13, 0.24), red = plain(0.5, 0.09, 0.06, 0.5);
    book(k, s, navy); for (const e of [-1, 1]) { k.box(s[0] + 0.1 + e * 0.032, s[1] + 0.01, s[2] - 0.05, 0.045, 0.034, 0.005, brass); }
    k.box(d[0], d[1], d[2] - 0.24, 0.19, 0.24, 0.36, plain(0.42, 0.24, 0.12)).box(d[0] - 0.098, d[1] + 0.05, d[2] - 0.31, 0.008, 0.15, 0.17, plain(0.6, 0.52, 0.36)).box(d[0] - 0.098, d[1] + 0.13, d[2] - 0.14, 0.008, 0.06, 0.1, plain(0.75, 0.68, 0.45)); k.drum([d[0] - 0.095, d[1] + 0.07, d[2] - 0.14], [d[0] - 0.115, d[1] + 0.07, d[2] - 0.14], 0.025, 12, brass);
    k.box(d[0], d[1], d[2] + 0.28, 0.26, 0.05, 0.3, navy).box(d[0], d[1] + 0.05, d[2] + 0.28, 0.25, 0.045, 0.29, plain(0.4, 0.5, 0.58));
    k.box(r - 0.015, 1.44, pic, 0.03, 0.34, 0.8, dark); fish(k, r - 0.055, 1.63, pic, 0.56, 1, plain(0.12, 0.2, 0.24, 0.5), plain(0.62, 0.4, 0.16, 0.5)); k.box(r - 0.032, 1.465, pic, 0.006, 0.04, 0.2, brass);
    { const x = t[0] - 0.16, y = t[1], z = t[2]; k.box(x, y, z, 0.42, 0.13, 0.22, plain(0.12, 0.26, 0.17, 0.5)).box(x, y + 0.13, z, 0.43, 0.05, 0.23, plain(0.15, 0.32, 0.21, 0.5)).box(x, y + 0.205, z, 0.15, 0.02, 0.03, black); for (const e of [-1, 1]) k.box(x + e * 0.07, y + 0.18, z, 0.015, 0.035, 0.03, black).box(x + e * 0.13, y + 0.1, z - 0.115, 0.03, 0.05, 0.012, brass); }
    [red, plain(0.75, 0.6, 0.1, 0.5), plain(0.15, 0.4, 0.5, 0.5)].forEach((look, i) => k.drum([t[0] + 0.17 + i * 0.08, t[1] + 0.022, t[2] + 0.06 - i * 0.05], [t[0] + 0.17 + i * 0.08, t[1] + 0.022, t[2] + 0.13 - i * 0.05], 0.022, 10, look, 0.008)); mug(k, t[0] + 0.4, t[1], t[2] - 0.12, white);
    coat(k, p, plain(0.16, 0.27, 0.4), plain(0.55, 0.52, 0.44)); brimmed(k, p, 0.165, plain(0.5, 0.47, 0.36), red); rods(k, p, [plain(0.3, 0.14, 0.07, 0.4), navy]);
    // slippers by the wall, for the rest of his retirement plan
    for (const e of [0, 0.13]) k.box(r - 0.18, 0.01, hook.z + 0.02 + e, 0.25, 0.03, 0.09, leather).box(r - 0.23, 0.04, hook.z + 0.02 + e, 0.13, 0.04, 0.09, plain(0.34, 0.12, 0.08));
    porchBoots(k, m);
  },
};
const micah: Home = {
  boards: [0.42, 0.66, 0.64], plaster: [0.7, 0.5, 0.36], wood: pine, quilt: [[0.08, 0.32, 0.34], [0.68, 0.26, 0.08], [0.72, 0.62, 0.44], [0.68, 0.26, 0.08]], curtain: [[0.08, 0.34, 0.36], [0.07, 0.29, 0.31]], rug: [[0.68, 0.26, 0.08], [0.72, 0.62, 0.44], [0.08, 0.32, 0.34]],
  things(k, p) { // everything he knows about that pike, a landing net, and a good deal of bug spray
    const { stand: s, dresser: d, table: t, l, r, hook, m } = p, teal = plain(0.05, 0.26, 0.28), orange = plain(0.66, 0.24, 0.05), pike = plain(0.16, 0.24, 0.09, 0.5), paper = plain(0.76, 0.71, 0.58), red = plain(0.6, 0.08, 0.05);
    book(k, s, orange); const can = (x: number, y: number, z: number, look: Look) => k.drum([x, y, z], [x, y + 0.13, z], 0.03, 12, look).drum([x, y + 0.13, z], [x, y + 0.17, z], 0.024, 12, white, 0.02); can(s[0] + 0.12, s[1], s[2] - 0.06, plain(0.7, 0.5, 0.06, 0.4));
    folded(k, d, teal, orange); [0, 0.09, 0.18, 0.27].forEach((z, i) => can(d[0] + (i % 2) * 0.07, d[1], d[2] + 0.08 + z, i % 2 ? plain(0.12, 0.34, 0.12, 0.4) : plain(0.7, 0.5, 0.06, 0.4)));
    // the pike, drawn from memory, with rings round where he saw it
    picture(k, p, paper, []); k.box(r - 0.034, 1.62, p.pic, 0.006, 0.055, 0.3, pike).box(r - 0.034, 1.635, p.pic + 0.17, 0.006, 0.025, 0.06, pike).box(r - 0.034, 1.6, p.pic - 0.17, 0.006, 0.09, 0.03, pike).box(r - 0.034, 1.675, p.pic - 0.08, 0.006, 0.03, 0.05, pike).box(r - 0.038, 1.65, p.pic + 0.12, 0.004, 0.012, 0.012, red); for (let i = 0; i < 6; i++) k.box(r - 0.038, 1.632 + (i % 2) * 0.016, p.pic - 0.1 + i * 0.035, 0.004, 0.008, 0.014, paper);
    k.box(r - 0.034, 1.52, p.pic, 0.006, 0.012, 0.32, black).box(r - 0.034, 1.5, p.pic - 0.04, 0.006, 0.012, 0.2, black);
    { const x = t[0] - 0.13, y = t[1], z = t[2]; k.box(x, y, z, 0.48, 0.005, 0.38, paper).beam([x - 0.2, y + 0.008, z - 0.14], [x - 0.02, y + 0.008, z], 0.045, 0.004, plain(0.22, 0.42, 0.52)).beam([x - 0.02, y + 0.008, z], [x + 0.22, y + 0.008, z + 0.12], 0.045, 0.004, plain(0.22, 0.42, 0.52)); for (const [a, b] of [[-0.1, -0.07], [0.05, 0.03], [0.15, 0.09]]) for (const e of [-1, 1]) k.beam([x + a - 0.022, y + 0.013, z + b - e * 0.022], [x + a + 0.022, y + 0.013, z + b + e * 0.022], 0.009, 0.004, red); }
    k.drum([t[0] + 0.33, t[1], t[2]], [t[0] + 0.33, t[1] + 0.09, t[2]], 0.05, 14, plain(0.75, 0.62, 0.2)).drum([t[0] + 0.33, t[1] + 0.09, t[2]], [t[0] + 0.33, t[1] + 0.115, t[2]], 0.004, 6, black);
    coat(k, p, orange, teal); { const c = hook.z + 0.28; k.drum([r - 0.03, hook.y, c], [r - 0.14, hook.y, c], 0.1, 14, teal, 0.075).box(r - 0.045, hook.y - 0.18, c, 0.02, 0.12, 0.15, teal); } rods(k, p, [orange]);
    // the net hangs over the rod
    { const x = l + 0.05, y = 2.02, z = m.bed.z + 0.2, rim = (a: number): Rgb => [x, y + Math.sin(a) * 0.17, z + Math.cos(a) * 0.22]; for (let i = 0; i < 14; i++) k.beam(rim((i / 14) * Math.PI * 2), rim(((i + 1) / 14) * Math.PI * 2), 0.02, 0.02, pine); for (let i = -3; i < 4; i++) { const u = i / 4, h = Math.sqrt(1 - u * u); k.beam([x, y - 0.17 * h, z + u * 0.22], [x, y + 0.17 * h, z + u * 0.22], 0.006, 0.006, white).beam([x, y + u * 0.17, z - 0.22 * h], [x, y + u * 0.17, z + 0.22 * h], 0.006, 0.006, white); } k.beam([x, y, z - 0.22], [x, y, z - 0.62], 0.028, 0.028, pine); }
    porchBoots(k, m);
  },
};
/** The eight rooms in the order of `BEDS`: four downstairs from the left, then the four over them. */
export const HOMES: Home[] = [eli, dale, owen, tess, reed, mae, earl, micah];
