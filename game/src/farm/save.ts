/**
 * The save file, kept in the player's own browser. It says what each plant is and when it was planted, never its shape, and it
 * names the square mile everything is in. Old saves must always load: when the format changes, raise VERSION and add a step to `upgrade`.
 */
import { openDB } from 'idb';
import { COLUMNS, COOK, CUT_IDS, DEEP, FILLET_IDS, FISH, FOOD_IDS, SMOKABLE, SMOKED, STRINGER, newKitchen, type Foods, type Grilling } from './kitchen';
import { KINDS } from '../animals/kinds';
import { BUILD_IDS, IN_GARAGE, has, type BuildId } from './base';
import { placeable, type Sites } from './blueprint';
import { newCar, type Pose } from './car';
import { BEDS, newCargo, restow, type Cargo } from './cargo';
import { BUTCHERY, DRYING, HOOKS, PARTS, newButcher, type ButcherShop } from './butcher';
import { EGG_BASKET, FEEDER_HOLDS, NESTS_HOLD, PER_CORN, EVERY, SACK, newCoop, type Coop } from './coop';
import { FISHER_IDS, FISHES_WELL, FISH_JOBS, newFishers, type FisherId, type FishWork } from './fishers';
import { ICE_HOLDS, TRAYS, newFishShed, type FishShed } from './fishShed';
import { COLLECTS, CRATE_HOLDS, LONG, ROWS, newHydro, type Hydro } from './hydro';
import { PLOT_IDS, type PlotId } from './property';
import { ROUND, newShed, type HuntShed } from './huntShed';
import { GAME_BAG, GARMENTS, HUNTER_IDS, HUNT_JOBS, MEAT_BAG, newHunt, wear, type Furs, type Hunt } from './hunt';
import { PRODUCT_IDS, type ProductId } from './market';
import { FIREBOX, HANGERS, SMOKE_BAG, SMOKING, WOODPILE, newSmokehouse, type Smokehouse } from './smokehouse';
import { TUNE_IDS, type TuneId } from './garage';
import { SILO_HOLDS, newSilos, type Silos } from './silos';
import { KEPT, STORAGE_HOLDS, VISITS, newStorage, type Storage } from './storage';
import { GOOD_AT, JOBS, MATE_IDS, newHand, newMates, type Grain, type Job, type Mate, type MateId } from './needs';
import { movedOver } from './field';
import { settle } from './machines';
import { CRATE, MOST_BARRELS, type Barrel } from './planters';
import { STORE as ROOM, newClerk, newStand, type Clerk } from './stand';
import { BASKET, CROPS, CROP_IDS, DRY_HOURS, MOST_BEDS, away, bedKey, newGarden, none, type CropId, type Garden, type Goods } from './garden';

export const VERSION = 32, SQUARE = '0,0';
type SavedBed = { x: number; z: number; wet: number; plant: { crop: string; planted: number; grown: number; set: number[] } | null; box?: true };
export type SaveFile = {
  version: number;
  /** The real date and time it was saved. */
  savedAt: string;
  hours: number;
  basket: Goods;
  /** Since version 2. Counted by crop since version 3. */
  stand: { shelf: Goods; box: number; cash: number; since: Goods; /** Since version 12. */ sold: Goods; /** Since version 9: what is not being sold. */ held: ProductId[] };
  hand: { jobs: Record<Job, boolean>; load: Goods; /** Since version 15. */ grain: Grain; /** Since version 24: which strips of the field are his. */ strips: boolean[] };
  /** Since version 24: the farmhands you can hire. */
  mates: Record<MateId, Mate>;
  /** Since version 7. */
  kitchen: { fish: { bluegill: number; pike: number }; grill: Grilling[]; /** Since version 11, with `sold`. */ pot: { done: number } | null; out: Foods; since: Foods; sold: Foods };
  /** Since version 8. Whole animals and cuts since version 11; before that it was all just meat. The hunters you can hire since version 25. */
  hunt: Hunt;
  /** Since version 10. */
  clerk: Clerk;
  /** Since version 11. */
  butcher: ButcherShop;
  /** Since version 13. */
  smoke: Smokehouse;
  /** Since version 16: what stands at the home base. */
  built: BuildId[];
  /** Since version 30: where the buildings you place yourself stand. One that is built and not named here stands where it always has. */
  sites: Sites;
  /** Since version 31: the land you have bought. */
  land: PlotId[];
  /** Since version 32: how much of the bridge over the creek is mended, or null. */
  bridge: number | null;
  /** Since version 17. */
  silos: Silos;
  /** Since version 18. */
  storage: Storage;
  /** Since version 19. */
  tuned: TuneId[];
  /** Since version 20. */
  shed: HuntShed;
  /** Since version 21. */
  fishShed: FishShed;
  /** Since version 22. */
  hydro: Hydro;
  /** Since version 23. */
  coop: Coop;
  /** Since version 26: where your El Cajon stands. */
  car: Pose;
  /** Since version 27: what stands in the beds of the car and the two pickups. */
  cargo: Cargo;
  /** Since version 28: those who fish for you. */
  fishers: Record<FisherId, FishWork>;
  /** By square mile, positions inside it. */
  squares: Record<string, { beds: SavedBed[]; /** Since version 4. */ barrels: Barrel[] }>;
};

const round = (n: number) => Math.round(n * 1000) / 1000;
const byCrop = (f: (c: CropId) => number): Goods => { const g = none(); for (const c of CROP_IDS) g[c] = f(c); return g; };
const packShop = (s: ButcherShop): ButcherShop => ({ ...structuredClone(s), part: round(s.part), rack: s.rack.map((h) => h && { kind: h.kind, done: round(h.done) }) });
export const pack = (g: Garden, now: Date): SaveFile => ({
  version: VERSION, savedAt: now.toISOString(), hours: round(g.hours), basket: { ...g.basket },
  stand: { ...g.stand, shelf: { ...g.stand.shelf }, since: byCrop((c) => round(g.stand.since[c])), sold: { ...g.stand.sold }, held: [...g.stand.held] }, hand: { jobs: { ...g.hand.jobs }, load: { ...g.hand.load }, grain: structuredClone(g.hand.grain), strips: [...g.hand.strips] }, mates: structuredClone(g.mates),
  kitchen: { fish: { ...g.kitchen.fish }, grill: g.kitchen.grill.map((s) => s && { what: s.what, done: round(s.done) }), pot: g.kitchen.pot && { done: round(g.kitchen.pot.done) }, sold: { ...g.kitchen.sold }, out: { ...g.kitchen.out }, since: Object.fromEntries(FOOD_IDS.map((f) => [f, round(g.kitchen.since[f])])) as Foods },
  hunt: structuredClone(g.hunt), clerk: { ...g.clerk }, butcher: packShop(g.butcher), shed: { ...packShop(g.shed), next: round(g.shed.next) }, fishShed: { ...structuredClone(g.fishShed), part: round(g.fishShed.part) },
  smoke: { ...structuredClone(g.smoke), fire: round(g.smoke.fire), hooks: g.smoke.hooks.map((h) => h && { what: h.what, done: round(h.done) }) },
  hydro: { ...g.hydro, crate: { ...g.hydro.crate }, next: round(g.hydro.next), rows: g.hydro.rows.map((r) => r.map((p) => ({ crop: p.crop, planted: round(p.planted), grown: round(p.grown), set: p.set.map(round) }))) },
  coop: { ...g.coop, part: round(g.coop.part) }, built: [...g.built], land: [...g.land], bridge: g.bridge === null ? null : round(g.bridge), sites: Object.fromEntries(Object.entries(g.sites).map(([id, s]) => [id, { x: round(s.x), z: round(s.z), yaw: round(s.yaw), up: round(s.up) }])), car: { x: round(g.car.x), z: round(g.car.z), yaw: round(g.car.yaw) }, cargo: structuredClone(g.cargo), fishers: structuredClone(g.fishers), silos: { ...g.silos }, storage: { ...structuredClone(g.storage), next: round(g.storage.next) }, tuned: [...g.tuned],
  squares: { [SQUARE]: { beds: [...g.beds.values()].map((b) => ({ x: b.x, z: b.z, wet: round(b.wet), plant: b.plant && { crop: b.plant.crop, planted: round(b.plant.planted), grown: round(b.plant.grown), set: b.plant.set.map(round) }, ...(b.box && { box: true as const }) })), barrels: [...g.barrels.values()].map((b) => ({ x: b.x, z: b.z, crate: { ...b.crate } })) } },
});

/** Old formats, brought up to date one version at a time. */
const upgrade = (f: SaveFile): SaveFile => {
  if (f.version > VERSION) throw new Error(`this save is from a newer game (version ${f.version})`);
  if (f.version < 2) f = { ...f, version: 2, stand: newStand(), hand: newHand() }; // the stand and the farmhand came in
  if (f.version < 3) { // corn came in, so everything that counted tomatoes counts by crop
    const { stand: s, hand: h } = f, only = (v: unknown): Goods => (typeof v === 'number' ? { ...none(), tomato: v } : { ...none(), ...(v as Goods) });
    f = { ...f, version: 3, stand: { ...s, shelf: only(s?.shelf), since: only(s?.since) }, hand: { ...h, load: only(h?.load), jobs: { ...h?.jobs, corn: h?.jobs?.plant === true } } }; // whoever planted now plants both
  }
  if (f.version < 4) f = { ...f, version: 4, squares: Object.fromEntries(Object.entries(f.squares ?? {}).map(([k, s]) => [k, { ...s, barrels: [] }])) }; // planters came in
  if (f.version < 5) f = { ...f, version: 5 }; // carrots and potatoes came in: a crop a save does not name counts as none
  if (f.version < 6) f = { ...f, version: 6 }; // onions, lettuce and strawberries, the same way
  if (f.version < 7) f = { ...f, version: 7, kitchen: newKitchen() }; // the kitchen and fishing came in
  if (f.version < 8) f = { ...f, version: 8, hunt: newHunt() }; // hunting came in
  if (f.version < 9) f = { ...f, version: 9, stand: { ...f.stand, held: [] } }; // the market came in, where you can stop selling something
  if (f.version < 10) f = { ...f, version: 10, clerk: newClerk() }; // the store worker came in
  if (f.version < 11) { // the butcher shop came in: plain meat is stew meat now, and what the hunter had on his back goes where he was taking it
    type Old = { meat?: number; hunter?: { meat?: number; furs?: Partial<Furs>; jobs?: Hunt['hunter']['jobs'] } };
    const h = f.hunt as unknown as Old & Hunt, n = newHunt(), furs = { ...n.furs, ...h?.furs }, out = { ...f.kitchen?.out }, whole = (v: unknown) => num(v, 0, ROOM, 0);
    for (const k of KINDS) furs[k] = whole(furs[k]) + whole(h?.hunter?.furs?.[k]);
    out.meat = whole(out.meat) + whole(h?.hunter?.meat);
    f = { ...f, version: 11, butcher: newButcher(), kitchen: { ...f.kitchen, out, pot: null, sold: newKitchen().sold }, hunt: { ...n, ...h, furs, cuts: { ...n.cuts, meat: whole(h?.meat) }, hunter: { jobs: { ...n.hunter.jobs, ...h?.hunter?.jobs }, game: n.hunter.game } } };
  }
  if (f.version < 12) f = { ...f, version: 12 }; // crops sold are counted: an older save starts at none
  if (f.version < 13) f = { ...f, version: 13, smoke: newSmokehouse() }; // the smokehouse came in
  if (f.version < 14) f = { ...f, version: 14 }; // bears came in: what an older save does not name counts as none
  if (f.version < 15) f = { ...f, version: 15, hand: { ...f.hand, grain: newHand().grain, jobs: { ...f.hand?.jobs, harvest: f.hand?.jobs?.pick === true } } }; // the harvester came in: whoever picked the field now cuts it
  if (f.version < 16) f = { ...f, version: 16, built: [] }; // the home base came in
  if (f.version < 17) f = { ...f, version: 17, silos: newSilos() }; // the grain silos came in
  if (f.version < 18) f = { ...f, version: 18, storage: newStorage() }; // the farm storage came in
  if (f.version < 19) f = { ...f, version: 19, tuned: [] }; // the garage came in
  if (f.version < 20) f = { ...f, version: 20, shed: newShed() }; // the hunting shed came in
  if (f.version < 21) f = { ...f, version: 21, fishShed: newFishShed() }; // the fishing shed came in, and fillets with it
  if (f.version < 22) f = { ...f, version: 22, hydro: newHydro() }; // the hydroponic house came in
  if (f.version < 23) f = { ...f, version: 23, coop: newCoop() }; // the hens came in, and eggs with them
  if (f.version < 24) f = { ...f, version: 24, hand: { ...f.hand, strips: newHand().strips }, mates: newMates() }; // Owen and Tess came in, and strips of the field for each
  if (f.version < 25) f = { ...f, version: 25, hunt: { ...f.hunt, more: newHunt().more } }; // Reed and Mae came in. The field's strips grew too: the beds in them stay as they are
  if (f.version < 26) f = { ...f, version: 26, car: Array.isArray(f.built) && f.built.includes('garage') ? { ...IN_GARAGE } : newCar() }; // the El Cajon came in: in the garage if you have one
  if (f.version < 27) f = { ...f, version: 27, cargo: newCargo() }; // the pickups came in
  if (f.version < 28) f = { ...f, version: 28, fishers: newFishers() }; // Earl came in
  if (f.version < 29) f = { ...f, version: 29, squares: Object.fromEntries(Object.entries(f.squares ?? {}).map(([k, s]) => [k, { ...s, beds: (s?.beds ?? []).map(movedOver), barrels: (s?.barrels ?? []).map(movedOver) }])) }; // the garden you work by hand moved out of the corner of the field, with all that was in it
  if (f.version < 30) f = { ...f, version: 30, sites: {} }; // the fishing shed can stand where you like. One you have stays where it is
  if (f.version < 31) f = { ...f, version: 31, land: [] }; // buying land came in
  if (f.version < 32) f = { ...f, version: 32, bridge: null }; // you can mend the bridge
  return f;
};

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
export function unpack(file: SaveFile): Garden {
  const f = upgrade(file), g = newGarden();
  g.hours = num(f.hours, 0, 1e9, 0);
  const c = f.car; // one it cannot make sense of is back on the drive
  if (c && [c.x, c.z, c.yaw].every(Number.isFinite) && Math.max(Math.abs(c.x), Math.abs(c.z)) < 800) g.car = { x: c.x, z: c.z, yaw: c.yaw % (Math.PI * 2) };
  for (const t of ['car', 'pickup', 'hunters'] as const) g.cargo[t] = restow(BEDS[t], f.cargo?.[t]);
  const whole = (v: unknown, hi: number) => Math.round(num(v, 0, hi, 0));
  g.stand = { shelf: none(), box: whole(f.stand?.box, 1e9), cash: whole(f.stand?.cash, 1e9), since: none(), sold: none(), held: PRODUCT_IDS.filter((p) => f.stand?.held?.includes?.(p)) };
  for (const c of CROP_IDS) {
    g.stand.shelf[c] = whole(f.stand?.shelf?.[c], ROOM); g.stand.since[c] = num(f.stand?.since?.[c], 0, 1, 0); g.stand.sold[c] = whole(f.stand?.sold?.[c], 1e9);
    g.basket[c] = whole(f.basket?.[c], BASKET);
    for (const m of ['tank', 'truck', 'trailer'] as const) g.hand.grain[m][c] = whole(f.hand?.grain?.[m]?.[c], ROOM);
  }
  settle(g.hand.grain); // the machines are parked again, so what was still in the tank goes where it was going
  for (const id of FOOD_IDS) { g.kitchen.out[id] = whole(f.kitchen?.out?.[id], ROOM); g.kitchen.since[id] = num(f.kitchen?.since?.[id], 0, 1, 0); g.kitchen.sold[id] = whole(f.kitchen?.sold?.[id], 1e9); }
  if (f.kitchen?.pot) g.kitchen.pot = { done: num(f.kitchen.pot.done, 0, COOK, 0) };
  for (const id of FISH) g.kitchen.fish[id] = whole(f.kitchen?.fish?.[id], STRINGER);
  for (let i = 0; i < COLUMNS.length * DEEP; i++) { const s = f.kitchen?.grill?.[i], what = FOOD_IDS.find((id) => id === s?.what); if (s && what) g.kitchen.grill[i] = { what, done: num(s.done, 0, COOK, 0) }; }
  const { hunt } = g, h = f.hunt;
  for (const c of CUT_IDS) hunt.cuts[c] = whole(h?.cuts?.[c], MEAT_BAG);
  for (const k of KINDS) { hunt.furs[k] = whole(h?.furs?.[k], ROOM); hunt.dry[k] = whole(h?.dry?.[k], ROOM); hunt.game[k] = whole(h?.game?.[k], GAME_BAG); hunt.hunter.game[k] = whole(h?.hunter?.game?.[k], 1000); for (const id of HUNTER_IDS) hunt.more[id].game[k] = whole(h?.more?.[id]?.game?.[k], 1000); }
  for (const [shop, b] of [[g.butcher, f.butcher], [g.shed, f.shed]] as const) {
    for (const k of KINDS) { shop.in[k] = whole(b?.in?.[k], ROOM); shop.used[k] = whole(b?.used?.[k], 1e9); }
    for (const p of PARTS) { shop.out[p] = whole(b?.out?.[p], ROOM); shop.made[p] = whole(b?.made?.[p], 1e9); }
    shop.on = KINDS.find((k) => k === b?.on) ?? null;
    if (shop.on) { shop.step = whole(b.step, BUTCHERY.steps[shop.on].length - 1); shop.part = num(b.part, 0, 1, 0); }
    for (let i = 0; i < HOOKS; i++) { const s = b?.rack?.[i], kind = KINDS.find((k) => k === s?.kind); if (s && kind) shop.rack[i] = { kind, done: num(s.done, 0, DRYING, 0) }; }
    shop.cured = whole(b?.cured, 1e9);
  }
  g.butcher.hired = f.butcher?.hired === true; g.butcher.works = g.butcher.hired && f.butcher?.works !== false; g.shed.next = num(f.shed?.next, 0.001, ROUND, ROUND);
  const fs = g.fishShed, w = f.fishShed;
  let cold = ICE_HOLDS, load = TRAYS;
  fs.on = FISH.find((id) => id === w?.on) ?? null; if (fs.on) { fs.part = num(w.part, 0, 1, 0); cold--; }
  for (const id of FISH) cold -= fs.ice[id] = whole(w?.ice?.[id], cold);
  for (const id of FILLET_IDS) { cold -= fs.out[id] = whole(w?.out?.[id], cold); load -= fs.bag[id] = whole(w?.bag?.[id], load); fs.made[id] = whole(w?.made?.[id], 1e9); }
  for (const id of FISHER_IDS) {
    const m = g.fishers[id], was = f.fishers?.[id];
    let left = FISHES_WELL[id].holds, stack = TRAYS;
    m.hired = was?.hired === true;
    for (const j of FISH_JOBS) if (typeof was?.jobs?.[j] === 'boolean') m.jobs[j] = was.jobs[j];
    for (const k of FISH) left -= m.fish[k] = whole(was?.fish?.[k], left);
    for (const k of FILLET_IDS) stack -= m.trays[k] = whole(was?.trays?.[k], stack);
  }
  const { hydro } = g, y = f.hydro;
  Object.assign(hydro, { send: y?.send !== false, next: num(y?.next, 0, COLLECTS, COLLECTS), sold: whole(y?.sold, 1e9), earned: whole(y?.earned, 1e9) });
  let space = CRATE_HOLDS;
  for (const c of ROWS) space -= hydro.crate[c] = whole(y?.crate?.[c], space);
  if (Array.isArray(y?.rows) && y.rows.length === ROWS.length) hydro.rows = ROWS.map((crop, r) => Array.from({ length: LONG }, (_, i) => { const p = y.rows[r]?.[i]; return { crop, planted: num(p?.planted, 0, 1e9, 0), grown: num(p?.grown, 0, 1e9, 0), set: Array.from({ length: CROPS[crop].spots }, (_, k) => num(p?.set?.[k], 0, 1e9, DRY_HOURS)) }; }));
  const { coop } = g, e = f.coop;
  if (e) Object.assign(coop, { meals: whole(e.meals, FEEDER_HOLDS * PER_CORN), part: num(e.part, 0, EVERY, 0), nests: whole(e.nests, NESTS_HOLD), bag: whole(e.bag, EGG_BASKET), load: whole(e.load, 1000), sack: whole(e.sack, SACK), laid: whole(e.laid, 1e9) });
  const { smoke } = g, s = f.smoke;
  smoke.wood = whole(s?.wood, WOODPILE); smoke.fire = num(s?.fire, 0, FIREBOX, 0);
  for (const id of SMOKED) { smoke.bag[id] = whole(s?.bag?.[id], SMOKE_BAG); smoke.made[id] = whole(s?.made?.[id], 1e9); }
  for (let i = 0; i < HANGERS; i++) { const h = s?.hooks?.[i], what = SMOKABLE.find((id) => id === h?.what); if (h && what) smoke.hooks[i] = { what, done: num(h.done, 0, SMOKING, 0) }; }
  smoke.hired = s?.hired === true; smoke.works = smoke.hired && s?.works !== false; smoke.skip = SMOKABLE.filter((id) => Array.isArray(s?.skip) && s.skip.includes(id));
  for (const j of HUNT_JOBS) hunt.hunter.jobs[j] = h?.hunter?.jobs?.[j] === true;
  for (const id of HUNTER_IDS) { const m = hunt.more[id], was = h?.more?.[id]; m.hired = was?.hired === true; for (const j of HUNT_JOBS) m.jobs[j] = was?.jobs?.[j] === true; }
  hunt.made = GARMENTS.filter((m) => h?.made?.includes(m));
  for (const m of GARMENTS) if (h?.wear?.includes(m)) wear(hunt, m, true);
  g.built = BUILD_IDS.filter((id) => Array.isArray(f.built) && f.built.includes(id));
  for (const id of BUILD_IDS) {
    const s = f.sites?.[id];
    if (!s || !placeable(id) || ![s.x, s.z, s.yaw].every((n) => Number.isFinite(n) && Math.abs(n) < 800)) continue;
    const up = has(g, id) ? 1 : num(s.up, 0, 1, 0);
    g.sites[id] = { x: s.x, z: s.z, yaw: s.yaw, up };
    if (up >= 1 && !has(g, id)) g.built.push(id);
  }
  g.land = PLOT_IDS.filter((id) => Array.isArray(f.land) && f.land.includes(id));
  g.bridge = typeof f.bridge === 'number' && Number.isFinite(f.bridge) ? num(f.bridge, 0, 1, 0) : null;
  g.silos = { corn: whole(f.silos?.corn, SILO_HOLDS), keep: f.silos?.keep !== false, sold: whole(f.silos?.sold, 1e9), earned: whole(f.silos?.earned, 1e9) };
  g.tuned = TUNE_IDS.filter((id) => Array.isArray(f.tuned) && f.tuned.includes(id));
  const store = f.storage;
  Object.assign(g.storage, { keep: store?.keep !== false, next: num(store?.next, 0, VISITS, VISITS), sold: whole(store?.sold, 1e9), earned: whole(store?.earned, 1e9) });
  let left = STORAGE_HOLDS;
  for (const c of KEPT) { left -= g.storage.loose[c] = whole(store?.loose?.[c], left); g.storage.crates[c] = whole(store?.crates?.[c], ROOM); }
  g.clerk.works = f.clerk?.works !== false; g.clerk.cooks = f.clerk?.cooks !== false; // older saves do not say: he cooks
  for (const [w, from, most] of [[g.hand, f.hand, BASKET], ...MATE_IDS.map((id) => [g.mates[id], f.mates?.[id], GOOD_AT[id].holds] as const)] as const) {
    for (const j of JOBS) w.jobs[j] = from?.jobs?.[j] === true;
    w.strips = w.strips.map((_, i) => from?.strips?.[i] !== false);
    let room: number = most;
    for (const c of CROP_IDS) room -= w.load[c] = whole(from?.load?.[c], room);
  }
  for (const id of MATE_IDS) g.mates[id].hired = f.mates?.[id]?.hired === true;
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
    away(g, (Date.now() - Date.parse(f.savedAt)) / 60_000); // the market, the butcher shop and the smokehouse stayed open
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
