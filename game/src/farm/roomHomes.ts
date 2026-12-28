/** Whose room it is: the colours of each one downstairs, and what its owner keeps in it. Change a colour or a thing here and the game follows. The furniture is the same in all of them (roomView.ts). */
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
/** The four rooms downstairs, from the left. */
export const HOMES: Home[] = [eli, dale, owen, tess];
