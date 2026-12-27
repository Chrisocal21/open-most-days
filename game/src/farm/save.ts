/**
 * The save file, kept in the player's own browser. It says what each plant is and when it was planted, never its shape, and it
 * names the square mile everything is in. Old saves must always load: when the format changes, raise VERSION and add a step to `upgrade`.
 */
import { openDB } from 'idb';
import { JOBS, newHand, type Job } from './needs';
import { SHELF, newStand, sellWhileAway } from './stand';
import { BASKET, DRY_HOURS, MOST_BEDS, SPOTS, bedKey, newGarden, type Garden } from './garden';

export const VERSION = 2, SQUARE = '0,0';
type SavedBed = { x: number; z: number; wet: number; plant: { crop: string; planted: number; grown: number; set: number[] } | null };
export type SaveFile = {
  version: number;
  /** The real date and time it was saved. */
  savedAt: string;
  hours: number;
  basket: { tomato: number };
  /** Since version 2. */
  stand: { shelf: number; box: number; cash: number; since: number };
  hand: { jobs: Record<Job, boolean>; load: number };
  /** By square mile, positions inside it. */
  squares: Record<string, { beds: SavedBed[] }>;
};

const round = (n: number) => Math.round(n * 1000) / 1000;
export const pack = (g: Garden, now: Date): SaveFile => ({
  version: VERSION, savedAt: now.toISOString(), hours: round(g.hours), basket: { ...g.basket },
  stand: { ...g.stand, since: round(g.stand.since) }, hand: { jobs: { ...g.hand.jobs }, load: g.hand.load },
  squares: { [SQUARE]: { beds: [...g.beds.values()].map((b) => ({ x: b.x, z: b.z, wet: round(b.wet), plant: b.plant && { crop: b.plant.crop, planted: round(b.plant.planted), grown: round(b.plant.grown), set: b.plant.set.map(round) } })) } },
});

/** Old formats, brought up to date one version at a time. */
const upgrade = (f: SaveFile): SaveFile => {
  if (f.version > VERSION) throw new Error(`this save is from a newer game (version ${f.version})`);
  if (f.version < 2) f = { ...f, version: 2, stand: newStand(), hand: newHand() }; // the stand and the farmhand came in
  return f;
};

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
export function unpack(file: SaveFile): Garden {
  const f = upgrade(file), g = newGarden();
  g.hours = num(f.hours, 0, 1e9, 0);
  g.basket.tomato = Math.round(num(f.basket?.tomato, 0, BASKET, 0));
  const whole = (v: unknown, hi: number) => Math.round(num(v, 0, hi, 0));
  g.stand = { shelf: whole(f.stand?.shelf, SHELF), box: whole(f.stand?.box, 1e9), cash: whole(f.stand?.cash, 1e9), since: num(f.stand?.since, 0, 1, 0) };
  g.hand.load = whole(f.hand?.load, BASKET);
  for (const j of JOBS) g.hand.jobs[j] = f.hand?.jobs?.[j] === true;
  for (const b of f.squares?.[SQUARE]?.beds ?? []) {
    if (!Number.isInteger(b?.x) || !Number.isInteger(b?.z) || g.beds.size >= MOST_BEDS) continue;
    const p = b.plant?.crop === 'tomato' && b.plant;
    g.beds.set(bedKey(b.x, b.z), {
      x: b.x, z: b.z, wet: num(b.wet, 0, 1, 0),
      plant: p ? { crop: 'tomato', planted: num(p.planted, 0, 1e9, 0), grown: num(p.grown, 0, 1e9, 0), set: Array.from({ length: SPOTS }, (_, i) => num(p.set?.[i], 0, 1e9, DRY_HOURS)) } : null,
    });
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
    sellWhileAway(g.stand, Date.now() - Date.parse(f.savedAt)); // the stand stayed open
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
