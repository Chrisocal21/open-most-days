/** The fishing shed's rules, with nothing about how it looks: fish kept on ice, and cleaned into trays of fillets that sell for half as much again. You do the cleaning. Nothing on ice ever spoils. */
import { has } from './base';
import type { Garden } from './garden';
import { FILLETS, FILLET_IDS, FISH, STRINGER, carriedFish, type FilletId, type FishId } from './kitchen';
import { sum, tally } from './supply';

/** How many whole fish and trays the ice chest holds together, how many trays you can carry, and seconds to clean each fish. */
export const ICE_HOLDS = 60, TRAYS = 20, CLEANING: Record<FishId, number> = { bluegill: 1.8, pike: 3 };
export type FishShed = { /** The fish on the table, and how far along it is, 0 to 1. */ on: FishId | null; part: number; /** Whole fish on ice, trays on ice, trays on you, and all that was ever made. */ ice: Record<FishId, number>; out: Record<FilletId, number>; bag: Record<FilletId, number>; made: Record<FilletId, number> };
export const newFishShed = (): FishShed => ({ on: null, part: 0, ice: tally(FISH), out: tally(FILLET_IDS), bag: tally(FILLET_IDS), made: tally(FILLET_IDS) });

/** The dearest first. */
const ORDER: FishId[] = ['pike', 'bluegill'];
export const onIce = (s: FishShed) => sum(s.ice), trays = (s: FishShed) => sum(s.out), bagged = (s: FishShed) => sum(s.bag);
/** What is on the table has its place in the chest kept for it. */
export const roomOnIce = (s: FishShed) => Math.max(0, ICE_HOLDS - onIce(s) - trays(s) - Number(!!s.on));

/** Put the fish you carry on ice, as many as there is room for. Returns how many. */
export function layOnIce(g: Garden): number {
  let n = 0;
  if (has(g, 'fishing')) for (const f of ORDER) { const k = Math.min(g.kitchen.fish[f], roomOnIce(g.fishShed)); g.kitchen.fish[f] -= k; g.fishShed.ice[f] += k; n += k; }
  return n;
}
/** Take whole fish back off the ice, as many as you can carry. Returns how many. */
export function takeFish(g: Garden): number {
  let n = 0;
  for (const f of ORDER) { const k = Math.min(g.fishShed.ice[f], STRINGER - carriedFish(g.kitchen)); g.fishShed.ice[f] -= k; g.kitchen.fish[f] += k; n += k; }
  return n;
}
/** Take trays of fillets to sell, as many as you can carry. Returns how many. */
export function takeTrays(s: FishShed): number {
  let n = 0;
  for (const f of ORDER) { const id = FILLETS[f], k = Math.min(s.out[id], TRAYS - bagged(s)); s.out[id] -= k; s.bag[id] += k; n += k; }
  return n;
}
/** The fish you would clean next: the one on the table, then what you carry, then what is on ice. */
export function nextFish(g: Garden, /** From your own hands too. */ yours = true): FishId | null {
  const s = g.fishShed;
  return s.on ?? (yours && roomOnIce(s) ? ORDER.find((f) => g.kitchen.fish[f]) : undefined) ?? ORDER.find((f) => s.ice[f]) ?? null;
}
/** Work at the table for `seconds`, on what you carry and what is on ice; somebody you hired (not `yours`) only takes what is on ice. Each fish done is a tray on the ice. Returns how many were finished. */
export function clean(g: Garden, seconds: number, yours = true): number {
  const s = g.fishShed;
  let n = 0;
  while (has(g, 'fishing') && seconds > 1e-9) {
    if (!s.on) {
      const f = nextFish(g, yours);
      if (!f) break;
      if (yours && g.kitchen.fish[f] && roomOnIce(s)) g.kitchen.fish[f]--; else s.ice[f]--;
      s.on = f; s.part = 0;
    }
    const all = CLEANING[s.on], t = Math.min(seconds, all * (1 - s.part));
    s.part += t / all; seconds -= t;
    if (s.part < 1 - 1e-9) break;
    s.out[FILLETS[s.on]]++; s.made[FILLETS[s.on]]++; s.on = null; s.part = 0; n++;
  }
  return n;
}
