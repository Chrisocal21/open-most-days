/**
 * The first square mile, "0,0". Open Most Days' own map, drawn from Part 3 of MASTER.md. Metres: x runs east, z runs south,
 * (0, 0) is the middle, and each forty is 400 m across:
 *
 *            x -800      -400        0         400       800
 *   z -800     Lake       Lake      Big Woods  Big Woods
 *   z -400     River      HOME      Back       East
 *              Bottoms              Forty      Field
 *   z    0     ------------- highway and railroad ------------
 *              Old Mill   Crossroads  Marsh    Marsh
 *   z  400     Orchard    Orchard   Prairie    Prairie
 *
 * Once players have saves here this land never moves, changes shape or gets a new seed (MASTER.md, hard rule 4).
 */
import { between, mulberry32 } from '../land/util/rng';
import { catmullRomAt } from '../land/valley/geom';
import type { Area, Layout, Pt } from '../land/valley/types';
import { YARD } from './farmyard';

const SEED = 40160;
const P = (x: number, z: number): Pt => ({ x, z });
const box = (x0: number, z0: number, x1: number, z1: number): Pt[] => [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)];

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

/** East Field: strips of ploughed ground with hay between them. */
const STRIPS: Area[] = [-360, -250, -140].map((z) => area('soil', 1.5, box(425, z, 765, z + 62)));

export const SQUARE_0_0: Layout = {
  seed: SEED, size: 1600, floor: 3, rim: 7, base: 'meadow', clear: [YARD], warp: 0.25, roll: 0.42, rough: 0.5,
  ridges: [
    // Big Woods: mountain forest, climbing to a snow-capped ridge along the north edge
    { points: [P(90, -640), P(250, -600), P(430, -650), P(700, -590)], height: 46, width: 170, rocky: 0.2 },
    { points: [P(110, -790), P(270, -745), P(480, -755), P(800, -740)], height: 150, width: 250, rocky: 0.4 },
    // the rocky bluff over the river bottoms, along the west edge
    { points: [P(-775, -340), P(-762, -170), P(-778, 20), P(-768, 230)], height: 23, width: 105, rocky: 0.7 },
    // Orchard Hill
    { points: [P(-690, 630), P(-430, 585), P(-160, 645)], height: 33, width: 200, rocky: 0 },
    // wooded hills behind the lake
    { points: [P(-800, -800), P(-300, -800), P(-20, -795)], height: 62, width: 125, rocky: 0.2 },
    // long swells under the prairie
    { points: [P(90, 560), P(420, 500), P(760, 590)], height: 9, width: 150, rocky: 0 },
    { points: [P(180, 740), P(520, 700), P(780, 760)], height: 11, width: 140, rocky: 0 },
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
  flats: [
    { points: box(-900, -8, 900, 46), height: 4, soft: 34 }, // the highway and the railroad, side by side
    { points: box(-300, -190, -70, -30), height: 5, soft: 60 }, // Home: house, barn, garden
    { points: box(-370, 60, -20, 330), height: 4.4, soft: 50 }, // the Crossroads
    { points: box(420, -365, 770, -70), height: 5, soft: 50 }, // East Field
    { points: box(-690, -300, -510, -60), height: 1.6, soft: 60 }, // River Bottoms
  ],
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
    area('forest', 14, [P(-690, 90), P(-540, 80), P(-530, 210), P(-640, 270), P(-700, 220)]), // behind the Old Mill
    area('forest', 14, [P(-330, 730), P(-90, 700), P(-40, 800), P(-380, 800)]), // the back of Orchard Hill
    // windbreaks: planted lines of trees between the forties
    area('forest', 3, box(-310, -232, -60, -218)), area('forest', 3, box(-326, -232, -312, -40)),
    area('forest', 3, box(395, -380, 407, -40)), area('forest', 3, box(-12, 420, 0, 780)), area('forest', 3, box(60, 396, 780, 408)),
    // bare rock and sand
    area('rock', 40, [P(-800, -380), P(-700, -360), P(-690, 240), P(-800, 280)]),
    area('beach', 12, [P(-330, -520), P(-180, -540), P(-160, -455), P(-340, -455)]),
    // ploughed ground: the first garden, River Bottoms' black soil, and East Field
    area('soil', 1.5, box(-285, -150, -215, -95)), area('soil', 1.5, box(-670, -270, -560, -110)), area('soil', 1.5, box(60, -190, 150, -80)), ...STRIPS,
    // tall dry grass: the prairie, and hay at the edges of the fields
    area('prairie', 30, box(10, 412, 830, 830)), area('prairie', 8, box(425, -296, 765, -252)), area('prairie', 8, box(425, -186, 765, -142)),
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
    { name: 'The Prairie', pos: { x: 400, z: 520, h: 1.7 }, look: { x: 560, z: 660, h: 1 } },
    { name: 'Orchard Hill', pos: { x: -420, z: 575, h: 1.7 }, look: { x: -300, z: 200, h: 0 } },
    { name: 'East Field', pos: { x: 440, z: -236, h: 1.7 }, look: { x: 620, z: -330, h: 0 } },
  ],
};
