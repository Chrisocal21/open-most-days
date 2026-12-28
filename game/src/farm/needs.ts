/** What the farm needs right now, job by job: read by the farmhand to find work, and by the job menu to show you. */
import { CROPS, CROP_IDS, GONE, CROP_NAME, bedKey, noRoom, none, ripeCount, total, type Bed, type CropId, type Garden, type Goods } from './garden';
import { FISH, FOOD, MEALS, kitchenWork, stewDone } from './kitchen';
import { MOST, STRIPS, stripBeds, stripOf, strips } from './field';
import { CRATE, hookups, type Barrel } from './planters';
import { onCounter, stored } from './stand';
import { CRATEFUL, KEPT, waiting } from './storage';
import { has } from './base';
import { feedLeft, henWork } from './coop';

/** What grows in the field the tractor plows, and what grows in the garden beds and planters. Each is its own job, and the ones that are on share the ground. */
export type FieldCrop = 'corn' | 'carrot' | 'potato' | 'onion';
export const FIELD: FieldCrop[] = ['corn', 'carrot', 'potato', 'onion'];
export const GARDEN: Exclude<CropId, FieldCrop>[] = ['tomato', 'lettuce', 'strawberry'];
export type Job = 'water' | 'pick' | 'plant' | Exclude<CropId, 'tomato'> | 'dig' | 'plow' | 'harvest' | 'stand' | 'pack' | 'hens';
export const JOBS: Job[] = ['dig', 'plow', 'plant', 'lettuce', 'strawberry', ...FIELD, 'water', 'harvest', 'pick', 'stand', 'pack', 'hens'];
/** The job of planting a crop. */
export const sowing = (c: CropId): Job => (c === 'tomato' ? 'plant' : c);
/** What is in the harvester's tank, the truck and the trailer. */
export type Grain = { tank: Goods; truck: Goods; trailer: Goods };
/** Somebody who works the farm: what they have been told to do, what is in their basket, and which strips of the field are theirs. */
export type Worker = { jobs: Record<Job, boolean>; load: Goods; strips: boolean[] };
/** Eli, who came with the farm, and what is in the machines, which everybody shares. */
export type Hand = Worker & { grain: Grain };
/** The two farmhands you can hire. */
export type MateId = 'owen' | 'tess';
export const MATE_IDS: MateId[] = ['owen', 'tess'];
export type Mate = Worker & { hired: boolean };
/** What each is good at: how much fits in the basket, and how long planting takes them, next to Eli. */
export const GOOD_AT: Record<MateId, { holds: number; sowing: number }> = { owen: { holds: 50, sowing: 1 }, tess: { holds: 40, sowing: 0.7 } };
const newWorker = (): Worker => ({ jobs: Object.fromEntries(JOBS.map((j) => [j, false])) as Record<Job, boolean>, load: none(), strips: STRIPS.map(() => true) });
export const newHand = (): Hand => ({ ...newWorker(), grain: { tank: none(), truck: none(), trailer: none() } });
export const newMates = (): Record<MateId, Mate> => ({ owen: { ...newWorker(), hired: false }, tess: { ...newWorker(), hired: false } });
/** Everybody who works the farm now. */
export const workers = (g: Garden): Worker[] => [g.hand, ...MATE_IDS.map((id) => g.mates[id]).filter((m) => m.hired)];
/** All of them as one: a job is on if anybody has it, and the whole field is theirs. */
export const everyone = (g: Garden): Worker => { const all = workers(g), w = newWorker(); for (const j of JOBS) w.jobs[j] = all.some((o) => o.jobs[j]); for (const c of CROP_IDS) w.load[c] = all.reduce((n, o) => n + o.load[c], 0); return w; };

/** He waters a planted bed once it is this dry. */
export const THIRSTY = 0.2;
/** The corner the tractor cannot reach, by the barn, which he digs with his hoe: rows in pairs with a path between, clear of where the machines turn. The first pair is the one he starts with. */
export const PATCH = [-108, -110, -113, -115, -118, -120, -105, -103, -100, -98].flatMap((z) => Array.from({ length: 10 }, (_, i) => ({ x: -227 + i, z })));
/** What he plants where: the field crops you turned on in the field, a strip each in turn, and the garden crops you turned on side by side in every other bed. */
export const cropFor = (b: { x: number; z: number; box?: true }, jobs: Record<Job, boolean>): CropId => {
  const strip = b.box ? -1 : stripOf(b), on = (strip < 0 ? GARDEN : FIELD).filter((c) => jobs[sowing(c)]);
  if (!on.length) return strip < 0 ? 'tomato' : 'corn';
  return on[strip < 0 ? (((b.x + b.z) % on.length) + on.length) % on.length : strip % on.length];
};

const undug = (g: Garden, list: { x: number; z: number }[]) => {
  const free = list.filter((s) => !g.beds.has(bedKey(s.x, s.z)) && !g.barrels.has(bedKey(s.x, s.z)));
  return free.length && noRoom(g, free[0].x, free[0].z) ? [] : free; // a list is all in the field's strips or all out of them, so one answer does for it
};
export type Needs = { dry: Bed[]; /** Beds to pick. A hooked-up planter picks itself. */ ripe: Bed[]; /** How many are ripe. */ count: Goods; /** Barrels with something in the crate, and how many in all of them. */ crates: Barrel[]; crated: number; /** Beds with nothing in them, by what he would plant there. */ empty: Record<CropId, Bed[]>; patch: { x: number; z: number }[]; /** Strips to plow, and bare strips to drill with the seeder. */ strips: number[]; drill: number[]; /** Strips ripe all over, for the harvester. */ cut: number[]; /** How many are ripe in strips that are waiting for the harvester. */ standing: number; /** Strips he leaves alone because a planter is in the way. */ blocked: number; planted: number };
export function needs(g: Garden, who: Worker = g.hand): Needs {
  const field = strips(g), mine = (i: number) => i < 0 || who.strips[i], inField = (b: Bed) => (b.box ? -1 : stripOf(b)), n: Needs = { dry: [], ripe: [], count: none(), crates: [...g.barrels.values()].filter((b) => total(b.crate)), crated: 0, empty: { tomato: [], corn: [], carrot: [], potato: [], onion: [], lettuce: [], strawberry: [] }, patch: undug(g, PATCH), strips: field.filter((s, i) => mine(i) && !s.blocked && s.dug < s.size && undug(g, stripBeds(s.z)).length).map((s) => s.z), drill: FIELD.some((c) => who.jobs[c]) ? field.filter((s, i) => mine(i) && s.bare).map((s) => s.z) : [], cut: [], standing: 0, blocked: field.filter((s) => s.blocked).length, planted: 0 }, hooked = hookups(g);
  const rows = STRIPS.map(() => ({ grown: 0, ripe: 0, crop: null as CropId | null }));
  for (const b of n.crates) n.crated += total(b.crate);
  for (const b of g.beds.values()) {
    const own = mine(inField(b));
    if (!b.plant) { if (own) n.empty[cropFor(b, who.jobs)].push(b); continue; }
    n.planted++;
    const ripe = ripeCount(b.plant), { rest } = CROPS[b.plant.crop];
    // a crop with one harvest wants no more water once all that is left of it is ripe
    if (own && b.wet < THIRSTY && (b.box || !field[stripOf(b)]?.watered) && !(rest === null && ripe === b.plant.set.filter((s) => s < GONE).length)) n.dry.push(b);
    const row = b.box || rest !== null ? undefined : rows[stripOf(b)];
    if (row) { row.grown++; row.crop = b.plant.crop; if (ripe && ripe === b.plant.set.filter((s) => s < GONE).length) row.ripe++; }
    const barrel = hooked.get(b);
    if (ripe && own) { if (!barrel || total(barrel.crate) >= CRATE) n.ripe.push(b); n.count[b.plant.crop] += ripe; }
  }
  // a strip full of one harvest is the harvester's. It goes once nearly all of it is ripe, and so are the others of its crop, so one trip does them all
  const tall = rows.map((r, i) => !field[i].blocked && r.grown >= field[i].size * MOST), done = rows.map((r, i) => tall[i] && r.ripe >= r.grown * 0.95);
  n.cut = STRIPS.filter((_, i) => mine(i) && done[i] && rows.every((r, j) => !tall[j] || done[j] || r.crop !== rows[i].crop));
  // and nobody picks by hand what somebody will cut
  const cuts = STRIPS.map((_, i) => tall[i] && workers(g).some((w) => w.jobs.harvest && w.strips[i]));
  if (cuts.some(Boolean)) n.ripe = n.ripe.filter((b) => { const byHand = b.box || CROPS[b.plant!.crop].rest !== null || !cuts[stripOf(b)]; if (!byHand) n.standing += ripeCount(b.plant!); return byHand; });
  return n;
}

/** How the kitchen at the market is doing. */
export function kitchenReport(g: Garden): string {
  const k = kitchenWork(g), grilling = g.kitchen.grill.filter(Boolean).length + Number(!!g.kitchen.pot), food = [...FISH, ...MEALS].filter((f) => g.kitchen.out[f]).map((f) => some(g.kitchen.out[f], ...FOOD[f].name)).join(', ');
  return [k.off && `${k.off} done${stewDone(g.kitchen) ? ', with the stew' : ' on the grill'}`, grilling > k.off && `${grilling - k.off} cooking`, food && `Out: ${food}`].filter(Boolean).join(', ') || (k.on + k.salads ? 'Enough at the stand to start cooking' : 'Cooks fish, and whatever else the stand has more than 10 of');
}
const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const list = (g: Goods) => CROP_IDS.filter((c) => g[c]).map((c) => some(g[c], ...CROP_NAME[c])).join(', ').replace(/, ([^,]*)$/, ' and $1');
/** One line for each job, and whether it wants doing. */
export function report(g: Garden, n = needs(g), who: Worker = g.hand): Record<Job, { text: string; wants: boolean }> {
  const { shelf, box } = g.stand, load = list(who.load), { jobs } = who, sharing = FIELD.some((c) => jobs[c]), mixing = GARDEN.some((c) => jobs[sowing(c)]);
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
  const { truck, trailer, tank } = g.hand.grain, cut = total(tank) + total(truck) + total(trailer), byHand = total(n.count) - n.standing;
  const packs = KEPT.reduce((s, c) => s + Math.floor(g.storage.loose[c] / CRATEFUL), 0), packed = waiting(g);
  return {
    pack: { text: !has(g, 'storage') ? 'Build the farm storage first, by the red barn' : [packs && `Enough stored for ${some(packs, 'crate')}`, packed && `${packed} packed, waiting for the store`].filter(Boolean).join(', ') || `Nothing to pack. A crate takes ${CRATEFUL} of one thing`, wants: packs > 0 },
    hens: { text: !has(g, 'coop') ? 'Build the chicken coop first, by the garden' : `${g.coop.nests ? some(g.coop.nests, 'egg') : 'No eggs'} in the nests, ${feedLeft(g.coop) ? `corn for ${some(g.coop.meals, 'more egg')}` : 'and the feeder is empty'}`, wants: henWork(g) !== null || (has(g, 'coop') && !g.coop.meals) },
    dig: { text: n.patch.length ? `${some(n.patch.length, 'bed')} left to dig in the corner by the barn` : 'The corner by the barn is dug', wants: n.patch.length > 0 },
    plow: { text: (n.strips.length ? `${some(n.strips.length, 'strip')} to plow with the tractor` : n.blocked ? 'The rest is plowed' : 'The field is plowed') + (n.blocked ? `. A planter is in the way of ${n.blocked}` : ''), wants: n.strips.length > 0 },
    plant: garden('tomato'), lettuce: garden('lettuce'), strawberry: garden('strawberry'),
    corn: field('corn'), carrot: field('carrot'), potato: field('potato'), onion: field('onion'),
    water: { text: n.dry.length ? `${some(n.dry.length, 'plant')} dry` : g.sprinklers.some(Boolean) ? 'The sprinklers are on' : n.planted ? 'Every plant has water' : 'No plants yet', wants: n.dry.length > 0 },
    harvest: { text: cut ? `${cut.toLocaleString('en-US')} cut, waiting to be brought in` : n.cut.length ? `${some(n.cut.length, 'strip')} ripe, ready for the harvester` : 'No strip of the field is ripe all over yet', wants: cut > 0 || n.cut.length > 0 },
    pick: { text: [byHand && (n.standing ? `${byHand.toLocaleString('en-US')} ripe` : `${list(n.count)} ripe`), n.crated && `${n.crated} in planter crates`].filter(Boolean).join(', ') || 'Nothing ripe yet', wants: n.ripe.length > 0 || n.crated > 0 },
    stand: { text: `${out ? `Out: ${out}` : 'Nothing out to sell'}${load ? `, ${load} in the basket` : ''}${box ? `, $${box} in the box` : ''}`, wants: total(shelf) < 15 || box >= 20 },
  };
}
