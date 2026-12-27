/**
 * The smokehouse's rules, with nothing about how it looks: cuts and fish hang inside, a wood fire smokes them, and they come out worth
 * more than twice as much. If the fire goes out they wait. Nothing ever burns. You can tend it yourself, or hire somebody.
 */
import type { Garden } from './garden';
import { FOOD, FISH, SMOKABLE, SMOKED, SMOKES, serve, type CutId, type FishId, type Smokable, type SmokedId } from './kitchen';
import { sum, tally } from './supply';

export const SMOKER_NAME = 'Gus';
export const SMOKERY = { name: 'Smokehouse', worker: SMOKER_NAME, fee: 400 };
/** Hooks inside, and game hours of smoke each piece needs (one is a real minute). */
export const HANGERS = 12, SMOKING = 3;
/** Hours one piece of wood burns, hours of wood the firebox holds, pieces the woodpile holds, and seconds to split one by hand. */
export const LOG = 1, FIREBOX = 3, WOODPILE = 24, SPLIT = 0.9;
/** How many smoked things you can carry. */
export const SMOKE_BAG = 30;

export type Hanging = { what: Smokable; /** Hours of smoke it has had. */ done: number } | null;
export type Smokehouse = {
  /** Pieces of split wood, and hours of wood in the firebox. */
  wood: number; fire: number;
  hooks: Hanging[];
  /** Smoked things on you, to take to the market, and all that was ever smoked. */
  bag: Record<SmokedId, number>; made: Record<SmokedId, number>;
  hired: boolean; /** Whether he is at work. */ works: boolean;
  /** What he has been told to leave alone. */
  skip: Smokable[];
};
export const newSmokehouse = (): Smokehouse => ({ wood: 6, fire: 0, hooks: Array.from({ length: HANGERS }, () => null), bag: tally(SMOKED), made: tally(SMOKED), hired: false, works: false, skip: [] });

const isFish = (f: Smokable): f is FishId => (FISH as string[]).includes(f);
export const isSmoked = (h: Hanging) => !!h && h.done >= SMOKING - 1e-9;
const cooking = (s: Smokehouse) => s.hooks.filter((h) => h && !isSmoked(h)) as NonNullable<Hanging>[];
/** How many hang there, how many of them are done, and hours until the next is. */
export const hanging = (s: Smokehouse) => { const left = cooking(s); return { all: s.hooks.filter(Boolean).length, done: s.hooks.filter(isSmoked).length, left: left.length, next: left.length ? SMOKING - Math.max(...left.map((h) => h.done)) : 0 }; };
/** Is there smoke? The fire only burns while something needs it, so no wood is wasted. */
export const smoking = (s: Smokehouse) => s.fire > 0 && cooking(s).length > 0;
export const fireOut = (s: Smokehouse) => s.fire <= 0 && cooking(s).length > 0;

/** What you have on you that could be smoked, the dearest first. */
const mine = (g: Garden, f: Smokable) => (isFish(f) ? g.kitchen.fish[f] : g.hunt.cuts[f as CutId]);
const dearest = () => [...SMOKABLE].sort((a, b) => FOOD[SMOKES[b]].price - FOOD[SMOKES[a]].price);
export const toSmoke = (g: Garden) => SMOKABLE.reduce((n, f) => n + mine(g, f), 0);
/** Hang up what you are carrying, as much as there are hooks for. Returns how many went up. */
export function hangUp(g: Garden): number {
  const { hooks } = g.smoke;
  let n = 0;
  for (const f of dearest()) for (let i = hooks.indexOf(null); i >= 0 && mine(g, f) > 0; i = hooks.indexOf(null)) {
    if (isFish(f)) g.kitchen.fish[f]--; else g.hunt.cuts[f as CutId]--;
    hooks[i] = { what: f, done: 0 }; n++;
  }
  return n;
}
export const bagged = (s: Smokehouse) => sum(s.bag);
/** Take down what is done, as much as you can carry. Returns how many. */
export function takeSmoked(s: Smokehouse): number {
  let n = 0;
  s.hooks.forEach((h, i) => { if (h && isSmoked(h) && bagged(s) < SMOKE_BAG) { s.bag[SMOKES[h.what]]++; s.hooks[i] = null; n++; } });
  return n;
}
/** Put a piece of wood on the fire. A piece only goes in if there is room for most of it. */
export const roomForWood = (s: Smokehouse) => s.fire <= FIREBOX - LOG / 2;
export function stoke(s: Smokehouse): boolean {
  if (!s.wood || !roomForWood(s)) return false;
  s.wood--; s.fire = Math.min(FIREBOX, s.fire + LOG);
  return true;
}
export function split(s: Smokehouse): boolean { if (s.wood >= WOODPILE) return false; s.wood++; return true; }

/** What he would take from the market to smoke: nothing you are holding back, and nothing he was told to leave. */
const his = (g: Garden, f: Smokable) => (g.smoke.skip.includes(f) || g.stand.held.includes(f) ? 0 : g.kitchen.out[f]);
/** His round: smoked things go to the market, whatever is raw there fills the hooks, and the fire is kept in with wood he splits himself. */
function tend(g: Garden): void {
  const { hooks } = g.smoke;
  hooks.forEach((h, i) => { if (h && isSmoked(h) && serve(g.kitchen, SMOKES[h.what], 1)) hooks[i] = null; });
  for (const f of dearest()) for (let i = hooks.indexOf(null); i >= 0 && his(g, f) > 0; i = hooks.indexOf(null)) { g.kitchen.out[f]--; hooks[i] = { what: f, done: 0 }; }
  if (fireOut(g.smoke)) g.smoke.fire = FIREBOX;
}
/** Let `hours` pass at the smokehouse. */
export function passSmoke(g: Garden, hours: number): void {
  const s = g.smoke, on = s.hired && s.works;
  while (hours > 1e-9) {
    if (on) tend(g);
    const left = cooking(s);
    if (!left.length || s.fire <= 0) return;
    const step = Math.min(hours, s.fire, ...left.map((h) => SMOKING - h.done)); // to the next thing that changes
    for (const h of left) { h.done = Math.min(SMOKING, h.done + step); if (isSmoked(h)) { h.done = SMOKING; s.made[SMOKES[h.what]]++; } }
    s.fire = s.fire - step < 1e-9 ? 0 : s.fire - step;
    hours -= step;
  }
  if (on) tend(g);
}
/** Is anything here going to change by itself? */
export const smokeBusy = (g: Garden) => { const s = g.smoke; return smoking(s) || (s.hired && s.works && (s.hooks.some(Boolean) || SMOKABLE.some((f) => his(g, f) > 0))); };
