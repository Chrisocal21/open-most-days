/** The home base's rules, with nothing about how it looks: each building you can put up at Home, what it costs, where its sign and its posts stand, and what it does for you. The next one is a new line in `BUILDS` and a drawing in baseView.ts. */
import type { Garden } from './garden';
import { SHED, SOUTHWARD, atShed, inYard, yard } from './machines';
import type { Building } from '../world/farmyard';

type Spot = { x: number; z: number };
export type BuildId = 'cover' | 'silos' | 'storage';
export type Build = { name: string; /** Paid once ($). */ price: number; /** What it does for you, and where it goes, for the phone. */ about: string; where: string; /** The sign you build it from. Its front looks along `yaw`. */ sign: Spot & { yaw: number }; /** The corners it will stand on, staked out until then. */ corners: Spot[]; /** What you bump into once it is up: square posts, this thick. */ posts: Spot[]; thick: number; /** Which way its south side looks. */ yaw: number; /** Round walls, and how thick through they are (m). */ round?: (Spot & { r: number })[]; /** Anything else you bump into. */ walls?: Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>[] };

/** The machinery cover: a roof on posts over the harvester, the grain truck and the trailer. It stands along the south side of the farm lane, in the yard's own metres (machines.ts). The wide gap in its side is where the truck drives out and the trailer comes in. */
export const COVER = { west0: 14, west1: 43, south0: 5, south1: 17.2, eaves: 4.5, rise: 2.1, bays: [14, 22, 34, 43] };
const sides = (at: number[]) => at.flatMap((west) => [yard(west, COVER.south0), yard(west, COVER.south1)]), CORNERS = sides([COVER.west0, COVER.west1]);
/** The two silos, and the lift between them that carries corn up from the pits (machines.ts) and drops it in at the top. Its hatch looks at the lane. */
export const SILOS = [{ west: 2.5, south: 21.6 }, { west: 9.3, south: 21.6 }], LIFT = { west: 5.9, south: 18.6 };
export const HATCH = { ...yard(LIFT.west, LIFT.south - 0.58), high: 1.15 };
/** In front of the farm storage, in its own metres: the packing bench under its little roof, the bin you empty your basket into, and the two pallets the crates wait on. */
export const BENCH = { x: 5, out: 9.2, wide: 2.4, deep: 0.85, tall: 0.92 }, AWNING = { x0: 2.95, x1: 7.05, out: 10.7, tall: 2.45, back: 3.05 }, VEG_BIN = { x: -0.6, out: 8.95, wide: 1.9, deep: 0.95, tall: 1 }, PALLETS = { x: [-6, -4.35], out: 9.35, wide: 1.4, deep: 1.1 };
const spot = ({ x, out, wide, deep }: { x: number; out: number; wide: number; deep: number }) => ({ ...atShed(x, out), yaw: SHED.yaw, solid: { box: [-wide / 2, -deep / 2, wide / 2, deep / 2] as [number, number, number, number] } });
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
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];
/** The ground under each, cleared before it is built: nothing grows or lies there. */
export const CLEARED: { x0: number; z0: number; x1: number; z1: number; inside?(x: number, z: number): boolean }[] = [COVER, { west0: -0.8, west1: 12.6, south0: 18, south1: 25 }].map(({ west0, west1, south0, south1 }) => {
  const at = [yard(west0, south0), yard(west0, south1), yard(west1, south0), yard(west1, south1)], xs = at.map((p) => p.x), zs = at.map((p) => p.z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), inside: (x: number, z: number) => { const { west, south } = inYard({ x, z }); return west > west0 && west < west1 && south > south0 && south < south1; } };
});
CLEARED.push({ x0: -171.6, x1: -149.8, z0: -134.8, z1: -121.2 });
/** Seconds you hold to put one up. */
export const RAISING = 2.4;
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
