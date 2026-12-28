/**
 * What a new farmer should do next, one line at a time, from bare soil to the first money in their pocket. Read from the farm itself,
 * so nothing is saved for it. It stops once you have been paid, built something, or put somebody to work. No drawing in here.
 */
import { hunters } from './hunt';
import { FIELDS } from '../world/plan';
import { SEED, carried, ripeCount, total, type Garden, type Tool } from './garden';

const SOIL = FIELDS.filter((f) => f.crop === 'garden');
const onSoil = (x: number, z: number) => SOIL.some((f) => x > f.x0 - 3 && x < f.x1 + 3 && z > f.z0 - 3 && z < f.z1 + 3);

/** You know your way about: money has reached your pocket, or somebody works for you. */
export const settled = (g: Garden) => g.stand.cash > 0 || g.built.length > 0 || g.butcher.hired || g.smoke.hired || Object.values(g.hand.jobs).some(Boolean) || hunters(g.hunt).some((w) => Object.values(w.jobs).some(Boolean))
  || (total(g.stand.sold) > 0 && !g.stand.box && !total(g.stand.shelf));

/** The next step, or null when there is nothing left to show. */
export function firstStep(g: Garden, you: { x: number; z: number; tool: Tool }): string | null {
  if (settled(g)) return null;
  const pick = (tool: Tool, name: string, then: string) => (you.tool === tool ? then : `Press Q until you hold the ${name}. ${then}`);
  if (g.stand.box) return 'You made your first sale. Click Hal, the store worker at the market, to get your cash';
  if (total(g.stand.shelf)) return 'It is out for sale, and it sells by itself. Wait a moment for the first buyer';
  const beds = [...g.beds.values()], planted = beds.filter((b) => b.plant), ripe = planted.some((b) => ripeCount(b.plant!) > 0), here = onSoil(you.x, you.z);
  if (carried(g) && (!here || !ripe || carried(g) >= 10)) return 'Take what you picked to the market, by the highway in front of the house. Click Hal to hand it over. M opens a map';
  if (!here) return planted.length ? (ripe ? 'Something is ripe. Go back to your garden and pick it' : null) : 'Walk with W A S D to the dark soil by the red barn. Hold Shift to run';
  if (ripe) return you.tool === 'hands' || you.tool === 'basket' ? 'Something is ripe. Point at it and click to pick it' : 'Something is ripe. Press Q until your hands are empty, then click to pick it';
  if (planted.some((b) => b.wet <= 0)) return pick('can', 'watering can', 'Point at the dry bed and hold the left mouse button');
  if (planted.length) return 'It is growing. Press ] to speed up time. Or press J, open Contacts, and give Eli the farmhand some jobs';
  if (beds.length) return SEED[you.tool] ? 'Click the bed to plant it' : 'Press Q until you hold some seeds. Click the bed to plant them';
  return pick('hoe', 'hoe', 'Click the dark soil to dig a bed');
}
