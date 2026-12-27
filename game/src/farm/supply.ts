/**
 * How any business you own works, with nothing about which one it is: whole things come in, a pair of hands takes them apart a step at
 * a time, and what comes out waits to be carried on. You can do the steps yourself, or hire somebody. The butcher shop is the first.
 */
export type Trade<In extends string, Out extends string> = {
  name: string;
  /** Who you can hire, what it costs once ($), and how long each step takes them (game hours; one is a real minute). */
  worker: string; fee: number; pace: number;
  /** What each thing that comes in turns into, one step at a time. */
  steps: Record<In, Out[]>;
};
export type Shop<In extends string, Out extends string> = {
  /** Waiting to be started, by kind. */
  in: Record<In, number>;
  /** What is being worked on, how many of its steps are done, and how far along the next is (0 to 1). */
  on: In | null; step: number; part: number;
  /** Finished, and waiting to be carried on. */
  out: Record<Out, number>;
  /** All that ever went in and came out. */
  used: Record<In, number>; made: Record<Out, number>;
  hired: boolean; /** Whether they are at work. You turn them on and off. */ works: boolean;
};
export const tally = <K extends string>(keys: readonly K[]): Record<K, number> => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
export const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const newShop = <I extends string, O extends string>(ins: readonly I[], outs: readonly O[]): Shop<I, O> => ({ in: tally(ins), on: null, step: 0, part: 0, out: tally(outs), used: tally(ins), made: tally(outs), hired: false, works: false });

/** The next thing to work on, if there is one: whatever there is most of. */
export function begin<I extends string, O extends string>(s: Shop<I, O>): I | null {
  if (s.on) return s.on;
  const next = (Object.keys(s.in) as I[]).filter((k) => s.in[k] > 0).sort((a, b) => s.in[b] - s.in[a])[0];
  if (!next) return null;
  s.in[next]--; s.on = next; s.step = 0; s.part = 0;
  return next;
}
/** Do `steps` worth of work (part of one counts). `came` is told of each thing as it comes away. Returns the work left over when it runs out of things to do. */
export function work<I extends string, O extends string>(t: Trade<I, O>, s: Shop<I, O>, steps: number, came: (out: O, from: I) => void): number {
  while (steps > 0) {
    const on = begin(s);
    if (!on) return steps;
    const need = 1 - s.part;
    if (steps < need - 1e-9) { s.part += steps; return 0; }
    steps = Math.max(0, steps - need); s.part = 0;
    const out = t.steps[on][s.step++];
    s.out[out]++; s.made[out]++;
    if (s.step >= t.steps[on].length) { s.used[on]++; s.on = null; s.step = 0; }
    came(out, on);
  }
  return 0;
}
/** Pay to take somebody on, out of the cash in your pocket. */
export function hire(t: { fee: number }, s: { hired: boolean; works: boolean }, purse: { cash: number }): boolean {
  if (s.hired || purse.cash < t.fee) return false;
  purse.cash -= t.fee; s.hired = s.works = true;
  return true;
}
