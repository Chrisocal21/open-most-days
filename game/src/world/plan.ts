/**
 * Who lives where in the first square mile: every road, field, lot and building site, in one drawing. The land is levelled
 * along the roads, nothing wild grows on them, and every building has a drive or a street to its door. Metres, x east, z south.
 */
import type { Flat, Pt, Road } from '../land/valley/types';

const P = (x: number, z: number): Pt => ({ x, z });
export const box = (x0: number, z0: number, x1: number, z1: number): Pt[] => [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)];

/** The middle of the highway, the railroad and the county road. */
export const HIGHWAY_Z = 8, RAIL_Z = 32, COUNTY_X = 15;

const road = (name: string, kind: Road['kind'], half: number, ...at: [number, number][]): Road => ({ name, kind, half, points: at.map(([x, z]) => P(x, z)) });

export const ROADS: Road[] = [
  road('Highway', 'paved', 3.8, [-830, HIGHWAY_Z], [830, HIGHWAY_Z]),
  road('County Road', 'paved', 3.2, [COUNTY_X, HIGHWAY_Z], [COUNTY_X, 830]),
  // town
  road('Depot Street', 'paved', 3.2, [COUNTY_X, 72], [-335, 72]),
  road('Main Street', 'paved', 3.2, [-180, 72], [-180, 300]),
  road('Second Street', 'paved', 3.2, [COUNTY_X, 200], [-335, 200]),
  road('Elm Street', 'paved', 3.2, [-335, 72], [-335, 200]),
  // the gravel grid north of the highway. The old bridge over the creek between its two halves is gone until you mend it (farm/bridge.ts), so the lake side is cut off.
  road('North Road', 'gravel', 2.6, [COUNTY_X, HIGHWAY_Z], [COUNTY_X, -394]),
  road('North Road, far side', 'gravel', 2.6, [COUNTY_X, -434], [COUNTY_X, -456]),
  road('Creek Road', 'gravel', 2.6, [COUNTY_X, -374], [384, -374], [830, -374]),
  road('East Road', 'gravel', 2.6, [384, HIGHWAY_Z], [384, -374]),
  // the way in to the hunting camp and the lake: off the map to the east, along the far side of the creek
  road('Lake Road', 'gravel', 2.4, [830, -474], [690, -452], [580, -472], [460, -452], [330, -468], [200, -450], [70, -464], [COUNTY_X, -456], [-60, -448], [-150, -462],
    [-230, -474], [-310, -456], [-370, -450], [-405, -456]),
  // south
  road('Section Road', 'gravel', 2.6, [COUNTY_X, 394], [830, 394]),
  road('Orchard Lane', 'gravel', 2.2, [COUNTY_X, 472], [-90, 472], [-135, 478]),
  // into the mountains: log cabins at the end of a wooded road, one on each side of County Road
  road('Pine Lane', 'gravel', 2.2, [COUNTY_X, 336], [-60, 340], [-130, 350], [-210, 344], [-290, 354]),
  road('Timber Road', 'gravel', 2.2, [COUNTY_X, 626], [90, 632], [160, 622], [240, 640], [300, 632]),
  // over the river
  road('Bottoms Road', 'gravel', 2.4, [-555, HIGHWAY_Z], [-555, -196], [-540, -205], [-440, -205]),
  road('Mill Road', 'gravel', 2.4, [-520, HIGHWAY_Z], [-520, 90], [-512, 150], [-497, 190], [-497, 212]),
  // drives
  road('Home', 'gravel', 2, [-182, HIGHWAY_Z], [-182, -122]),
  road('Miller farm', 'gravel', 2, [612, HIGHWAY_Z], [612, -62]),
  road('River barn', 'gravel', 2, [-555, -30], [-606, -30]),
  road('Prairie place', 'gravel', 2, [262, 394], [262, 432]),
  road('Hunting camp', 'gravel', 1.8, [336, -467], [336, -482]),
  road('Boat ramp', 'gravel', 3, [-330, -454], [-333, -512]),
  road('Lake cabin', 'gravel', 1.8, [-392, -453], [-392, -464]),
  // dirt farm lanes
  road('Bridge lane', 'track', 1.5, [-182, -64], [-236, -64], [-298, -78], [-306, -150], [-335, -196], [-370, -205], [-440, -205]),
  road('Back Forty lane', 'track', 1.5, [COUNTY_X, -213], [384, -213]),
  road('East Field lane', 'track', 1.5, [384, -213], [795, -213]),
  road('Hay lane', 'track', 1.5, [COUNTY_X, -226], [-40, -226], [-55, -206], [-100, -206], [-182, -206], [-182, -172], [-176, -122]),
  road('Orchard track', 'track', 1.5, [-135, 478], [-200, 494], [-345, 494], [-420, 560]),
  road('Marsh track', 'track', 1.5, [COUNTY_X, 252], [74, 252]),
  road('Prairie track', 'track', 1.5, [COUNTY_X, 552], [320, 552], [460, 600]),
  road('River landing', 'track', 1.3, [-370, -205], [-396, -236], [-408, -250]),
];

/** Gravel lots: farmyards, parking and the railroad's bed. */
export const LOTS: Pt[][] = [
  box(-830, RAIL_Z - 3.4, 830, RAIL_Z + 3.4),
  box(-197, -131, -174, -116), // Home, by the barn
  box(592, -70, 652, -50), // Miller farm
  box(-630, -40, -600, -20), // the river barn
  box(248, 428, 300, 440), // the prairie place
  box(-122, 480, -84, 492), // orchard barn
  box(-152, 76, -106, 86), box(-88, 76, -34, 92), box(-232, 76, -198, 86), box(-292, 76, -246, 88), // town: diner, store, fire station, seed store
  box(-199, 36, -163, 49), box(-204, 58, -158, 68), box(-124, 42, -52, 68), // depot, grain elevator
  box(-328, 204, -246, 250), // lumber yard
  box(322, -484, 350, -477), // hunting camp
  box(-345, -470, -318, -458), // boat ramp parking
];

export type Crop = 'corn' | 'beans' | 'wheat' | 'sunflowers' | 'hay' | 'plowed' | 'pasture' | 'garden';
/** A field: rows run east to west inside the box. `fence`: posts and rails round it, with a gate gap at each point given. */
export type Field = { crop: Crop; x0: number; z0: number; x1: number; z1: number; owner: string; gates?: Pt[] };
const field = (owner: string, crop: Crop, x0: number, z0: number, x1: number, z1: number, gates?: Pt[]): Field => ({ owner, crop, x0, z0, x1, z1, gates });

export const FIELDS: Field[] = [
  // Home: yours
  field('Home', 'garden', -285, -150, -215, -95), // the field the machines work
  field('Home', 'garden', -217.5, -59, -193.5, -30), // and the garden you work by hand
  field('Home', 'hay', -282, -366, -62, -256),
  field('Home', 'pasture', -122, -196, -34, -46, [P(-88, -196), P(-122, -70)]),
  // Back Forty and East Field: the Millers
  field('Miller', 'corn', 62, -204, 190, -14),
  field('Miller', 'beans', 198, -204, 374, -14),
  field('Miller', 'hay', 62, -364, 156, -222),
  field('Miller', 'sunflowers', 296, -364, 374, -222),
  field('Miller', 'corn', 414, -204, 566, -14),
  field('Miller', 'pasture', 574, -204, 674, -90, [P(612, -90), P(620, -204)]),
  field('Miller', 'beans', 682, -204, 792, -14),
  field('Miller', 'wheat', 414, -364, 596, -222),
  field('Miller', 'corn', 604, -364, 792, -222),
  // River Bottoms
  field('River farm', 'corn', -688, -300, -566, -190),
  field('River farm', 'beans', -688, -180, -566, -62),
  // south
  field('Prairie place', 'sunflowers', 28, 410, 196, 540),
  field('Prairie place', 'wheat', 330, 410, 470, 500),
];

/** Kept mown: yards, lots and the town. */
export const LAWNS: Pt[][] = [
  [P(-214, -162), P(-140, -162), P(-140, -24), P(-236, -24), P(-236, -92), P(-214, -92)], // Home
  box(576, -84, 672, -14), box(-636, -56, -562, -12), box(226, 404, 318, 462), box(-134, 440, -44, 512),
  box(-108, 352, -80, 374), box(-184, 352, -156, 376), box(-272, 356, -244, 380), box(110, 602, 138, 624), box(226, 612, 254, 634), // the cabins
  box(-326, 46, 6, 292), box(312, -506, 360, -474), box(-416, -484, -372, -460),
];

/** Ground levelled for building on. Without a height, a pad settles at the height of the land it is on. */
export const PADS: Flat[] = [
  { points: box(-900, -8, 900, 46), height: 4, soft: 34 }, // the highway and the railroad, side by side
  { points: box(-300, -190, -70, -30), height: 5, soft: 60 }, // Home: house, barn, garden
  { points: box(-380, 44, 8, 335), height: 4.4, soft: 50 }, // the Crossroads
  { points: box(412, -365, 790, -16), height: 5, soft: 50 }, // East Field
  { points: box(26, -364, 374, -14), height: 5, soft: 40 }, // Back Forty
  { points: box(-690, -300, -510, -60), height: 1.6, soft: 60 }, // River Bottoms
  { points: box(-640, -58, -560, -14), height: 3.4, soft: 24 }, // the river barn
  { points: box(-134, 438, -44, 512), soft: 40 }, { points: box(226, 402, 318, 462), soft: 40 }, // orchard and prairie farmsteads
  { points: box(312, -508, 360, -474), soft: 26 }, { points: box(-416, -484, -374, -456), soft: 20 }, // hunting camp, lake cabin
];

/** Fir and spruce country: everything south of the highway, and the belts of woods round Home. */
export const EVERGREEN: Pt[][] = [box(-900, 20, 900, 900), box(-432, -400, 60, -2), box(-900, -60, -700, 20)];
/** The woods that shut Home off from the roads and the neighbors: deep belts, with only the drive and the lanes cut through. */
export const HOME_WOODS: Pt[][] = [
  box(-420, -378, -302, -14), // west, down to the river
  box(-310, -250, -130, -168), box(-130, -250, 2, -204), // north, behind the barn
  box(-30, -384, 54, -14), // east, both sides of North Road
  box(-420, -42, -238, -14), box(-168, -40, 54, -14), // south, along the highway
  box(-420, -392, 54, -370), // the creek bank
];
/** Clearings cut out of the mountain forest: farms, the orchard, the town, the high meadow and the open marsh. */
export const CLEARINGS: Pt[][] = [
  box(-342, 40, 26, 300), box(-350, 440, -30, 652), box(22, 398, 480, 548), box(400, 500, 540, 600), box(120, 130, 700, 340),
];

/** Fruit trees, set out in rows. */
export const ORCHARD = { x0: -338, z0: 506, x1: -142, z1: 640, apart: 8.5 };

/** Trees along the edges of things, and a few big ones left standing: planted lines (from, to, metres apart) and single trees. */
export const TREE_LINES: [number, number, number, number, number][] = [
  [-190, -10, -190, -52, 11], [-174, -10, -174, -52, 11], // Home's drive
  [602, -4, 602, -44, 10], [6, -250, 6, -366, 9], [394, -20, 394, -200, 8], [394, -224, 394, -364, 8],
  [192, 402, 192, 545, 9], [30, 404, 220, 404, 11], [330, 404, 790, 404, 9], [-30, 498, -30, 690, 9], 
  [-344, 80, -344, 190, 12], [-190, 212, -190, 292, 16], [-170, 212, -170, 292, 16], [-150, 192, -12, 192, 15], [-697, -300, -697, -62, 9],
];
export const LONE_TREES: Pt[] = [
  P(-146, -72), P(-144, -110), P(-178, -84), P(-224, -36), P(-150, -34), P(-226, -160), P(-160, -160), // round the farmhouse
  P(-60, -90), P(-48, -150), P(-92, -60), P(-100, -140), // pasture
  P(640, -130), P(600, -170), P(660, -188), P(580, -30), P(668, -26), P(-250, -300), P(-110, -330),
  P(-128, 446), P(-52, 500), P(-60, 440), P(232, 446), P(312, 410), P(-10, 100), P(-24, 150), P(-120, 120), P(-100, 160), P(-60, 165), P(-240, 130), P(-262, 166),
  P(-300, 130), P(-304, 170), P(-140, 250), P(-110, 230), P(-60, 240), P(-225, 280), P(-240, 268), P(-632, -52), P(-590, -50),
];
