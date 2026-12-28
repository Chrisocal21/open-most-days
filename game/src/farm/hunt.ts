/** Hunting's rules, with nothing about how it looks: the animals and cuts you carry, the furs you own, the clothes made from them, and what the hunter has been told to do. */
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import type { Garden } from './garden';
import type { CutId } from './kitchen';

export type Garment = 'coat' | 'gloves' | 'hat' | 'suit';
export const GARMENTS: Garment[] = ['coat', 'gloves', 'hat', 'suit'];
/** What each takes to make, and what wearing it does: how much of you shows, how much of your step is heard, and how long the bow takes to draw (1 is no change). */
export const CLOTHES: Record<Garment, { name: string; needs: Partial<Record<Kind, number>>; about: string; shows?: number; sounds?: number; draw?: number }> = {
  coat: { name: 'Buckskin coat', needs: { deer: 3, rabbit: 1 }, about: 'Soft and quiet. Animals hear you from half as far', sounds: 0.5 },
  gloves: { name: 'Boar-hide gloves', needs: { boar: 2 }, about: 'A better grip. You draw the bow faster', draw: 0.65 },
  hat: { name: 'Rabbit-fur hat', needs: { rabbit: 4 }, about: 'Breaks up your outline. Animals are slower to see you', shows: 0.75 },
  suit: { name: 'Bear suit', needs: { bear: 2 }, about: 'Bears leave you alone, but other animals run from much farther off. Worn by itself', shows: 1.7, sounds: 1.7 },
};
/** What the hunter will go after. Bears he leaves to you. */
export type Quarry = Exclude<Kind, 'bear'>;
export type HuntJob = Quarry | 'sell';
export const HUNT_JOBS: HuntJob[] = ['deer', 'rabbit', 'boar', 'sell'];
export type Furs = Record<Kind, number>;
/** A hunter: what they have been told to do, and what is on their back. */
export type HuntWork = { jobs: Record<HuntJob, boolean>; game: Furs };
/** The two hunters you can hire, and what each is good at, next to Dale: how fast they track an animal down, and how fast they carry it home. */
export type HunterId = 'reed' | 'mae';
export const HUNTER_IDS: HunterId[] = ['reed', 'mae'];
export const HUNTS_WELL: Record<HunterId, { tracks: number; hauls: number }> = { reed: { tracks: 1.3, hauls: 1 }, mae: { tracks: 1, hauls: 1.35 } };
export const noFurs = (): Furs => ({ deer: 0, rabbit: 0, boar: 0, bear: 0 });
export type Hunt = {
  /** Whole animals and cuts of meat you are carrying, the furs that are yours, and the dried ones on you to sell. */
  game: Furs; cuts: Record<CutId, number>; furs: Furs; dry: Furs;
  made: Garment[]; wear: Garment[];
  /** Dale, who came with the farm. */
  hunter: HuntWork;
  /** Those you can hire. */
  more: Record<HunterId, HuntWork & { hired: boolean }>;
};
export const noCuts = (): Record<CutId, number> => ({ backstrap: 0, roast: 0, meat: 0, ground: 0, chop: 0, ribs: 0, belly: 0, rabbit: 0 });
const newWork = (): HuntWork => ({ jobs: { deer: false, rabbit: false, boar: false, sell: false }, game: noFurs() });
export const newHunt = (): Hunt => ({ game: noFurs(), cuts: noCuts(), furs: noFurs(), dry: noFurs(), made: [], wear: [], hunter: newWork(), more: { reed: { ...newWork(), hired: false }, mae: { ...newWork(), hired: false } } });
/** Everybody who hunts for you now. */
export const hunters = (h: Hunt): HuntWork[] => [h.hunter, ...HUNTER_IDS.map((id) => h.more[id]).filter((m) => m.hired)];

/** How many cuts you can carry, and how much of whole animals (a rabbit is 1, a deer 4, a boar 5, a bear 15). The hunter sells furs you have more than `SPARE` of, so there are always some for clothes. */
export const MEAT_BAG = 30, GAME_BAG = 30, SPARE = 6;

/** How much some animals weigh, and which they are. */
export const heft = (f: Furs) => KINDS.reduce((n, k) => n + f[k] * NATURE[k].meat, 0);
export const named = (f: Furs) => KINDS.filter((k) => f[k]).map((k) => `${f[k]} ${NATURE[k].name}${(k === 'rabbit' || k === 'bear') && f[k] > 1 ? 's' : ''}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
export const carriedCuts = (h: Hunt) => Object.values(h.cuts).reduce((a, b) => a + b, 0);
/** Pick up one you shot, to carry to the butcher shop. False if it is too much. */
export function shoulder(h: Hunt, kind: Kind): boolean {
  if (heft(h.game) + NATURE[kind].meat > GAME_BAG) return false;
  h.game[kind]++;
  return true;
}
export const lacking = (h: Hunt, g: Garment): Kind[] => KINDS.filter((k) => h.furs[k] < (CLOTHES[g].needs[k] ?? 0));
/** Make it and put it on. */
export function make(h: Hunt, g: Garment): boolean {
  if (h.made.includes(g) || lacking(h, g).length) return false;
  for (const k of KINDS) h.furs[k] -= CLOTHES[g].needs[k] ?? 0;
  h.made.push(g); wear(h, g, true);
  return true;
}
/** The bear suit goes over everything, so it and the others take each other off. */
export function wear(h: Hunt, g: Garment, on: boolean): void { h.wear = h.wear.filter((w) => w !== g && !(on && (g === 'suit' || w === 'suit'))); if (on && h.made.includes(g)) h.wear.push(g); }
/** All that you are wearing, together. */
export const worn = (h: Hunt) => h.wear.reduce((a, g) => ({ shows: a.shows * (CLOTHES[g].shows ?? 1), sounds: a.sounds * (CLOTHES[g].sounds ?? 1), draw: a.draw * (CLOTHES[g].draw ?? 1) }), { shows: 1, sounds: 1, draw: 1 });

/** A bear knocked you down: half of the animals and half of the cuts you were carrying are gone, rounded down. Furs, clothes and money are never touched. */
export function dropHalf(h: Hunt): { animals: number; cuts: number } {
  const lose = (r: Record<string, number>) => { const n = Math.floor(Object.values(r).reduce((a, b) => a + b, 0) / 2); for (let i = 0; i < n; i++) r[Object.keys(r).reduce((a, b) => (r[b] > r[a] ? b : a))]--; return n; };
  return { animals: lose(h.game), cuts: lose(h.cuts) };
}

/** A hunter at the butcher shop, or at your hunting shed once you have one: what they shot is hung up, and spare furs are sold if that is one of their jobs. Returns the furs sold. */
export function deliver(g: Garden, to: { in: Furs } = g.butcher, who: HuntWork = g.hunt.hunter): number {
  const { hunt: h } = g;
  for (const k of KINDS) { to.in[k] += who.game[k]; who.game[k] = 0; }
  let sold = 0;
  if (who.jobs.sell) for (const k of KINDS) { const n = Math.max(0, h.furs[k] - SPARE); h.furs[k] -= n; g.stand.box += n * NATURE[k].price; sold += n; }
  return sold;
}
