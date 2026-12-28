/** The home base's rules, with nothing about how it looks: each building you can put up at Home, what it costs, where its sign and its posts stand, and what it does for you. The next one is a new line in `BUILDS` and a drawing in baseView.ts. */
import type { Garden } from './garden';
import { SHED, SOUTHWARD, atShed, inYard, yard } from './machines';
import { COOLER, RAIL, TABLE, type CutPlace } from './cutPlace';
import { OLD_FISH_SHED } from './spots';
import { inFrame, layRoom, roomWalls } from './room';
import { FARMYARD, toWorld, type Building } from '../world/farmyard';

type Spot = { x: number; z: number };
export type BuildId = 'cover' | 'silos' | 'storage' | 'garage' | 'hunting' | 'fishing' | 'hydro' | 'coop' | 'bunkhouse';
export type Build = { name: string; /** Paid once ($). */ price: number; /** What it does for you, and where it goes, for the phone. */ about: string; where: string; /** The sign that marks its spot. Its front looks along `yaw`. */ sign: Spot & { yaw: number }; /** The corners it will stand on, staked out until then. */ corners: Spot[]; /** What you bump into once it is up: square posts, this thick. */ posts: Spot[]; thick: number; /** Which way its south side looks. */ yaw: number; /** Round walls, and how thick through they are (m). */ round?: (Spot & { r: number })[]; /** Anything else you bump into. */ walls?: Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>[] };

/** The machinery cover: a roof on posts over the harvester, the grain truck and the trailer. It stands along the south side of the farm lane, in the yard's own metres (machines.ts). The wide gap in its side is where the truck drives out and the trailer comes in. */
export const COVER = { west0: 14, west1: 43, south0: 5, south1: 17.2, eaves: 4.5, rise: 2.1, bays: [14, 22, 34, 43] };
const sides = (at: number[]) => at.flatMap((west) => [yard(west, COVER.south0), yard(west, COVER.south1)]), CORNERS = sides([COVER.west0, COVER.west1]);
/** The two silos, and the lift between them that carries corn up from the pits (machines.ts) and drops it in at the top. Its hatch looks at the lane. */
export const SILOS = [{ west: 2.5, south: 21.6 }, { west: 9.3, south: 21.6 }], LIFT = { west: 5.9, south: 18.6 };
export const HATCH = { ...yard(LIFT.west, LIFT.south - 0.58), high: 1.15 };
/** In front of the farm storage, in its own metres: the packing bench under its little roof, the bin you empty your basket into, and the two pallets the crates wait on. */
export const BENCH = { x: 5, out: 9.2, wide: 2.4, deep: 0.85, tall: 0.92 }, AWNING = { x0: 2.95, x1: 7.05, out: 10.7, tall: 2.45, back: 3.05 }, VEG_BIN = { x: -0.6, out: 8.95, wide: 1.9, deep: 0.95, tall: 1 }, PALLETS = { x: [-6, -4.35], out: 9.35, wide: 1.4, deep: 1.1 };
const spot = ({ x, out, wide, deep }: { x: number; out: number; wide: number; deep: number }) => ({ ...atShed(x, out), yaw: SHED.yaw, solid: { box: [-wide / 2, -deep / 2, wide / 2, deep / 2] as [number, number, number, number] } });
/** The garage, off the drive behind the house, looking west at it. In its own metres, to the south and out from its middle: the walls, the two doors, the bay your El Cajon is backed into and the workbench at the back of the other. */
export const GARAGE = { x: -168.4, z: -105.5, yaw: -Math.PI / 2, half: 4.2, deep: 3.8, wall: 0.16, eaves: 2.95, rise: 1.7, doors: [-2.02, 2.02], door: { wide: 3.4, tall: 2.45 } };
export const atGarage = (x: number, out: number) => toWorld(GARAGE, x, out);
export const BAY = { x: -2.02, out: -0.3 }, WORKBENCH = { x: 1.95, out: -3.25, wide: 2.9, deep: 0.75, tall: 0.92 }, TIRES = { x: 3.62, out: 0.4, r: 0.36 };
/** Your El Cajon, backed in with its nose to the drive. */
export const IN_GARAGE = { ...atGarage(BAY.x, BAY.out), yaw: GARAGE.yaw };
const { half: GW, deep: GD, wall: GT } = GARAGE, inGarage = (...box: [number, number, number, number]) => ({ x: GARAGE.x, z: GARAGE.z, yaw: GARAGE.yaw, solid: { box } }), JAMB = GARAGE.doors[1] + GARAGE.door.wide / 2;
/** The hunting shed, between the barn and the woods, looking east at the hay lane. The table, the rail and the cooler stand in it the way they do in the butcher shop (stand.ts), with a hide rack at each side. */
export const HUNT_SHED: CutPlace & { half: number; back: number; front: number; lane: number } = { x: -189, z: -158, yaw: Math.PI / 2, floor: 0.05, half: 3, back: -3.6, front: 0.6, /** How far out the gravel runs to the lane. */ lane: 7.4, racks: [{ x: -4.35, z: -1.6 }, { x: 4.35, z: -1.6 }] };
export const atHuntShed = (x: number, out: number) => toWorld(HUNT_SHED, x, out);
const { half: HW, back: HB, front: HF } = HUNT_SHED, inShed = (x: number, z: number, wide: number, deep: number) => ({ x: HUNT_SHED.x, z: HUNT_SHED.z, yaw: HUNT_SHED.yaw, solid: { box: [x - wide / 2, z - deep / 2, x + wide / 2, z + deep / 2] as [number, number, number, number] } });
/** The fishing shed, beside the drive in front of the house, looking west at it. In its own metres: the cleaning table, the ice chest (whole fish on its left, trays on its right) and the rods along the back wall. */
export const FISH_SHED = { ...OLD_FISH_SHED, floor: 0.05, half: 2.9, back: -3.3, front: 0.5, /** How far out the gravel runs to the drive. */ lane: 7.6, eaves: 2.5, rise: 1.35 };
export const atFishShed = (x: number, out: number) => toWorld(FISH_SHED, x, out);
export const CLEAN = { x: -0.95, z: -1.35, wide: 1.9, deep: 0.8, tall: 0.92 }, ICE = { x: 1.72, z: -2.7, wide: 1.95, deep: 0.85, tall: 0.86 }, RODS = { x: -1.55, z: -3.02, wide: 1.9, deep: 0.36 };
const { half: FW, back: FB, front: FF } = FISH_SHED, inFish = (x: number, z: number, wide: number, deep: number) => ({ x: FISH_SHED.x, z: FISH_SHED.z, yaw: FISH_SHED.yaw, solid: { box: [x - wide / 2, z - deep / 2, x + wide / 2, z + deep / 2] as [number, number, number, number] } });
/** The hydroponic house: a glass house east of the farmhouse, looking west at it. In its own metres, with the door in the middle of its front: a wide channel of lettuce on the left, strawberries down the middle, tomatoes on the right, then the packing table and the water tank by the door. The plants start `first` out and go back a metre at a time. */
export const GLASS = { x: -137, z: -91, yaw: -Math.PI / 2, floor: 0.05, half: 3.1, back: -5.5, front: 5.5, eaves: 2.35, rise: 1.45, sill: 0.55, door: { wide: 1.7, tall: 2.15 }, first: 2.3, /** How far out the gravel runs. */ lane: 8.6 };
export const atGlass = (x: number, out: number) => toWorld(GLASS, x, out);
/** Each channel: how wide, and how high its top is. In the order of `ROWS` in hydro.ts. */
export const CHANNELS = [{ x: -2.4, wide: 1.02, tall: 0.72 }, { x: 0, wide: 0.42, tall: 0.86 }, { x: 2.5, wide: 0.44, tall: 0.36 }], CHANNEL = { back: -5.2, front: 2.8 };
export const PACK = { x: -2.45, z: 4.15, wide: 0.82, deep: 1.75, tall: 0.86 }, TANK = { x: 2.4, z: 4.25, r: 0.5, tall: 1.35 };
const inGlass = (x: number, z: number, wide: number, deep: number) => ({ x: GLASS.x, z: GLASS.z, yaw: GLASS.yaw, solid: { box: [x - wide / 2, z - deep / 2, x + wide / 2, z + deep / 2] as [number, number, number, number] } });
/** The hens' yard, in front of the coop that has always stood there, in the coop's own metres: the fence and its gate, the ramp up to the hens' door, and the feeder, the water and the nest boxes. */
export const COOP = FARMYARD.find((b) => b.model === 'chicken-coop')!, atCoop = (x: number, out: number) => toWorld(COOP, x, out);
export const YARD = { half: 3.7, back: 1.65, front: 8.2, tall: 1.2, gate: 1.3 }, RAMP = { x: -0.59, top: 1.6, foot: 2.86, tall: 0.31 };
export const FEEDER = { x: -2.1, z: 5.2, r: 0.27 }, WATERER = { x: 2.2, z: 5.7, r: 0.27 }, NESTS = { x: 1.98, out: 2.02, wide: 1.56, deep: 0.5, tall: 0.6 };
const inPen = (x: number, z: number, wide: number, deep: number) => ({ x: COOP.x, z: COOP.z, yaw: COOP.yaw, solid: { box: [x - wide / 2, z - deep / 2, x + wide / 2, z + deep / 2] as [number, number, number, number] } }), { half: YW, back: YB, front: YF, gate: YG } = YARD;
/** The bunkhouse, on the grass east of the drive, looking west at it. In its own metres: four apartments side by side on each of two floors, a porch along both, and a stair up the right end. Who lives in which is in cast.ts. */
export const BUNK = { x: -143, z: -65, yaw: -Math.PI / 2, half: 8, back: -3.6, front: 1.9, porch: 3.6, floor: 0.2, storey: 2.75, rise: 1.7, doors: [-6, -2, 2, 6], stair: { x: 8.75, wide: 1.1, foot: -2.4, top: 1.9 }, posts: [-7.9, -4, 0, 4, 7.9] };
export const atBunk = (x: number, out: number) => toWorld(BUNK, x, out);
const inBunk = (...box: [number, number, number, number]) => ({ x: BUNK.x, z: BUNK.z, yaw: BUNK.yaw, solid: { box } }), BUNK_END = BUNK.stair.x + BUNK.stair.wide / 2;
/** Eli's apartment, the first one downstairs: the only one with a room behind its door so far. */
export const ELIS = layRoom({ frame: { x: BUNK.x, z: BUNK.z, yaw: BUNK.yaw }, left: -BUNK.half, right: -4, back: BUNK.back, front: BUNK.front, wall: 0.1, tall: BUNK.storey - 0.1, door: { x: BUNK.doors[0] - 0.85, wide: 0.96, tall: 2.06 },
  windows: [{ side: 'front', x: BUNK.doors[0] + 0.75, low: 0.97, wide: 1.12, tall: 0.98 }, { side: 'back', x: BUNK.doors[0] + 0.7, low: 1.05, wide: 0.94, tall: 0.74 }] });
/** How high the bunkhouse is set, so that no corner is under the ground. Its floor is `BUNK.floor` over this. */
export const bunkLevel = (heightAt: (x: number, z: number) => number) => Math.max(...[-BUNK.half, BUNK_END].flatMap((x) => [BUNK.back, BUNK.porch].map((z) => { const p = atBunk(x, z); return heightAt(p.x, p.z); })));
/** The floor of the porch and of the room that is open, with the bunkhouse set at `y`, or -Infinity. */
export function bunkFloor(g: Garden, y: number, x: number, z: number): number {
  if (Math.abs(x - BUNK.x) > 12 || Math.abs(z - BUNK.z) > 12 || !g.built.includes('bunkhouse')) return -Infinity;
  const p = inFrame(ELIS, x, z);
  return Math.abs(p.x) <= BUNK.half && p.z >= BUNK.back && p.z <= BUNK.porch && (p.z >= BUNK.front - ELIS.wall || p.x <= ELIS.right) ? y + BUNK.floor + 0.01 : -Infinity;
}
export const BUILDS: Record<BuildId, Build> = {
  cover: {
    name: 'Machinery cover', price: 500, about: 'A roof over the big machines. Kept dry, the harvester and the grain truck run 15% faster', where: 'Beside the farm lane, where the harvester is parked',
    sign: { ...yard(9, -4.2), yaw: SOUTHWARD + 0.9 }, corners: CORNERS,
    posts: sides(COVER.bays), thick: 0.26, yaw: SOUTHWARD,
  },
  silos: {
    name: 'Grain silos', price: 1500, about: 'Keep up to 20,000 ears of corn from the field, and sell it to the grain buyer when the price is good', where: 'Beside the farm lane, next to where the machines are parked',
    sign: { ...yard(5.9, 17), yaw: SOUTHWARD + Math.PI }, corners: [yard(-0.8, 18.2), yard(-0.8, 24.9), yard(12.6, 18.2), yard(12.6, 24.9)],
    posts: [yard(LIFT.west, LIFT.south)], thick: 1.1, yaw: SOUTHWARD, round: SILOS.map((s) => ({ ...yard(s.west, s.south), r: 3.15 })),
  },
  storage: {
    name: 'Farm storage', price: 1000, about: 'Keep up to 12,000 vegetables and berries, and pack them in crates. A store in town buys the crates for a quarter more', where: 'Across the lane from the red barn',
    sign: { ...atShed(0, 11), yaw: SHED.yaw }, corners: [atShed(-7.4, -8), atShed(7.4, -8), atShed(-7.4, 8), atShed(7.4, 8)],
    posts: [atShed(AWNING.x0, AWNING.out), atShed(AWNING.x1, AWNING.out)], thick: 0.14, yaw: SHED.yaw,
    walls: [{ ...SHED, solid: { box: [-7.4, -8, 7.4, 8] } }, spot(BENCH), spot(VEG_BIN), ...PALLETS.x.map((x) => spot({ ...PALLETS, x }))],
  },
  garage: {
    name: 'Garage', price: 750, about: 'A roof for your El Cajon, and a workbench where you make your hoe, watering can and knife work faster', where: 'Off the drive, behind the house',
    sign: { ...atGarage(0, 6), yaw: GARAGE.yaw }, corners: [atGarage(-GW, -GD), atGarage(GW, -GD), atGarage(-GW, GD), atGarage(GW, GD)],
    posts: [], thick: 0, yaw: GARAGE.yaw, round: [{ ...atGarage(TIRES.x, TIRES.out), r: TIRES.r }],
    walls: [inGarage(-GW, -GD, GW, -GD + GT), inGarage(-GW, -GD, -GW + GT, GD), inGarage(GW - GT, -GD, GW, GD), inGarage(-GW, GD - GT, -JAMB, GD), inGarage(JAMB, GD - GT, GW, GD), inGarage(GARAGE.door.wide - JAMB, GD - GT, JAMB - GARAGE.door.wide, GD),
      inGarage(WORKBENCH.x - WORKBENCH.wide / 2, WORKBENCH.out - WORKBENCH.deep / 2, WORKBENCH.x + WORKBENCH.wide / 2, WORKBENCH.out + WORKBENCH.deep / 2)],
  },
  hunting: {
    name: 'Hunting shed', price: 600, about: 'Your hunter brings what he shoots here, and skins and cuts it. You can too. Six more hooks to dry hides. If you hire the butcher, he comes by for the cuts and the dry hides', where: 'Behind the red barn, by the hay lane',
    sign: { ...atHuntShed(0, 3.4), yaw: HUNT_SHED.yaw }, corners: [atHuntShed(-HW, HB), atHuntShed(HW, HB), atHuntShed(-HW, HF), atHuntShed(HW, HF)],
    posts: [atHuntShed(-HW, HF), atHuntShed(HW, HF)], thick: 0.2, yaw: HUNT_SHED.yaw,
    walls: [inShed(0, HB, 2 * HW, 0.14), ...[-HW, HW].map((x) => inShed(x, (HB - 0.6) / 2, 0.14, -0.6 - HB)), inShed(TABLE.x, TABLE.z, TABLE.wide, TABLE.deep), inShed(COOLER.x, COOLER.z, COOLER.wide, COOLER.deep), inShed(-2.45, -0.4, 0.65, 1.2), ...HUNT_SHED.racks.map((r) => inShed(r.x, r.z, 2.15, 0.9)), ...[-1, 1].map((e) => inShed(RAIL.x + e * (RAIL.wide / 2 + 0.05), RAIL.z, 0.12, 0.12))],
  },
  fishing: {
    name: 'Fishing shed', price: 450, about: 'Clean fish into fillets, which sell for half as much again, and keep up to 60 on ice', where: 'Wherever you like in your yard at Home',
    sign: { ...atFishShed(0, 3.4), yaw: FISH_SHED.yaw }, corners: [atFishShed(-FW, FB), atFishShed(FW, FB), atFishShed(-FW, FF), atFishShed(FW, FF)],
    posts: [atFishShed(-FW, FF), atFishShed(FW, FF)], thick: 0.18, yaw: FISH_SHED.yaw,
    walls: [inFish(0, FB, 2 * FW, 0.14), ...[-FW, FW].map((x) => inFish(x, (FB - 0.7) / 2, 0.14, -0.7 - FB)), inFish(CLEAN.x, CLEAN.z, CLEAN.wide, CLEAN.deep), inFish(ICE.x, ICE.z, ICE.wide, ICE.deep), inFish(RODS.x, RODS.z, RODS.wide, RODS.deep)],
  },
  hydro: {
    name: 'Hydroponic house', price: 1200, about: 'Lettuce, strawberries and tomatoes that grow in water. They water and pick themselves, and the store in town comes for them', where: 'East of the farmhouse, on the grass',
    sign: { ...atGlass(0, 7.6), yaw: GLASS.yaw }, corners: [atGlass(-GLASS.half, GLASS.back), atGlass(GLASS.half, GLASS.back), atGlass(-GLASS.half, GLASS.front), atGlass(GLASS.half, GLASS.front)],
    posts: [], thick: 0, yaw: GLASS.yaw, round: [{ ...atGlass(TANK.x, TANK.z), r: TANK.r }],
    walls: [inGlass(0, GLASS.back, 2 * GLASS.half + 0.14, 0.14), ...[-1, 1].flatMap((e) => [inGlass(e * GLASS.half, 0, 0.14, GLASS.front - GLASS.back), inGlass((e * (GLASS.half + GLASS.door.wide / 2)) / 2, GLASS.front, GLASS.half - GLASS.door.wide / 2, 0.14)]),
      ...CHANNELS.map((c) => inGlass(c.x, (CHANNEL.back + CHANNEL.front) / 2, c.wide, CHANNEL.front - CHANNEL.back)), inGlass(PACK.x, PACK.z, PACK.wide, PACK.deep)],
  },
  coop: {
    name: 'Chicken coop', price: 400, about: 'Five hens in a yard of their own. Feed them corn and sell the eggs', where: 'At the old coop, by the garden',
    sign: { ...atCoop(0, YF + 1.2), yaw: COOP.yaw }, corners: [atCoop(-YW, YB), atCoop(YW, YB), atCoop(-YW, YF), atCoop(YW, YF)],
    posts: [], thick: 0, yaw: COOP.yaw, round: [FEEDER, WATERER].map((p) => ({ ...atCoop(p.x, p.z), r: p.r })),
    walls: [...[-1, 1].flatMap((e) => [inPen(e * YW, (YB + YF) / 2, 0.1, YF - YB), inPen((e * (YW + YG / 2)) / 2, YF, YW - YG / 2, 0.1), inPen((e * (YW + 3)) / 2, YB, YW - 3, 0.1)]), inPen(-YG / 2, YF + YG / 2, 0.08, YG), inPen(NESTS.x, NESTS.out, NESTS.wide, NESTS.deep)],
  },
  bunkhouse: {
    name: 'Bunkhouse', price: 1500, about: 'Eight small apartments for the people who work for you. Eli and Dale have the first two. The rest are for the farmhands, hunters and fishing worker still to come', where: 'On the grass by the drive, south of the hydroponic house',
    sign: { ...atBunk(0, 5.6), yaw: BUNK.yaw }, corners: [atBunk(-BUNK.half, BUNK.back), atBunk(BUNK_END, BUNK.back), atBunk(-BUNK.half, BUNK.porch), atBunk(BUNK_END, BUNK.porch)],
    posts: [...BUNK.posts, BUNK_END].map((x) => atBunk(x, BUNK.porch - 0.1)), thick: 0.16, yaw: BUNK.yaw,
    walls: [inBunk(ELIS.right - ELIS.wall, BUNK.back, BUNK.half, BUNK.front), ...roomWalls(ELIS), inBunk(BUNK.half, BUNK.stair.foot, BUNK_END, BUNK.stair.top)],
  },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];
/** The ground under each, cleared before it is built: nothing grows or lies there. */
export const CLEARED: { x0: number; z0: number; x1: number; z1: number; inside?(x: number, z: number): boolean; /** The outline of its gravel, if not the whole box, or none at all. */ gravel?: Spot[] | false }[] = [COVER, { west0: -0.8, west1: 12.6, south0: 18, south1: 25 }].map(({ west0, west1, south0, south1 }) => {
  const at = [yard(west0, south0), yard(west0, south1), yard(west1, south0), yard(west1, south1)], xs = at.map((p) => p.x), zs = at.map((p) => p.z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), gravel: [at[0], at[1], at[3], at[2]], inside: (x: number, z: number) => { const { west, south } = inYard({ x, z }); return west > west0 && west < west1 && south > south0 && south < south1; } };
});
CLEARED.push({ x0: -171.6, x1: -149.8, z0: -134.8, z1: -121.2 }, { x0: -179.4, x1: -165.2, z0: -109.1, z1: -101.9 }, { x0: -192.8, x1: -182.4, z0: -161.1, z1: -154.9 }, { x0: -143.4, x1: -130.6, z0: -95, z1: -87 }, { x0: -147.4, x1: -138.8, z0: -74.8, z1: -55 });
{ // the hens have scratched their yard bare
  const at = [atCoop(-YW, YB - 1), atCoop(YW, YB - 1), atCoop(-YW, YF), atCoop(YW, YF)], xs = at.map((p) => p.x), zs = at.map((p) => p.z), c = Math.cos(COOP.yaw), s = Math.sin(COOP.yaw);
  CLEARED.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), gravel: false, inside: (x, z) => { const dx = x - COOP.x, dz = z - COOP.z, out = dx * s + dz * c; return Math.abs(dx * c - dz * s) < YW && out > YB - 1 && out < YF; } });
}
/** How much faster the machines run once they are kept under the cover. */
export const DRY = 1.15;

export const has = (g: Garden, id: BuildId) => g.built.includes(id);
/** Pay for one and put it up. False if it is up already or you cannot pay, and then nothing changes. */
export function raise(g: Garden, id: BuildId): boolean {
  const { price } = BUILDS[id];
  if (has(g, id) || g.stand.cash < price) return false;
  g.stand.cash -= price; g.built.push(id);
  return true;
}
