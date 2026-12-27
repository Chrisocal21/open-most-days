/**
 * The first square mile, "0,0". Open Most Days' own map, drawn from Part 3 of MASTER.md. Metres: x runs east, z runs south,
 * (0, 0) is the middle, and each forty is 400 m across:
 *
 *            x -800      -400        0         400       800
 *   z -800     Lake       Lake      Big Woods  Big Woods
 *   z -400     River      HOME      Back       East
 *              Bottoms              Forty      Field
 *   z    0     ------------- highway and railroad ------------   south of here: evergreen mountains, the town in a clearing
 *              Old Mill   Crossroads  Marsh    Marsh
 *   z  400     Orchard    Orchard   Prairie    Prairie
 *
 * Once players have saves here this land never moves, changes shape or gets a new seed (MASTER.md, hard rule 4).
 */
import { between, mulberry32 } from '../land/util/rng';
import { catmullRomAt, sdPolygon } from '../land/valley/geom';
import { alongRoad } from '../land/valley/generate/places';
import type { Area, Layout, Pt } from '../land/valley/types';
import { CLEARINGS, EVERGREEN, FIELDS, HOME_WOODS, LAWNS, LONE_TREES, LOTS, ORCHARD, PADS, ROADS, TREE_LINES, box } from './plan';
import { pushOutOf } from './farmyard';
import { SITES } from './sites';

const SEED = 40160;
const P = (x: number, z: number): Pt => ({ x, z });

/** A natural shoreline: an ellipse pushed in and out by three slow waves, each a share of the smaller radius. */
function shore(cx: number, cz: number, rx: number, rz: number, seed: number, rough: number, n: number): Pt[] {
  const rng = mulberry32(seed), amp = Math.min(rx, rz) * rough;
  const waves = [2, 3, 5].map((k) => ({ k, a: between(rng, 0.2, 0.4) * amp, p: between(rng, 0, Math.PI * 2) }));
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, w = waves.reduce((s, v) => s + v.a * Math.sin(v.k * t + v.p), 0);
    return P(cx + (rx + w) * Math.cos(t), cz + (rz + w) * Math.sin(t));
  });
}

/** A smooth closed line through the points. */
function loop(points: Pt[], per: number): Pt[] {
  const n = points.length, at = (i: number) => points[((i % n) + n) % n];
  return points.flatMap((_, i) => Array.from({ length: per }, (_, k) => catmullRomAt([at(i - 1), at(i), at(i + 1), at(i + 2)], 1 + k / per)));
}

/** The lake's shore. It runs off the west edge, so the river is the only way over to the River Bottoms. */
const LAKE: Pt[] = [
  P(-1250, -690), P(-900, -702), P(-760, -716), P(-620, -690), P(-520, -716), P(-400, -724), P(-290, -698), P(-190, -688), P(-122, -640), P(-142, -588),
  P(-208, -562), P(-272, -522), P(-345, -506), P(-430, -488), P(-520, -502), P(-590, -478), P(-680, -502), P(-780, -484), P(-900, -500), P(-1250, -510),
];

/** Marsh pools: centre, size. */
const POOLS: [number, number, number, number][] = [
  [130, 170, 34, 18], [215, 250, 46, 26], [120, 300, 24, 16], [310, 160, 38, 20], [335, 320, 42, 22], [430, 235, 52, 30],
  [525, 330, 34, 20], [545, 150, 40, 20], [640, 250, 44, 26], [235, 345, 22, 12], [700, 165, 24, 15],
];

const area = (kind: Area['kind'], soft: number, points: Pt[]): Area => ({ kind, soft, points });

/** Bare earth under the crops, and dry grass standing where hay is grown. */
const FARMED: Area[] = FIELDS.flatMap((f) => (f.crop === 'pasture' || f.crop === 'hay' ? [] : [area('soil', 1.5, box(f.x0, f.z0, f.x1, f.z1))]));

const line = ([x0, z0, x1, z1, apart]: (typeof TREE_LINES)[number]) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / apart));
  return Array.from({ length: n + 1 }, (_, i) => P(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n));
};
/** Brush nobody has cleared: along the edges of the fields, down the fence lines and in the ditches. */
const brush = () => {
  const rng = mulberry32(SEED ^ 0x8b5), out: { x: number; z: number; size: number; brush: boolean }[] = [];
  const clump = (x: number, z: number) => {
    if (rng() < 0.45) return;
    for (let n = 1 + Math.floor(rng() * 3); n > 0; n--) out.push({ x: x + between(rng, -2.2, 2.2), z: z + between(rng, -1.3, 1.3), size: between(rng, 0.55, 1.15), brush: true });
  };
  for (const f of FIELDS) if (f.crop !== 'garden') {
    for (let x = f.x0; x < f.x1; x += 7) { clump(x, f.z0 - 2.4); clump(x, f.z1 + 2.4); }
    for (let z = f.z0; z < f.z1; z += 7) { clump(f.x0 - 2.4, z); clump(f.x1 + 2.4, z); }
  }
  for (const r of ROADS) if (r.kind !== 'paved' || r.name === 'County Road') for (const p of alongRoad(r, 13)) if (rng() < 0.6) { const a = rng() * Math.PI * 2, d = r.half + between(rng, 5, 9); clump(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); }
  return out.filter((p) => !LAWNS.some((l) => sdPolygon(p, l) < 1) && !SITES.some((b) => pushOutOf(b, p.x, p.z, 1.5)) && Math.abs(p.x) < 798 && Math.abs(p.z) < 798);
};
const orchard = () => {
  const out: { x: number; z: number; size: number; fruit: boolean }[] = [], { x0, z0, x1, z1, apart } = ORCHARD;
  for (let z = z0; z <= z1; z += apart) for (let x = x0; x <= x1; x += apart) out.push({ x, z, size: 0.42, fruit: true });
  return out;
};

export const SQUARE_0_0: Layout = {
  seed: SEED, size: 1600, floor: 3, rim: 7, base: 'meadow', unmown: true, clear: LAWNS, evergreen: EVERGREEN, roads: ROADS, lots: LOTS,
  planted: [...brush(), ...[...LONE_TREES, ...TREE_LINES.flatMap(line)].map((p, i) => ({ ...p, fir: p.z > 20 && i % 4 !== 0 })), ...orchard()],
  warp: 0.25, roll: 0.42, rough: 0.5,
  ridges: [
    // Big Woods: mountain forest, climbing to a snow-capped ridge along the north edge
    { points: [P(90, -640), P(250, -600), P(430, -650), P(700, -590)], height: 46, width: 170, rocky: 0.2 },
    { points: [P(110, -790), P(270, -745), P(480, -755), P(800, -740)], height: 150, width: 250, rocky: 0.4 },
    // the rocky bluff over the river bottoms, along the west edge
    { points: [P(-775, -340), P(-762, -170), P(-778, 20), P(-768, 230)], height: 23, width: 105, rocky: 0.7 },
    // the mountain over the Old Mill
    { points: [P(-830, 60), P(-800, 190), P(-820, 270)], height: 72, width: 150, rocky: 0.15 },
    // Orchard Hill, and the snow-capped wall behind it
    { points: [P(-690, 630), P(-430, 585), P(-160, 645)], height: 33, width: 200, rocky: 0 },
    { points: [P(-820, 560), P(-690, 640), P(-560, 730), P(-380, 790), P(-190, 800)], height: 165, width: 285, rocky: 0.12 },
    // the east wall. County Road leaves through the pass between the two.
    { points: [P(215, 800), P(380, 740), P(560, 730), P(700, 660), P(850, 610)], height: 160, width: 265, rocky: 0.12 },
    // wooded hills behind the lake
    { points: [P(-800, -800), P(-300, -800), P(-20, -795)], height: 62, width: 125, rocky: 0.2 },
  ],
  lake: { outline: loop(LAKE, 8), depth: 8, level: 0 },
  river: { points: [], width0: 0, width1: 0, depth: 0 }, // unused: this map has `streams`
  streams: [
    // the river: out of the lake, between River Bottoms and Home, under the highway, then west and off the map
    { points: [P(-468, -530), P(-466, -470), P(-440, -410), P(-462, -330), P(-425, -250), P(-458, -165), P(-428, -85), P(-452, -10),
      P(-458, 60), P(-430, 140), P(-468, 225), P(-560, 305), P(-680, 345), P(-800, 362)],
      width0: 13, width1: 19, depth: 1.9, fromLake: true, start: 0, end: -1.8 },
    // the creek: in from the east, along the foot of the Big Woods, into the river just below the lake
    { points: [P(800, -432), P(690, -402), P(580, -428), P(460, -398), P(330, -422), P(200, -396), P(70, -420), P(-60, -396),
      P(-190, -418), P(-310, -398), P(-440, -410)],
      width0: 6, width1: 8, depth: 1.45, end: -0.09 },
  ],
  flats: PADS,
  marsh: {
    points: [P(70, 130), P(230, 95), P(460, 105), P(720, 100), P(765, 240), P(700, 345), P(480, 375), P(230, 372), P(80, 330)], soft: 55, level: 1.2,
    pools: POOLS.map(([x, z, rx, rz], i) => ({ outline: shore(x, z, rx, rz, SEED + i * 977, 0.4, 40), depth: 0.95 })),
  },
  areas: [
    // woods
    area('forest', 26, [P(20, -900), P(900, -900), P(900, -452), P(560, -455), P(300, -450), P(30, -455)]),
    area('forest', 24, [P(-900, -900), P(20, -900), P(20, -735), P(-330, -745), P(-640, -738), P(-900, -738)]),
    area('forest', 14, [P(-500, -455), P(-486, -330), P(-500, -160), P(-488, -40), P(-520, -40), P(-540, -200), P(-535, -400)]), // river trees, west bank
    area('forest', 12, [P(165, -330), P(265, -345), P(285, -245), P(190, -225)]), // Back Forty's woodlot
    area('forest', 10, box(-900, 44, 900, 900)), // the whole south side,
    ...CLEARINGS.map((c) => area('meadow', 12, c)), // less what people cleared
    ...HOME_WOODS.map((w) => area('forest', 7, w)),
    // windbreaks: planted lines of trees between the forties
    area('forest', 3, box(393, -364, 405, -222)), area('forest', 3, box(393, -205, 405, -40)),
    area('forest', 3, box(568, -204, 573, -92)), area('forest', 3, box(675, -204, 681, -20)), area('forest', 3, box(191, -204, 197, -20)), // hedgerows
    area('forest', 3, box(160, -364, 166, -222)), area('forest', 3, box(598, -364, 603, -222)), area('forest', 3, box(-697, -300, -690, -62)),
    // bare rock and sand
    area('rock', 40, [P(-800, -380), P(-700, -360), P(-690, 240), P(-800, 280)]),
    area('beach', 12, [P(-330, -520), P(-180, -540), P(-160, -455), P(-340, -455)]),
    ...FARMED,
    // tall dry grass: the high meadow
    area('prairie', 14, box(404, 504, 536, 596)),
  ],
  // The number keys go to these, in order (0 is the tenth). Each also pins the ground near it to where the map draws it.
  viewpoints: [
    { name: 'Home', pos: { x: -212, z: -60, h: 1.7 }, look: { x: -182, z: -118, h: 5 } },
    { name: 'The Lake', pos: { x: -262, z: -502, h: 1.7 }, look: { x: -430, z: -610, h: 0 } },
    { name: 'The Creek', pos: { x: 118, z: -401, h: 1.7 }, look: { x: 165, z: -404, h: 0 } },
    { name: 'Big Woods', pos: { x: 330, z: -560, h: 1.7 }, look: { x: 380, z: -780, h: 20 } },
    { name: 'River Bottoms', pos: { x: -600, z: -95, h: 1.7 }, look: { x: -640, z: -220, h: 0 } },
    { name: 'The Bluff', pos: { x: -752, z: -90, h: 1.7 }, look: { x: -430, z: -130, h: 0 } },
    { name: 'The Marsh', pos: { x: 366, z: 222, h: 1.7 }, look: { x: 430, z: 236, h: 0 } },
    { name: 'The Prairie', pos: { x: 430, z: 540, h: 1.7 }, look: { x: 560, z: 660, h: 1 } },
    { name: 'Orchard Hill', pos: { x: -420, z: 575, h: 1.7 }, look: { x: -300, z: 200, h: 0 } },
    { name: 'East Field', pos: { x: 440, z: -213, h: 1.7 }, look: { x: 620, z: -60, h: 3 } },
  ],
};
