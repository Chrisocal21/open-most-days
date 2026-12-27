/** What the farm needs right now, job by job: read by the farmhand to find work, and by the job menu to show you. */
import { MOST_BEDS, bedKey, ripeCount, type Bed, type Garden } from './garden';
import { SHELF } from './stand';

export type Job = 'water' | 'pick' | 'plant' | 'dig' | 'plow' | 'stand';
export const JOBS: Job[] = ['dig', 'plow', 'plant', 'water', 'pick', 'stand'];
/** The farmhand: what he has been told to do, and how many tomatoes are in his basket. */
export type Hand = { jobs: Record<Job, boolean>; load: number };
export const newHand = (): Hand => ({ jobs: { dig: false, plow: false, plant: false, water: false, pick: false, stand: false }, load: 0 });

/** He waters a planted bed once it is this dry. */
export const THIRSTY = 0.2;
/** The patch he digs with his hoe: two rows with a path between them. */
export const PATCH = [-108, -110].flatMap((z) => [-226, -225, -224, -223, -222, -221].map((x) => ({ x, z })));
/** The field the tractor plows: strips of two rows, `z` the path down the middle of each. West end and east end of the rows. */
export const STRIPS = [-119, -112, -105], WEST = -270, EAST = -261;
export const stripBeds = (z: number) => [z - 1, z + 1].flatMap((r) => Array.from({ length: EAST - WEST + 1 }, (_, i) => ({ x: WEST + i, z: r })));

const undug = (g: Garden, list: { x: number; z: number }[]) => (g.beds.size >= MOST_BEDS ? [] : list.filter((s) => !g.beds.has(bedKey(s.x, s.z))));
export type Needs = { dry: Bed[]; ripe: Bed[]; tomatoes: number; empty: Bed[]; patch: { x: number; z: number }[]; strips: number[]; planted: number };
export function needs(g: Garden): Needs {
  const n: Needs = { dry: [], ripe: [], tomatoes: 0, empty: [], patch: undug(g, PATCH), strips: STRIPS.filter((z) => undug(g, stripBeds(z)).length), planted: 0 };
  for (const b of g.beds.values()) {
    if (!b.plant) { n.empty.push(b); continue; }
    n.planted++;
    if (b.wet < THIRSTY) n.dry.push(b);
    const ripe = ripeCount(b.plant);
    if (ripe) { n.ripe.push(b); n.tomatoes += ripe; }
  }
  return n;
}

const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** One line for each job, and whether it wants doing. */
export function report(g: Garden, n = needs(g)): Record<Job, { text: string; wants: boolean }> {
  const { shelf, box } = g.stand, load = g.hand.load;
  return {
    dig: { text: n.patch.length ? `${some(n.patch.length, 'bed')} left to dig in his patch` : 'His patch is dug', wants: n.patch.length > 0 },
    plow: { text: n.strips.length ? `${some(n.strips.length, 'strip')} to plow with the tractor` : 'The field is plowed', wants: n.strips.length > 0 },
    plant: { text: n.empty.length ? `${some(n.empty.length, 'bed')} waiting for seed` : n.planted ? 'Every bed is planted' : 'No beds yet', wants: n.empty.length > 0 },
    water: { text: n.dry.length ? `${some(n.dry.length, 'plant')} dry` : n.planted ? 'Every plant has water' : 'No plants yet', wants: n.dry.length > 0 },
    pick: { text: n.tomatoes ? `${some(n.tomatoes, 'ripe tomato', 'ripe tomatoes')}` : 'Nothing ripe yet', wants: n.tomatoes > 0 },
    stand: { text: `${shelf} of ${SHELF} on the shelf${load ? `, ${load} in his basket` : ''}${box ? `, $${box} in the box` : ''}`, wants: shelf < SHELF / 4 || box >= 20 },
  };
}
