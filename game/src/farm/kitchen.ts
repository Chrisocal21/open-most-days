/**
 * The kitchen beside the stand, with nothing about how it looks: the grill, the stew pot, the cutting board, the fish you carry, and
 * the part of the market that sells fish, meat, meals and hides. A meal earns about twice what goes into it. Nothing ever burns.
 */
import type { Kind } from '../animals/kinds';
import type { CropId, Garden, Goods } from './garden';
import { BETWEEN, STORE, pace, type Stand } from './stand';

export type FishId = 'bluegill' | 'pike';
/** Cuts from the butcher shop. `meat` is stew meat: it was all there was before the shop. */
export type CutId = 'backstrap' | 'roast' | 'meat' | 'ground' | 'chop' | 'ribs' | 'belly' | 'rabbit';
export type MealId = 'roastcorn' | 'roastpotato' | 'salad' | 'grilledbluegill' | 'grilledpike' | 'steak' | 'ribplate' | 'burger' | 'stew';
/** Hides, raw and dried. Nobody eats them, but they sell by the same rule. */
export type HideId = 'deerhide' | 'rabbitfur' | 'boarhide' | 'bearhide' | 'drydeer' | 'dryrabbit' | 'dryboar' | 'drybear';
/** Smoked and dried at the smokehouse. */
export type SmokedId = 'jerky' | 'rabbitjerky' | 'smokedroast' | 'bacon' | 'smokedchop' | 'smokedribs' | 'smokedbluegill' | 'smokedpike';
/** Cleaned at the fishing shed, by the tray. */
export type FilletId = 'bluegillfillet' | 'pikefillet';
/** From the hens. */
export type EggId = 'egg';
export type FoodId = EggId | FishId | FilletId | CutId | MealId | HideId | SmokedId;
export const FISH: FishId[] = ['bluegill', 'pike'];
/** What each fish is cleaned into. The rules are in fishShed.ts. */
export const FILLETS: Record<FishId, FilletId> = { bluegill: 'bluegillfillet', pike: 'pikefillet' }, FILLET_IDS: FilletId[] = Object.values(FILLETS);
export const CUT_IDS: CutId[] = ['backstrap', 'belly', 'chop', 'roast', 'ribs', 'rabbit', 'meat', 'ground'];
export const MEALS: MealId[] = ['roastcorn', 'roastpotato', 'salad', 'grilledbluegill', 'grilledpike', 'steak', 'ribplate', 'burger', 'stew'];
export const RAW: Record<Kind, HideId> = { deer: 'deerhide', rabbit: 'rabbitfur', boar: 'boarhide', bear: 'bearhide' }, DRIED: Record<Kind, HideId> = { deer: 'drydeer', rabbit: 'dryrabbit', boar: 'dryboar', bear: 'drybear' };
export const HIDE_IDS: HideId[] = [...Object.values(RAW), ...Object.values(DRIED)];
/** What each thing turns into at the smokehouse. Its rules are in smokehouse.ts. */
export const SMOKES = { meat: 'jerky', rabbit: 'rabbitjerky', roast: 'smokedroast', belly: 'bacon', chop: 'smokedchop', ribs: 'smokedribs', bluegill: 'smokedbluegill', pike: 'smokedpike' } as const satisfies Partial<Record<FishId | CutId, SmokedId>>;
export type Smokable = keyof typeof SMOKES;
export const SMOKABLE = Object.keys(SMOKES) as Smokable[], SMOKED: SmokedId[] = Object.values(SMOKES);
export const FOOD_IDS: FoodId[] = ['egg', ...FISH, ...FILLET_IDS, ...CUT_IDS, ...MEALS, ...HIDE_IDS, ...SMOKED];
/** What to call one of them, and several; and dollars each. */
export const FOOD: Record<FoodId, { name: [string, string]; price: number }> = {
  egg: { name: ['egg', 'eggs'], price: 2 },
  bluegill: { name: ['bluegill', 'bluegill'], price: 4 }, pike: { name: ['pike', 'pike'], price: 12 },
  bluegillfillet: { name: ['tray of bluegill fillets', 'trays of bluegill fillets'], price: 6 }, pikefillet: { name: ['tray of pike fillets', 'trays of pike fillets'], price: 18 },
  roastcorn: { name: ['roast corn', 'roast corn'], price: 4 }, roastpotato: { name: ['roast potato', 'roast potatoes'], price: 2 }, salad: { name: ['salad', 'salads'], price: 12 },
  grilledbluegill: { name: ['grilled bluegill', 'grilled bluegill'], price: 8 }, grilledpike: { name: ['grilled pike', 'grilled pike'], price: 24 },
  backstrap: { name: ['backstrap', 'backstrap'], price: 12 }, belly: { name: ['pork belly', 'pork belly'], price: 10 }, chop: { name: ['chop', 'chops'], price: 9 }, roast: { name: ['roast', 'roasts'], price: 8 },
  ribs: { name: ['rack of ribs', 'racks of ribs'], price: 8 }, rabbit: { name: ['whole rabbit', 'whole rabbits'], price: 6 }, meat: { name: ['stew meat', 'stew meat'], price: 5 }, ground: { name: ['ground meat', 'ground meat'], price: 4 },
  steak: { name: ['grilled backstrap', 'grilled backstrap'], price: 24 }, ribplate: { name: ['rib plate', 'rib plates'], price: 16 }, burger: { name: ['burger', 'burgers'], price: 8 }, stew: { name: ['bowl of stew', 'bowls of stew'], price: 14 },
  jerky: { name: ['deer jerky', 'deer jerky'], price: 13 }, rabbitjerky: { name: ['rabbit jerky', 'rabbit jerky'], price: 15 }, smokedroast: { name: ['smoked roast', 'smoked roasts'], price: 20 }, bacon: { name: ['slab of bacon', 'slabs of bacon'], price: 25 },
  smokedchop: { name: ['smoked chop', 'smoked chops'], price: 22 }, smokedribs: { name: ['rack of smoked ribs', 'racks of smoked ribs'], price: 20 }, smokedbluegill: { name: ['smoked bluegill', 'smoked bluegill'], price: 10 }, smokedpike: { name: ['smoked pike', 'smoked pike'], price: 30 },
  deerhide: { name: ['deer hide', 'deer hides'], price: 15 }, rabbitfur: { name: ['rabbit fur', 'rabbit furs'], price: 5 }, boarhide: { name: ['boar hide', 'boar hides'], price: 12 }, bearhide: { name: ['bear hide', 'bear hides'], price: 60 },
  drydeer: { name: ['dried deer hide', 'dried deer hides'], price: 30 }, dryrabbit: { name: ['dried rabbit fur', 'dried rabbit furs'], price: 10 }, dryboar: { name: ['dried boar hide', 'dried boar hides'], price: 24 }, drybear: { name: ['dried bear hide', 'dried bear hides'], price: 120 },
};
export type Foods = Record<FoodId, number>;
export const noFood = () => Object.fromEntries(FOOD_IDS.map((f) => [f, 0])) as Foods;

/** The grill has three places for each: corn on the left, potatoes in the middle, fish and meat on the right. */
export const COLUMNS = ['corn', 'potato', 'fish'] as const, DEEP = 3;
export type Column = (typeof COLUMNS)[number];
/** Game hours on the grill (half a real minute), how many fish you can carry, and how many cuts a salad takes. */
export const COOK = 0.5, STRINGER = 20, CUTS = 4;
/** What goes into one salad. */
export const SALAD: Partial<Goods> = { lettuce: 1, tomato: 2, carrot: 1, onion: 1 };

/** What goes into the stew pot, and how many bowls come out. */
export const STEW = { meat: 2, crops: { potato: 2, carrot: 1, onion: 1 } as Partial<Goods> }, BOWLS = 2;
/** What each thing for the right of the grill turns into. */
export const GRILLS = { bluegill: 'grilledbluegill', pike: 'grilledpike', backstrap: 'steak', ribs: 'ribplate', ground: 'burger' } as const;
export type Grillable = keyof typeof GRILLS;
export const GRILLABLE = Object.keys(GRILLS) as Grillable[];

export type Grilling = { what: FoodId; /** Hours it has been on. */ done: number } | null;
export type Kitchen = { /** Fish on your stringer. */ fish: Record<FishId, number>; grill: Grilling[]; /** The stew pot, if it is on, and hours it has been. */ pot: { done: number } | null; /** What is at the market, hours since the last sale of each, and how many ever sold. */ out: Foods; since: Foods; sold: Foods };
export const newKitchen = (): Kitchen => ({ fish: { bluegill: 0, pike: 0 }, grill: Array.from({ length: COLUMNS.length * DEEP }, () => null), pot: null, out: noFood(), since: noFood(), sold: noFood() });

export const carriedFish = (k: Kitchen) => k.fish.bluegill + k.fish.pike;
export const ready = (s: Grilling) => !!s && s.done >= COOK;
const places = (c: Column) => Array.from({ length: DEEP }, (_, i) => COLUMNS.indexOf(c) * DEEP + i);
/** Put `n` of something out to sell. Returns how many it took. */
export function serve(k: Kitchen, f: FoodId, n: number): number { const put = Math.max(0, Math.min(n, STORE - k.out[f])); k.out[f] += put; return put; }
/** Your own basket first, then what the stand holds down to `keep`. */
const from = (g: Garden, c: CropId, keep: number) => (g.basket[c] > 0 && !keep ? g.basket : g.stand.shelf[c] > keep ? g.stand.shelf : null);
export const have = (g: Garden, c: CropId, keep = 0) => (keep ? 0 : g.basket[c]) + Math.max(0, g.stand.shelf[c] - keep);
const isFish = (f: Grillable): f is FishId => f === 'bluegill' || f === 'pike';
/** How many you have on you, and how many the market can spare. The farmhand (`keep`) never takes from your hands, and leaves cuts to sell raw. */
const onYou = (g: Garden, f: Grillable) => (isFish(f) ? g.kitchen.fish[f] : g.hunt.cuts[f]), spare = (g: Garden, f: Grillable, keep: number) => Math.max(0, g.kitchen.out[f] - (isFish(f) ? 0 : keep));
/** How many of a dish there are, on the counter and on the grill. */
const dishes = (g: Garden, f: Grillable) => g.kitchen.out[GRILLS[f]] + g.kitchen.grill.filter((s) => s?.what === GRILLS[f]).length;
/** What goes on the right of the grill next: what you brought before what the market has, and then the dish there is least of. */
export function nextToGrill(g: Garden, keep = 0): Grillable | null {
  const mine = keep ? [] : GRILLABLE.filter((f) => onYou(g, f)), all = mine.length ? mine : GRILLABLE.filter((f) => spare(g, f, keep) && (!keep || dishes(g, f) < PLENTY));
  return all.sort((a, b) => dishes(g, a) - dishes(g, b))[0] ?? null;
}
/** How many more could go on this part of the grill right now. */
export function canLay(g: Garden, c: Column, keep = 0): number {
  const open = places(c).filter((i) => !g.kitchen.grill[i]).length;
  return Math.min(open, c !== 'fish' ? have(g, c, keep) : GRILLABLE.reduce((n, f) => n + (keep ? Math.min(spare(g, f, keep), Math.max(0, PLENTY - dishes(g, f))) : onYou(g, f) + spare(g, f, 0)), 0));
}
/** Lay one on. A crop leaves `keep` of itself at the stand to be sold raw; the farmhand uses that, and never takes from your hands. */
export function lay(g: Garden, c: Column, keep = 0): boolean {
  const i = places(c).find((p) => !g.kitchen.grill[p]);
  if (i === undefined) return false;
  if (c === 'fish') {
    const f = nextToGrill(g, keep);
    if (!f) return false;
    if (keep || !onYou(g, f)) g.kitchen.out[f]--; else if (isFish(f)) g.kitchen.fish[f]--; else g.hunt.cuts[f]--;
    g.kitchen.grill[i] = { what: GRILLS[f], done: 0 };
    return true;
  }
  const s = from(g, c, keep);
  if (!s) return false;
  s[c]--; g.kitchen.grill[i] = { what: c === 'corn' ? 'roastcorn' : 'roastpotato', done: 0 };
  return true;
}
/** Take everything that is done off this part of the grill, or the whole of it, and put it out to sell. */
export function takeOff(g: Garden, c?: Column): number {
  let n = 0;
  for (const i of c ? places(c) : g.kitchen.grill.keys()) { const s = g.kitchen.grill[i]; if (ready(s) && serve(g.kitchen, s!.what, 1)) { g.kitchen.grill[i] = null; n++; } }
  return n;
}
/** What is still missing for a salad. */
export const missing = (g: Garden, keep = 0): CropId[] => (Object.keys(SALAD) as CropId[]).filter((c) => have(g, c, keep) < SALAD[c]!);
export function makeSalad(g: Garden, keep = 0): boolean {
  if (missing(g, keep).length) return false;
  for (const c of Object.keys(SALAD) as CropId[]) for (let i = 0; i < SALAD[c]!; i++) from(g, c, keep)![c]--;
  return serve(g.kitchen, 'salad', 1) > 0;
}
/** What is still missing for a pot of stew. */
export const missingStew = (g: Garden, keep = 0): (CropId | 'meat')[] => [...((keep ? 0 : g.hunt.cuts.meat) + Math.max(0, g.kitchen.out.meat - keep) < STEW.meat ? ['meat' as const] : []), ...(Object.keys(STEW.crops) as CropId[]).filter((c) => have(g, c, keep) < STEW.crops[c]!)];
export function startStew(g: Garden, keep = 0): boolean {
  if (g.kitchen.pot || missingStew(g, keep).length) return false;
  for (let i = 0; i < STEW.meat; i++) if (!keep && g.hunt.cuts.meat) g.hunt.cuts.meat--; else g.kitchen.out.meat--;
  for (const c of Object.keys(STEW.crops) as CropId[]) for (let i = 0; i < STEW.crops[c]!; i++) from(g, c, keep)![c]--;
  g.kitchen.pot = { done: 0 };
  return true;
}
export const stewDone = (k: Kitchen) => !!k.pot && k.pot.done >= COOK;
export function ladle(k: Kitchen): number { if (!stewDone(k)) return 0; k.pot = null; return serve(k, 'stew', BOWLS); }
/** Sell fish, meat, meals and hides for `hours`, by the stand's own rule, into the stand's box. */
export function sellFood(k: Kitchen, s: Stand, hours: number): number {
  let all = 0;
  if (hours > 0) for (const f of FOOD_IDS) {
    if (!k.out[f] || s.held.includes(f)) continue;
    k.since[f] += hours;
    const sold = Math.min(k.out[f], Math.floor(k.since[f] / BETWEEN + 1e-9));
    k.out[f] -= sold; k.sold[f] += sold; s.box += sold * FOOD[f].price; all += sold;
    k.since[f] = k.out[f] ? Math.max(0, k.since[f] - sold * BETWEEN) : 0;
  }
  return all;
}
/** Let `hours` pass in the kitchen. */
export function cook(g: Garden, hours: number): void {
  for (const s of g.kitchen.grill) if (s) s.done = Math.min(COOK, s.done + hours);
  if (g.kitchen.pot) g.kitchen.pot.done = Math.min(COOK, g.kitchen.pot.done + hours);
  sellFood(g.kitchen, g.stand, hours * pace(g));
}

/** The farmhand leaves this many of each crop at the stand to sell raw, and stops cooking a meal once this many are out. */
export const KEEP = 10, PLENTY = 10;
const wanted = (g: Garden, c: Column) => c === 'fish' || g.kitchen.out[c === 'corn' ? 'roastcorn' : 'roastpotato'] < PLENTY; // each dish on the right is counted by itself
const canStew = (g: Garden) => !g.kitchen.pot && g.kitchen.out.stew < PLENTY && !missingStew(g, KEEP).length;
/** What he could do in the kitchen this minute: take off, lay on, and salads to make. */
export function kitchenWork(g: Garden): { off: number; on: number; salads: number } {
  return { off: g.kitchen.grill.filter(ready).length + Number(stewDone(g.kitchen)), on: COLUMNS.reduce((n, c) => n + (wanted(g, c) ? canLay(g, c, KEEP) : 0), 0) + Number(canStew(g)), salads: g.kitchen.out.salad < PLENTY && !missing(g, KEEP).length ? 1 : 0 };
}
/** One turn of his at the kitchen. True if he did anything. */
export function workKitchen(g: Garden): boolean {
  let n = takeOff(g) + ladle(g.kitchen);
  if (canStew(g) && startStew(g, KEEP)) n++;
  for (const c of COLUMNS) while (wanted(g, c) && lay(g, c, KEEP)) n++;
  for (let i = 0; i < 2 && g.kitchen.out.salad < PLENTY && makeSalad(g, KEEP); i++) n++;
  return n > 0;
}
