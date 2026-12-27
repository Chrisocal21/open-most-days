/** Hunting's rules, with nothing about how it looks: the meat you carry, the furs you own, the clothes made from them, and what the hunter has been told to do. */
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import type { Garden } from './garden';
import { serve } from './kitchen';

export type Garment = 'coat' | 'gloves' | 'hat';
export const GARMENTS: Garment[] = ['coat', 'gloves', 'hat'];
/** What each takes to make, and what wearing it does: how much of you shows, how much of your step is heard, and how long the bow takes to draw (1 is no change). */
export const CLOTHES: Record<Garment, { name: string; needs: Partial<Record<Kind, number>>; about: string; shows?: number; sounds?: number; draw?: number }> = {
  coat: { name: 'Buckskin coat', needs: { deer: 3, rabbit: 1 }, about: 'Soft and quiet. Animals hear you from half as far', sounds: 0.5 },
  gloves: { name: 'Boar-hide gloves', needs: { boar: 2 }, about: 'A better grip. You draw the bow faster', draw: 0.65 },
  hat: { name: 'Rabbit-fur hat', needs: { rabbit: 4 }, about: 'Breaks up your outline. Animals are slower to see you', shows: 0.75 },
};
export type HuntJob = Kind | 'sell';
export const HUNT_JOBS: HuntJob[] = [...KINDS, 'sell'];
export type Furs = Record<Kind, number>;
export const noFurs = (): Furs => ({ deer: 0, rabbit: 0, boar: 0 });
export type Hunt = {
  /** Pieces of meat you are carrying, and the furs that are yours. */
  meat: number; furs: Furs;
  made: Garment[]; wear: Garment[];
  /** The hunter: his jobs, and what is on his back. */
  hunter: { jobs: Record<HuntJob, boolean>; meat: number; furs: Furs };
};
export const newHunt = (): Hunt => ({ meat: 0, furs: noFurs(), made: [], wear: [], hunter: { jobs: { deer: false, rabbit: false, boar: false, sell: false }, meat: 0, furs: noFurs() } });

/** How much meat you can carry. The hunter sells furs you have more than `SPARE` of, so there are always some for clothes. */
export const MEAT_BAG = 30, SPARE = 6;

/** Skin one by hand: the meat goes in your bag and the fur is yours. Returns how much meat fitted. */
export function skin(h: Hunt, kind: Kind): number {
  const got = Math.min(NATURE[kind].meat, MEAT_BAG - h.meat);
  h.meat += got; h.furs[kind]++;
  return got;
}
export const lacking = (h: Hunt, g: Garment): Kind[] => KINDS.filter((k) => h.furs[k] < (CLOTHES[g].needs[k] ?? 0));
/** Make it and put it on. */
export function make(h: Hunt, g: Garment): boolean {
  if (h.made.includes(g) || lacking(h, g).length) return false;
  for (const k of KINDS) h.furs[k] -= CLOTHES[g].needs[k] ?? 0;
  h.made.push(g); h.wear.push(g);
  return true;
}
export function wear(h: Hunt, g: Garment, on: boolean): void { h.wear = h.wear.filter((w) => w !== g); if (on && h.made.includes(g)) h.wear.push(g); }
/** All that you are wearing, together. */
export const worn = (h: Hunt) => h.wear.reduce((a, g) => ({ shows: a.shows * (CLOTHES[g].shows ?? 1), sounds: a.sounds * (CLOTHES[g].sounds ?? 1), draw: a.draw * (CLOTHES[g].draw ?? 1) }), { shows: 1, sounds: 1, draw: 1 });

/** The hunter at the stand: his meat goes on ice, and spare furs are sold if that is one of his jobs. Returns the furs sold. */
export function deliver(g: Garden): number {
  const { hunt: h } = g;
  h.hunter.meat -= serve(g.kitchen, 'meat', h.hunter.meat);
  for (const k of KINDS) { h.furs[k] += h.hunter.furs[k]; h.hunter.furs[k] = 0; }
  let sold = 0;
  if (h.hunter.jobs.sell) for (const k of KINDS) { const n = Math.max(0, h.furs[k] - SPARE); h.furs[k] -= n; g.stand.box += n * NATURE[k].price; sold += n; }
  return sold;
}
/** Sell one fur yourself, for cash. */
export function sellFur(g: Garden, k: Kind): boolean { if (!g.hunt.furs[k]) return false; g.hunt.furs[k]--; g.stand.cash += NATURE[k].price; return true; }
