/** Those who fish for you, with nothing about how it looks: what they have been told to do and what they carry. How one spends the day is in fisher.ts. Micah would be one more line in `FISHES_WELL` and in cast.ts. */
import { FILLETS, FILLET_IDS, FISH, serve, type FilletId, type FishId } from './kitchen';
import { TRAYS, onIce, roomOnIce, trays, type FishShed } from './fishShed';
import type { Garden } from './garden';
import { sum, tally } from './supply';

export type FisherId = 'earl';
export const FISHER_IDS: FisherId[] = ['earl'];
/** What each is good at: how quickly the fish bite, and how many they bring in one trip. */
export const FISHES_WELL: Record<FisherId, { bites: number; holds: number }> = { earl: { bites: 1.15, holds: 12 } };
export type FishJob = 'fish' | 'clean';
export const FISH_JOBS: FishJob[] = ['fish', 'clean'];
export type FishWork = { hired: boolean; jobs: Record<FishJob, boolean>; /** In the basket: whole fish, and trays of fillets. */ fish: Record<FishId, number>; trays: Record<FilletId, number> };
/** Whoever fishes is hired to fish, so that is on from the start. */
export const newFishers = (): Record<FisherId, FishWork> => Object.fromEntries(FISHER_IDS.map((id) => [id, { hired: false, jobs: { fish: true, clean: false }, fish: tally(FISH), trays: tally(FILLET_IDS) }])) as Record<FisherId, FishWork>;

export const caught = (w: FishWork) => sum(w.fish), stacked = (w: FishWork) => sum(w.trays);
/** Something at the shed still to clean, or clean and waiting to be sold. */
export const shedWork = (s: FishShed) => onIce(s) + trays(s) + Number(!!s.on) > 0;
/** Put the catch on ice, as much as there is room for. Returns how many. */
export function iceCatch(g: Garden, w: FishWork): number {
  let n = 0;
  for (const f of FISH) { const k = Math.min(w.fish[f], roomOnIce(g.fishShed)); w.fish[f] -= k; g.fishShed.ice[f] += k; n += k; }
  return n;
}
/** Take trays of fillets off the ice, the dearest first, as many as one can carry. Returns how many. */
export function loadTrays(g: Garden, w: FishWork): number {
  let n = 0;
  for (const f of [...FISH].reverse()) { const id = FILLETS[f], k = Math.min(g.fishShed.out[id], TRAYS - stacked(w)); g.fishShed.out[id] -= k; w.trays[id] += k; n += k; }
  return n;
}
/** Put everything out at the market. Returns how many it took. */
export function sellCatch(g: Garden, w: FishWork): number {
  let n = 0;
  for (const f of FISH) { const k = serve(g.kitchen, f, w.fish[f]); w.fish[f] -= k; n += k; }
  for (const f of FILLET_IDS) { const k = serve(g.kitchen, f, w.trays[f]); w.trays[f] -= k; n += k; }
  return n;
}
