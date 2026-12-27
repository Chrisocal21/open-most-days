/** What the farm needs right now, job by job: read by the farmhand to find work, and by the job menu to show you. */
import { CROPS, CROP_IDS, GONE, CROP_NAME, bedKey, noRoom, none, ripeCount, total, type Bed, type CropId, type Garden, type Goods } from './garden';
import { FISH, FOOD, MEALS, kitchenWork, stewDone } from './kitchen';
import { stripBeds, stripOf, strips } from './field';
import { CRATE, hookups, type Barrel } from './planters';
import { onCounter, stored } from './stand';

/** What grows in the field the tractor plows, and what grows in the garden beds and planters. Each is its own job, and the ones that are on share the ground. */
export type FieldCrop = 'corn' | 'carrot' | 'potato' | 'onion';
export const FIELD: FieldCrop[] = ['corn', 'carrot', 'potato', 'onion'];
export const GARDEN: Exclude<CropId, FieldCrop>[] = ['tomato', 'lettuce', 'strawberry'];
export type Job = 'water' | 'pick' | 'plant' | Exclude<CropId, 'tomato'> | 'dig' | 'plow' | 'stand' | 'cook';
export const JOBS: Job[] = ['dig', 'plow', 'plant', 'lettuce', 'strawberry', ...FIELD, 'water', 'pick', 'stand', 'cook'];
/** The job of planting a crop. */
export const sowing = (c: CropId): Job => (c === 'tomato' ? 'plant' : c);
/** The farmhand: what he has been told to do, and what is in his basket. */
export type Hand = { jobs: Record<Job, boolean>; load: Goods };
export const newHand = (): Hand => ({ jobs: Object.fromEntries(JOBS.map((j) => [j, false])) as Record<Job, boolean>, load: none() });

/** He waters a planted bed once it is this dry. */
export const THIRSTY = 0.2;
/** The patch he digs with his hoe: two rows with a path between them. */
export const PATCH = [-108, -110].flatMap((z) => [-226, -225, -224, -223, -222, -221].map((x) => ({ x, z })));
/** What he plants where: the field crops you turned on in the field, a strip each in turn, and the garden crops you turned on side by side in every other bed. */
export const cropFor = (b: { x: number; z: number; box?: true }, jobs: Record<Job, boolean>): CropId => {
  const strip = b.box ? -1 : stripOf(b), on = (strip < 0 ? GARDEN : FIELD).filter((c) => jobs[sowing(c)]);
  if (!on.length) return strip < 0 ? 'tomato' : 'corn';
  return on[strip < 0 ? (((b.x + b.z) % on.length) + on.length) % on.length : strip % on.length];
};

const undug = (g: Garden, list: { x: number; z: number }[]) => list.filter((s) => !g.beds.has(bedKey(s.x, s.z)) && !g.barrels.has(bedKey(s.x, s.z)) && !noRoom(g, s.x, s.z));
export type Needs = { dry: Bed[]; /** Beds to pick. A hooked-up planter picks itself. */ ripe: Bed[]; /** How many are ripe. */ count: Goods; /** Barrels with something in the crate, and how many in all of them. */ crates: Barrel[]; crated: number; /** Beds with nothing in them, by what he would plant there. */ empty: Record<CropId, Bed[]>; patch: { x: number; z: number }[]; /** Strips to plow, and bare strips to drill with the seeder. */ strips: number[]; drill: number[]; /** Strips he leaves alone because a planter is in the way. */ blocked: number; planted: number };
export function needs(g: Garden): Needs {
  const field = strips(g), n: Needs = { dry: [], ripe: [], count: none(), crates: [...g.barrels.values()].filter((b) => total(b.crate)), crated: 0, empty: { tomato: [], corn: [], carrot: [], potato: [], onion: [], lettuce: [], strawberry: [] }, patch: undug(g, PATCH), strips: field.filter((s) => !s.blocked && s.dug < s.size && undug(g, stripBeds(s.z)).length).map((s) => s.z), drill: FIELD.some((c) => g.hand.jobs[c]) ? field.filter((s) => s.bare).map((s) => s.z) : [], blocked: field.filter((s) => s.blocked).length, planted: 0 }, hooked = hookups(g);
  for (const b of n.crates) n.crated += total(b.crate);
  for (const b of g.beds.values()) {
    if (!b.plant) { n.empty[cropFor(b, g.hand.jobs)].push(b); continue; }
    n.planted++;
    const ripe = ripeCount(b.plant), { rest } = CROPS[b.plant.crop];
    // a crop with one harvest wants no more water once all that is left of it is ripe
    if (b.wet < THIRSTY && (b.box || !field[stripOf(b)]?.watered) && !(rest === null && ripe === b.plant.set.filter((s) => s < GONE).length)) n.dry.push(b);
    const barrel = hooked.get(b);
    if (ripe) { if (!barrel || total(barrel.crate) >= CRATE) n.ripe.push(b); n.count[b.plant.crop] += ripe; }
  }
  return n;
}

const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const list = (g: Goods) => CROP_IDS.filter((c) => g[c]).map((c) => some(g[c], ...CROP_NAME[c])).join(', ').replace(/, ([^,]*)$/, ' and $1');
/** One line for each job, and whether it wants doing. */
export function report(g: Garden, n = needs(g)): Record<Job, { text: string; wants: boolean }> {
  const { shelf, box } = g.stand, load = list(g.hand.load), { jobs } = g.hand, sharing = FIELD.some((c) => jobs[c]), mixing = GARDEN.some((c) => jobs[sowing(c)]);
  const out = CROP_IDS.filter((c) => shelf[c]).map((c) => `${some(onCounter(g.stand, c), ...CROP_NAME[c])}${stored(g.stand, c) ? ` (+${stored(g.stand, c).toLocaleString('en-US')} stored)` : ''}`).join(', ');
  const field = (c: FieldCrop) => {
    if (sharing && !jobs[c]) return { text: 'Turn on to give it a share of the field', wants: false };
    const beds = sharing ? n.empty[c].length : n.empty.corn.length;
    return { text: beds ? `${some(beds, 'field bed')} waiting for seed` : n.strips.length ? 'Plow the field first' : 'Its beds are planted', wants: beds > 0 };
  };
  const garden = (c: CropId) => {
    if (mixing && !jobs[sowing(c)]) return { text: 'Turn on to give it a share of the garden', wants: false };
    const beds = n.empty[mixing ? c : 'tomato'].length;
    return { text: beds ? `${some(beds, 'garden bed')} waiting for seed` : 'No garden bed is empty', wants: beds > 0 };
  };
  const k = kitchenWork(g), grilling = g.kitchen.grill.filter(Boolean).length + Number(!!g.kitchen.pot), food = [...FISH, ...MEALS].filter((f) => g.kitchen.out[f]).map((f) => some(g.kitchen.out[f], ...FOOD[f].name)).join(', ');
  return {
    cook: { text: [k.off && `${k.off} done${stewDone(g.kitchen) ? ', with the stew' : ' on the grill'}`, grilling > k.off && `${grilling - k.off} cooking`, food && `Out: ${food}`].filter(Boolean).join(', ') || (k.on + k.salads ? 'Enough at the stand to start cooking' : 'He cooks fish, and whatever else the stand has more than 10 of'), wants: k.off + k.on + k.salads > 0 },
    dig: { text: n.patch.length ? `${some(n.patch.length, 'bed')} left to dig in his patch` : 'His patch is dug', wants: n.patch.length > 0 },
    plow: { text: (n.strips.length ? `${some(n.strips.length, 'strip')} to plow with the tractor` : n.blocked ? 'The rest is plowed' : 'The field is plowed') + (n.blocked ? `. A planter is in the way of ${n.blocked}` : ''), wants: n.strips.length > 0 },
    plant: garden('tomato'), lettuce: garden('lettuce'), strawberry: garden('strawberry'),
    corn: field('corn'), carrot: field('carrot'), potato: field('potato'), onion: field('onion'),
    water: { text: n.dry.length ? `${some(n.dry.length, 'plant')} dry` : g.sprinklers.some(Boolean) ? 'The sprinklers are on' : n.planted ? 'Every plant has water' : 'No plants yet', wants: n.dry.length > 0 },
    pick: { text: [total(n.count) && `${list(n.count)} ripe`, n.crated && `${n.crated} in planter crates`].filter(Boolean).join(', ') || 'Nothing ripe yet', wants: n.ripe.length > 0 || n.crated > 0 },
    stand: { text: `${out ? `Out: ${out}` : 'Nothing out to sell'}${load ? `, ${load} in his basket` : ''}${box ? `, $${box} in the box` : ''}`, wants: total(shelf) < 15 || box >= 20 },
  };
}
