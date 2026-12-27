/** The home base's rules, with nothing about how it looks: each building you can put up at Home, what it costs, where its sign and its posts stand, and what it does for you. The next one is a new line in `BUILDS` and a drawing in baseView.ts. */
import type { Garden } from './garden';
import { SOUTHWARD, inYard, yard } from './machines';

type Spot = { x: number; z: number };
export type BuildId = 'cover';
export type Build = { name: string; /** Paid once ($). */ price: number; /** What it does for you, and where it goes, for the phone. */ about: string; where: string; /** The sign you build it from. Its front looks along `yaw`. */ sign: Spot & { yaw: number }; /** The corners it will stand on, staked out until then. */ corners: Spot[]; /** What you bump into once it is up: square posts, this thick. */ posts: Spot[]; thick: number; /** Which way its south side looks. */ yaw: number };

/** The machinery cover: a roof on posts over the harvester, the grain truck and the trailer. It stands along the south side of the farm lane, in the yard's own metres (machines.ts). The wide gap in its side is where the truck drives out and the trailer comes in. */
export const COVER = { west0: 14, west1: 43, south0: 5, south1: 17.2, eaves: 4.5, rise: 2.1, bays: [14, 22, 34, 43] };
const sides = (at: number[]) => at.flatMap((west) => [yard(west, COVER.south0), yard(west, COVER.south1)]), CORNERS = sides([COVER.west0, COVER.west1]);
/** The ground under it, a little in from the edge of its floor: nothing grows there. */
export const COVERED = {
  x0: Math.min(...CORNERS.map((p) => p.x)), x1: Math.max(...CORNERS.map((p) => p.x)), z0: Math.min(...CORNERS.map((p) => p.z)), z1: Math.max(...CORNERS.map((p) => p.z)),
  inside: (x: number, z: number) => { const { west, south } = inYard({ x, z }); return west > COVER.west0 && west < COVER.west1 && south > COVER.south0 && south < COVER.south1; },
};
export const BUILDS: Record<BuildId, Build> = {
  cover: {
    name: 'Machinery cover', price: 500, about: 'A roof over the big machines. Kept dry, the harvester and the grain truck run 15% faster', where: 'Beside the farm lane, where the harvester is parked',
    sign: { ...yard(9, -4.2), yaw: SOUTHWARD + 0.9 }, corners: CORNERS,
    posts: sides(COVER.bays), thick: 0.26, yaw: SOUTHWARD,
  },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];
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
