/** The garage's workbench, with nothing about how it looks: what you can sharpen or fit there, what the parts cost, and how much quicker your hands go afterwards. Each is done once and lasts for good. Only you use these tools; the workers bring their own. */
import type { Garden } from './garden';

export type TuneId = 'hoe' | 'can' | 'knife';
/** In the order the bench offers them. `pace`: how many times as fast it goes. */
export const TUNES: Record<TuneId, { name: string; /** What you do, after "Hold to". */ work: string; price: number; pace: number; about: string }> = {
  hoe: { name: 'Sharp hoe', work: 'sharpen your hoe', price: 60, pace: 1.6, about: 'You dig much faster' },
  can: { name: 'Bigger sprinkler head', work: 'fit a bigger head on your watering can', price: 90, pace: 2, about: 'You water twice as fast' },
  knife: { name: 'Sharp knife', work: 'sharpen your skinning knife', price: 150, pace: 2, about: 'You skin and cut up animals twice as fast' },
};
export const TUNE_IDS = Object.keys(TUNES) as TuneId[];

export const tuned = (g: Garden, id: TuneId) => g.tuned.includes(id);
export const pace = (g: Garden, id: TuneId) => (tuned(g, id) ? TUNES[id].pace : 1);
/** What the bench offers next, or null when all of it is done. */
export const nextTune = (g: Garden): TuneId | null => TUNE_IDS.find((id) => !tuned(g, id)) ?? null;
/** Pay for the parts and do the next one. Null if there is none, or you cannot pay, and then nothing changes. */
export function tune(g: Garden): TuneId | null {
  const id = nextTune(g);
  if (!id || !g.built.includes('garage') || g.stand.cash < TUNES[id].price) return null;
  g.stand.cash -= TUNES[id].price; g.tuned.push(id);
  return id;
}
