/**
 * The save file, kept in the player's own browser. It says what each plant is and when it was planted, never its shape, and it
 * names the square mile everything is in. Old saves must always load: when the format changes, raise VERSION and add a step to `upgrade`.
 */
import { openDB } from 'idb';
import { COLUMNS, COOK, DEEP, FISH, FOOD_IDS, STRINGER, newKitchen, sellFood, type Foods, type Grilling } from './kitchen';
import { KINDS } from '../animals/kinds';
import { GARMENTS, HUNT_JOBS, MEAT_BAG, newHunt, wear, type Hunt } from './hunt';
import { PRODUCT_IDS, type ProductId } from './market';
import { JOBS, newHand, type Job } from './needs';
import { CRATE, MOST_BARRELS, type Barrel } from './planters';
import { STORE as ROOM, newStand, sellWhileAway } from './stand';
import { BASKET, CROPS, CROP_IDS, DRY_HOURS, MOST_BEDS, bedKey, newGarden, none, type CropId, type Garden, type Goods } from './garden';

export const VERSION = 9, SQUARE = '0,0';
type SavedBed = { x: number; z: number; wet: number; plant: { crop: string; planted: number; grown: number; set: number[] } | null; box?: true };
export type SaveFile = {
  version: number;
  /** The real date and time it was saved. */
  savedAt: string;
  hours: number;
  basket: Goods;
  /** Since version 2. Counted by crop since version 3. */
  stand: { shelf: Goods; box: number; cash: number; since: Goods; /** Since version 9: what is not being sold. */ held: ProductId[] };
  hand: { jobs: Record<Job, boolean>; load: Goods };
  /** Since version 7. */
  kitchen: { fish: { bluegill: number; pike: number }; grill: Grilling[]; out: Foods; since: Foods };
  /** Since version 8. */
  hunt: Hunt;
  /** By square mile, positions inside it. */
  squares: Record<string, { beds: SavedBed[]; /** Since version 4. */ barrels: Barrel[] }>;
};

const round = (n: number) => Math.round(n * 1000) / 1000;
const byCrop = (f: (c: CropId) => number): Goods => { const g = none(); for (const c of CROP_IDS) g[c] = f(c); return g; };
export const pack = (g: Garden, now: Date): SaveFile => ({
  version: VERSION, savedAt: now.toISOString(), hours: round(g.hours), basket: { ...g.basket },
  stand: { ...g.stand, shelf: { ...g.stand.shelf }, since: byCrop((c) => round(g.stand.since[c])), held: [...g.stand.held] }, hand: { jobs: { ...g.hand.jobs }, load: { ...g.hand.load } },
  kitchen: { fish: { ...g.kitchen.fish }, grill: g.kitchen.grill.map((s) => s && { what: s.what, done: round(s.done) }), out: { ...g.kitchen.out }, since: Object.fromEntries(FOOD_IDS.map((f) => [f, round(g.kitchen.since[f])])) as Foods },
  hunt: structuredClone(g.hunt),
  squares: { [SQUARE]: { beds: [...g.beds.values()].map((b) => ({ x: b.x, z: b.z, wet: round(b.wet), plant: b.plant && { crop: b.plant.crop, planted: round(b.plant.planted), grown: round(b.plant.grown), set: b.plant.set.map(round) }, ...(b.box && { box: true as const }) })), barrels: [...g.barrels.values()].map((b) => ({ x: b.x, z: b.z, crate: { ...b.crate } })) } },
});

/** Old formats, brought up to date one version at a time. */
const upgrade = (f: SaveFile): SaveFile => {
  if (f.version > VERSION) throw new Error(`this save is from a newer game (version ${f.version})`);
  if (f.version < 2) f = { ...f, version: 2, stand: newStand(), hand: newHand() }; // the stand and the farmhand came in
  if (f.version < 3) { // corn came in, so everything that counted tomatoes counts by crop
    const { stand: s, hand: h } = f, only = (v: unknown): Goods => (typeof v === 'number' ? { ...none(), tomato: v } : { ...none(), ...(v as Goods) });
    f = { ...f, version: 3, stand: { ...s, shelf: only(s?.shelf), since: only(s?.since) }, hand: { load: only(h?.load), jobs: { ...h?.jobs, corn: h?.jobs?.plant === true } } }; // whoever planted now plants both
  }
  if (f.version < 4) f = { ...f, version: 4, squares: Object.fromEntries(Object.entries(f.squares ?? {}).map(([k, s]) => [k, { ...s, barrels: [] }])) }; // planters came in
  if (f.version < 5) f = { ...f, version: 5 }; // carrots and potatoes came in: a crop a save does not name counts as none
  if (f.version < 6) f = { ...f, version: 6 }; // onions, lettuce and strawberries, the same way
  if (f.version < 7) f = { ...f, version: 7, kitchen: newKitchen() }; // the kitchen and fishing came in
  if (f.version < 8) f = { ...f, version: 8, hunt: newHunt() }; // hunting came in
  if (f.version < 9) f = { ...f, version: 9, stand: { ...f.stand, held: [] } }; // the market came in, where you can stop selling something
  return f;
};

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
export function unpack(file: SaveFile): Garden {
  const f = upgrade(file), g = newGarden();
  g.hours = num(f.hours, 0, 1e9, 0);
  const whole = (v: unknown, hi: number) => Math.round(num(v, 0, hi, 0));
  g.stand = { shelf: none(), box: whole(f.stand?.box, 1e9), cash: whole(f.stand?.cash, 1e9), since: none(), held: PRODUCT_IDS.filter((p) => f.stand?.held?.includes?.(p)) };
  for (const c of CROP_IDS) {
    g.stand.shelf[c] = whole(f.stand?.shelf?.[c], ROOM); g.stand.since[c] = num(f.stand?.since?.[c], 0, 1, 0);
    g.basket[c] = whole(f.basket?.[c], BASKET); g.hand.load[c] = whole(f.hand?.load?.[c], BASKET);
  }
  for (const id of FOOD_IDS) { g.kitchen.out[id] = whole(f.kitchen?.out?.[id], ROOM); g.kitchen.since[id] = num(f.kitchen?.since?.[id], 0, 1, 0); }
  for (const id of FISH) g.kitchen.fish[id] = whole(f.kitchen?.fish?.[id], STRINGER);
  for (let i = 0; i < COLUMNS.length * DEEP; i++) { const s = f.kitchen?.grill?.[i], what = FOOD_IDS.find((id) => id === s?.what); if (s && what) g.kitchen.grill[i] = { what, done: num(s.done, 0, COOK, 0) }; }
  const { hunt } = g, h = f.hunt;
  hunt.meat = whole(h?.meat, MEAT_BAG); hunt.hunter.meat = whole(h?.hunter?.meat, 1000);
  for (const k of KINDS) { hunt.furs[k] = whole(h?.furs?.[k], ROOM); hunt.hunter.furs[k] = whole(h?.hunter?.furs?.[k], 1000); }
  for (const j of HUNT_JOBS) hunt.hunter.jobs[j] = h?.hunter?.jobs?.[j] === true;
  hunt.made = GARMENTS.filter((m) => h?.made?.includes(m));
  for (const m of GARMENTS) if (h?.wear?.includes(m)) wear(hunt, m, true);
  for (const j of JOBS) g.hand.jobs[j] = f.hand?.jobs?.[j] === true;
  for (const b of f.squares?.[SQUARE]?.beds ?? []) {
    if (!Number.isInteger(b?.x) || !Number.isInteger(b?.z) || g.beds.size >= MOST_BEDS) continue;
    const p = b.plant, crop = p && CROP_IDS.find((c) => c === p.crop) as CropId | undefined;
    g.beds.set(bedKey(b.x, b.z), {
      x: b.x, z: b.z, wet: num(b.wet, 0, 1, 0),
      plant: p && crop ? { crop, planted: num(p.planted, 0, 1e9, 0), grown: num(p.grown, 0, 1e9, 0), set: Array.from({ length: CROPS[crop].spots }, (_, i) => num(p.set?.[i], 0, 1e9, DRY_HOURS)) } : null,
      ...(b.box === true && { box: true as const }),
    });
  }
  for (const b of f.squares?.[SQUARE]?.barrels ?? []) {
    if (!Number.isInteger(b?.x) || !Number.isInteger(b?.z) || g.barrels.size >= MOST_BARRELS || g.beds.has(bedKey(b.x, b.z))) continue;
    g.barrels.set(bedKey(b.x, b.z), { x: b.x, z: b.z, crate: byCrop((c) => whole(b.crate?.[c], CRATE)) });
  }
  return g;
}

const DB = 'open-most-days', STORE = 'saves', SLOT = 'farm';
const open = () => openDB(DB, 1, { upgrade(d) { d.createObjectStore(STORE); } });

/** The saved farm, or null if there is none. A save that cannot be read throws, so it is never quietly written over. */
export async function loadFarm(): Promise<Garden | null> {
  const db = await open();
  try { const f = (await db.get(STORE, SLOT)) as SaveFile | undefined; 
    if (!f) return null;
    const g = unpack(f);
    const away = Date.now() - Date.parse(f.savedAt);
    sellWhileAway(g.stand, away); sellFood(g.kitchen, g.stand, away / 60_000); // the stand stayed open
    return g;
  } finally { db.close(); }
}
export async function saveFarm(g: Garden): Promise<void> {
  const db = await open();
  try { await db.put(STORE, pack(g, new Date()), SLOT); } finally { db.close(); }
}
/** The save exactly as it is stored, even one this game cannot read. For the report. */
export async function rawFarm(): Promise<unknown> {
  const db = await open();
  try { return (await db.get(STORE, SLOT)) ?? null; } finally { db.close(); }
}
/** Start over with no farm. The old one is set aside, so a slip of the keys can be undone. */
export async function clearFarm(): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(STORE, 'readwrite'), old = await tx.store.get(SLOT);
    if (old) { await tx.store.put(old, 'farm-before'); await tx.store.delete(SLOT); }
    await tx.done;
  } finally { db.close(); }
}
