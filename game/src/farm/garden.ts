/**
 * The garden's rules, with nothing about how it looks: beds, seeds, water, growing and picking.
 * A bed is one square metre. Damp soil grows what is in it; dry soil only makes it wait. Nothing dies.
 * The watering rule (a bed dries in 11 hours, a crop ripens in 12 to 18) is from Stone Age Hunt.
 */
import { newCar, type Pose } from './car';
import type { Cargo } from './cargo';
import type { BuildId } from './base';
import { passSites, type Sites } from './blueprint';
import { passBridge } from './bridge';
import type { PlotId } from './property';
import { newShed, passShed, shedBusy, type HuntShed } from './huntShed';
import { newFishers, type FishWork, type FisherId } from './fishers';
import { newFishShed, type FishShed } from './fishShed';
import { newCoop, passCoop, type Coop } from './coop';
import { collectCrate, newHydro, passHydro, type Hydro } from './hydro';
import { busy, newButcher, passButcher, type ButcherShop } from './butcher';
import { cook, newKitchen, sellFood, type Kitchen } from './kitchen';
import { newHunt, type Hunt } from './hunt';
import { newSmokehouse, passSmoke, smokeBusy, type Smokehouse } from './smokehouse';
import { newHand, type Hand, newMates, type Mate, type MateId } from './needs';
import { FIELD_BEDS, FLOW, sprinkle, stripOf } from './field';
import { hookups, selfPick, type Barrel } from './planters';
import { newSilos, type Silos } from './silos';
import type { TuneId } from './garage';
import { newStorage, passStorage, type Storage } from './storage';
import { newClerk, newStand, pace, sell, type Clerk, type Stand } from './stand';

export type CropId = 'tomato' | 'corn' | 'carrot' | 'potato' | 'onion' | 'lettuce' | 'strawberry';
export const CROP_IDS: CropId[] = ['tomato', 'corn', 'carrot', 'potato', 'onion', 'lettuce', 'strawberry'];
/** What to call one of them, and several. */
export const CROP_NAME: Record<CropId, [string, string]> = { tomato: ['tomato', 'tomatoes'], corn: ['corn', 'corn'], carrot: ['carrot', 'carrots'], potato: ['potato', 'potatoes'], onion: ['onion', 'onions'], lettuce: ['lettuce', 'lettuce'], strawberry: ['strawberry', 'strawberries'] };
/** What grows in a planter box as well as in the ground. The rest need real ground. */
export const BOXED: CropId[] = ['tomato', 'lettuce', 'strawberry'];
/** What is pulled up whole. */
export const PULLED: CropId[] = ['carrot', 'potato', 'onion'];
/** So many of each crop: in a basket, on the shelf. */
export type Goods = Record<CropId, number>;
export const none = (): Goods => ({ tomato: 0, corn: 0, carrot: 0, potato: 0, onion: 0, lettuce: 0, strawberry: 0 });
export const total = (g: Goods) => CROP_IDS.reduce((n, c) => n + g[c], 0);
export type Tool = 'hands' | 'hoe' | 'seeds' | 'corn' | 'carrot' | 'potato' | 'onion' | 'lettuce' | 'strawberry' | 'can' | 'basket' | 'box' | 'barrel' | 'rod' | 'bow';
export const TOOLS: Tool[] = ['hands', 'hoe', 'seeds', 'corn', 'carrot', 'potato', 'onion', 'lettuce', 'strawberry', 'can', 'basket', 'box', 'barrel', 'rod', 'bow'];
/** The seed packets, and what grows from each. */
export const SEED: Partial<Record<Tool, CropId>> = { seeds: 'tomato', corn: 'corn', carrot: 'carrot', potato: 'potato', onion: 'onion', lettuce: 'lettuce', strawberry: 'strawberry' };

/** The soil takes this many hours of the clock to do one hour of drying and growing, so every growing time below is this many times longer on the clock. */
export const SLOW = 3;
/** Hours a soaked bed stays damp, and seconds of pouring that soak a dry one. */
export const DRY_HOURS = 11, POUR_SECONDS = 1.1;
/** Tomatoes: damp hours until the plant is full size, until the first and last fruit set, and from set to ripe. */
export const FULL_GROWN = 7.5, FIRST_SET = 7, LAST_SET = 11.5, RIPENING = 5.5;
/** Damp hours before a picked spot sets a new tomato. */
export const REST = 1.5;
/** Tomatoes on one plant, how many the basket holds, how many beds you can dig besides the field's (your garden, the ends and the gaps, dug all over), and how many there can be in all. */
export const SPOTS = 15, BASKET = 40, BY_HAND = 1500, MOST_BEDS = BY_HAND + FIELD_BEDS;
/** Corn stalks in a bed, and ears on a stalk. */
export const STALKS = 3, EARS = 2;
/** Carrots in a bed. Potato plants in a bed, and potatoes under each. */
export const CARROTS = 6, POTATO_PLANTS = 2, TUBERS = 5;
/** Onions in a bed, heads of lettuce in a bed, strawberry plants in a bed, and berries on each. */
export const ONIONS = 6, HEADS = 4, STRAWS = 3, BERRIES = 5;
/** Damp hours: to full size, first and last fruit set, set to ripe, and from a pick to the next one setting (null: it gives one harvest and the bed is free again). */
export const CROPS: Record<CropId, { spots: number; full: number; first: number; last: number; ripening: number; rest: number | null }> = {
  tomato: { spots: SPOTS, full: FULL_GROWN, first: FIRST_SET, last: LAST_SET, ripening: RIPENING, rest: REST },
  corn: { spots: STALKS * EARS, full: 9, first: 8.5, last: 10.5, ripening: 5, rest: null },
  carrot: { spots: CARROTS, full: 7, first: 6.5, last: 7.5, ripening: 2, rest: null },
  potato: { spots: POTATO_PLANTS * TUBERS, full: 8, first: 8.5, last: 10, ripening: 3, rest: null },
  onion: { spots: ONIONS, full: 8, first: 7.5, last: 8.5, ripening: 2.5, rest: null },
  lettuce: { spots: HEADS, full: 5, first: 4.5, last: 5.5, ripening: 1.5, rest: null },
  strawberry: { spots: STRAWS * BERRIES, full: 6.5, first: 6, last: 10, ripening: 4, rest: 3 },
};
/** Where a picked spot is moved to when its plant gives one harvest: never. */
export const GONE = 1e9;

export type Plant = {
  crop: CropId;
  /** The game hour it was planted. */
  planted: number;
  /** Damp hours it has had. */
  grown: number;
  /** For each spot on the plant, the damp hour its tomato or ear sets. Picking one moves its spot to later. */
  set: number[];
};
/** One square metre, by the whole metres of its corner. */
export type Bed = { x: number; z: number; /** 0 dry to 1 soaked */ wet: number; plant: Plant | null; /** In a planter box. */ box?: true };
export type Garden = { /** Game hours played so far. */ hours: number; /** What you have put up at the home base. */ built: BuildId[]; /** Where the ones you place yourself stand, and how much of each is up. */ sites: Sites; /** The land you have bought, besides Home. */ land: PlotId[]; /** How much of the bridge over the creek is mended: null before you pay for it, 1 when you can cross. */ bridge: number | null; /** What you have sharpened or fitted at the workbench. */ tuned: TuneId[]; /** Where your El Cajon stands. */ car: Pose; beds: Map<string, Bed>; /** Water barrels, by square like the beds. */ barrels: Map<string, Barrel>; basket: Goods; stand: Stand; hand: Hand; /** The farmhands you can hire. */ mates: Record<MateId, Mate>; kitchen: Kitchen; hunt: Hunt; /** The hunting shed at the home base. */ shed: HuntShed; /** And the fishing shed. */ fishShed: FishShed; /** Those who fish for you. */ fishers: Record<FisherId, FishWork>; /** The hydroponic house. */ hydro: Hydro; /** The hens. */ coop: Coop; /** The store worker. */ clerk: Clerk; butcher: ButcherShop; smoke: Smokehouse; silos: Silos; storage: Storage; /** What stands in the beds of your car and the two pickups. */ cargo: Cargo; /** Whether the sprinklers are on, for each strip of the field. Not saved: they see for themselves. */ sprinklers: boolean[] };

export const newGarden = (): Garden => ({ hours: 0, car: newCar(), beds: new Map(), barrels: new Map(), basket: none(), stand: newStand(), hand: newHand(), mates: newMates(), kitchen: newKitchen(), hunt: newHunt(), clerk: newClerk(), butcher: newButcher(), shed: newShed(), fishShed: newFishShed(), fishers: newFishers(), hydro: newHydro(), coop: newCoop(), smoke: newSmokehouse(), silos: newSilos(), storage: newStorage(), cargo: { car: [], pickup: [], hunters: [] }, sprinklers: [], built: [], sites: {}, land: [], bridge: null, tuned: [] });
export const bedKey = (x: number, z: number) => `${x},${z}`;
/** Beds sit on the ridges the ploughed soil already has: one every metre, a quarter metre in. */
export const RIDGE = 0.25;
export const squareAt = (x: number, z: number) => ({ x: Math.floor(x), z: Math.floor(z - RIDGE + 0.5) });
export const middleOf = (b: { x: number; z: number }) => ({ x: b.x + 0.5, z: b.z + RIDGE });

/** No room for another bed here. The field's own squares are never taken up by beds dug somewhere else. */
export function noRoom(g: Garden, x: number, z: number): boolean {
  if (g.beds.size < BY_HAND) return false;
  if (stripOf({ x, z }) >= 0) return g.beds.size >= MOST_BEDS;
  let n = 0;
  for (const b of g.beds.values()) n += Number(stripOf(b) < 0);
  return n >= BY_HAND;
}
export function dig(g: Garden, x: number, z: number): boolean {
  const k = bedKey(x, z);
  if (g.beds.has(k) || g.barrels.has(k) || noRoom(g, x, z)) return false;
  g.beds.set(k, { x, z, wet: 0, plant: null });
  return true;
}

/** When each spot on a new plant sets: the low ones first, the top ones last, each a little off so they do not all turn at once. */
export function freshSet(crop: CropId, x: number, z: number): number[] {
  const { spots, first, last } = CROPS[crop];
  return Array.from({ length: spots }, (_, i) => {
    const off = Math.abs(Math.sin((x * 12.9898 + z * 78.233 + i * 37.719) * 0.731) * 43758.5453) % 1;
    return Math.round((first + (last - first) * (0.7 * (i / (spots - 1)) + 0.3 * off)) * 100) / 100;
  });
}
export function plant(g: Garden, x: number, z: number, crop: CropId): boolean {
  const b = g.beds.get(bedKey(x, z));
  if (!b || b.plant || (b.box && !BOXED.includes(crop))) return false;
  b.plant = { crop, planted: g.hours, grown: 0, set: freshSet(crop, x, z) };
  return true;
}

/** Pour for `seconds`. True if the bed took any. */
export function water(g: Garden, x: number, z: number, seconds: number): boolean {
  const b = g.beds.get(bedKey(x, z));
  if (!b || b.wet >= 1) return false;
  b.wet = Math.min(1, b.wet + seconds / POUR_SECONDS);
  return true;
}

/** Let `hours` of the clock pass on the farm. */
export const live = (g: Garden, hours: number) => pass(g, hours, hours / SLOW);
/** Let `hours` pass, and `growing` of them in the soil. One long step and many short ones come to the same thing. */
export function pass(g: Garden, hours: number, growing = hours): void {
  if (!(hours > 0)) return;
  g.hours += hours;
  sell(g.stand, hours * pace(g));
  passButcher(g, hours);
  passShed(g, hours);
  passSmoke(g, hours);
  passStorage(g, hours);
  passHydro(g, hours, growing);
  passCoop(g, hours);
  passSites(g, hours); passBridge(g, hours);
  cook(g, hours);
  sprinkle(g);
  const hooked = hookups(g), on = g.sprinklers.some(Boolean);
  for (const b of g.beds.values()) {
    const barrel = hooked.get(b), rain = on && !b.box && !!g.sprinklers[stripOf(b)], damp = barrel || rain ? growing : Math.min(growing, b.wet * DRY_HOURS);
    b.wet = barrel ? 1 : rain ? Math.min(1, b.wet + growing * FLOW) : Math.max(0, b.wet - growing / DRY_HOURS);
    if (b.plant) { b.plant.grown += damp; if (barrel) { selfPick(b.plant, barrel.crate, growing); if (b.plant.set.every((s) => s >= GONE)) b.plant = null; } }
  }
}

/** What the market, the butcher shop, the smokehouse and the store that buys crates did while the game was closed or asleep. The garden waits for you. While either has work it goes in short steps, so nothing is sold before it was made. */
export function away(g: Garden, hours: number): void {
  const sales = (h: number) => { sell(g.stand, h * pace(g)); sellFood(g.kitchen, g.stand, h * pace(g)); };
  if (hours > 0) { passStorage(g, hours); collectCrate(g, hours); }
  for (let i = 0; i < 20_000 && hours > 0 && (busy(g) || shedBusy(g) || smokeBusy(g)); i++) { const h = Math.min(hours, 0.1); passButcher(g, h); passShed(g, h); passSmoke(g, h); sales(h); hours -= h; }
  if (hours > 0) sales(hours);
}

/** How big the plant is, 0 seed to 1 full size. */
export const sizeOf = (p: Plant) => Math.min(1, p.grown / CROPS[p.crop].full);
/** How far along one tomato or ear is: 0 not there, 1 ripe. */
export const ripeness = (p: Plant, spot: number) => Math.max(0, Math.min(1, (p.grown - p.set[spot]) / CROPS[p.crop].ripening));
export const ripeCount = (p: Plant) => p.set.reduce((n, _, i) => n + Number(ripeness(p, i) >= 1), 0);
export const carried = (g: Garden) => total(g.basket);

/** Take one ripe tomato or ear into your basket, or into the farmhand's. A crop with one harvest is cleared away after its last, and its bed is free. */
export function pick(g: Garden, x: number, z: number, spot: number, hand?: Pick<Hand, 'load'>, most = BASKET): boolean {
  const b = g.beds.get(bedKey(x, z)), p = b?.plant, into = hand ? hand.load : g.basket;
  if (!b || !p || !(spot >= 0 && spot < p.set.length) || ripeness(p, spot) < 1 || total(into) >= most) return false;
  const { rest } = CROPS[p.crop];
  p.set[spot] = rest === null ? GONE : p.grown + rest;
  into[p.crop]++;
  if (p.set.every((s) => s >= GONE)) b.plant = null;
  return true;
}
/** The harvester takes everything in a field bed at once, if all of it is ripe and it gives one harvest, into its tank. Returns how many. */
export function cut(g: Garden, x: number, z: number): number {
  const b = g.beds.get(bedKey(x, z)), p = b?.plant;
  if (!b || !p || b.box || CROPS[p.crop].rest !== null) return 0;
  const left = p.set.filter((s) => s < GONE).length;
  if (!left || ripeCount(p) < left) return 0;
  g.hand.grain.tank[p.crop] += left;
  b.plant = null;
  return left;
}
