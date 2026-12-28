/** The hunting shed's rules, with nothing about how it looks: a second place to skin and cut, by the woods, that works the same way as the butcher shop. You or the hunter do the cutting. If you have hired the butcher, he comes by for what is finished. */
import { has } from './base';
import { DRYING, cutUp, cutsReady, hang, isDry, newButcher, takeDown, type ButcherShop } from './butcher';
import type { Garden } from './garden';
import { GAME_BAG, HUNT_JOBS, SPARE, heft, hunters, shoulder } from './hunt';
import { CUT_IDS, DRIED, serve } from './kitchen';
import { sum } from './supply';
import { KINDS, NATURE } from '../animals/kinds';

/** Hours between the butcher's visits. */
export const ROUND = 2;
export type HuntShed = ButcherShop & { /** Hours until he comes by. */ next: number };
export const newShed = (): HuntShed => ({ ...newButcher(), next: ROUND });
/** Does the butcher come by? */
export const calls = (g: Garden) => g.butcher.hired && g.butcher.works;

/** Is any hunter out for an animal? Then they work at the shed too. */
export const hunterOut = (g: Garden) => hunters(g.hunt).some((w) => HUNT_JOBS.some((j) => j !== 'sell' && w.jobs[j]));
/** Animals waiting there to be cut, with the one on the table. */
export const uncut = (g: Garden) => sum(g.shed.in) + Number(!!g.shed.on);
/** Seconds for each of a hunter's cuts. */
export const HIS_CUT = 1.5;
/** The hunter cuts for a while, and hangs the hides you do not need for clothes. Returns how many things came away. */
export function hunterCuts(g: Garden, seconds: number): number {
  const n = cutUp(g, seconds / HIS_CUT, g.shed).came.length;
  while (hang(g, SPARE, g.shed));
  return n;
}

/** Take what hangs on the rail back onto your shoulders, the biggest first, as much as you can carry. Returns how many. */
export function takeBack(g: Garden): number {
  const { in: hung } = g.shed;
  let n = 0;
  for (const k of [...KINDS].sort((a, b) => NATURE[b].meat - NATURE[a].meat)) while (hung[k] && shoulder(g.hunt, k)) { hung[k]--; n++; }
  return n;
}
export const canTake = (g: Garden) => KINDS.some((k) => g.shed.in[k] && heft(g.hunt.game) + NATURE[k].meat <= GAME_BAG);
/** Let `hours` pass: hides dry, and the butcher takes the cuts and the dry hides to the market. One long wait and many short ones come to the same thing. */
export function passShed(g: Garden, hours: number): void {
  const s = g.shed;
  if (!has(g, 'hunting')) return;
  while (hours > 1e-9) {
    const h = calls(g) ? Math.min(hours, s.next) : hours;
    for (const r of s.rack) if (r) r.done = Math.min(DRYING, r.done + h);
    hours -= h;
    if (!calls(g) || (s.next -= h) > 1e-9) continue;
    s.next = ROUND;
    for (const c of CUT_IDS) s.out[c] -= serve(g.kitchen, c, s.out[c]);
    takeDown(g, (k) => serve(g.kitchen, DRIED[k], 1), s);
  }
}
/** Is anything there going to change by itself? */
export const shedBusy = (g: Garden) => has(g, 'hunting') && (g.shed.rack.some((r) => r && !isDry(r)) || (calls(g) && (cutsReady(g.shed) > 0 || g.shed.rack.some(isDry))));
