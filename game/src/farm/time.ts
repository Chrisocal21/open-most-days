/**
 * How fast time goes. It moves the clock, and with it the sun, the crops, the cooking, the smoking and the sales. You, the workers, the
 * machines and the animals keep their own pace. The idea is from farming sims, which let you slow time down or hurry it on.
 */
export const RATES = [0, 0.5, 1, 2, 5, 15] as const;
export type Rate = (typeof RATES)[number];
export const rateName = (r: Rate) => (r === 0 ? 'Paused' : r === 0.5 ? 'Half speed' : r === 1 ? 'Normal speed' : `${r}x speed`);
/** What is on its button on the phone. */
export const rateLabel = (r: Rate) => (r === 0 ? 'Pause' : r === 0.5 ? 'Half' : `${r}x`);

/** The clock's speed. Every visit starts at normal, so nobody comes back to a farm that is standing still. */
export class Pace {
  rate: Rate = 1;
  constructor(private readonly set: (rate: Rate) => void) {}
  to(rate: Rate): void { this.rate = rate; this.set(rate); }
  /** One slower or one faster, stopping at the ends. */
  step(by: 1 | -1): void { this.to(RATES[Math.max(0, Math.min(RATES.length - 1, RATES.indexOf(this.rate) + by))]); }
}
