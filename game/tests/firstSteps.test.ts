import { expect, it } from 'vitest';
import { firstStep, settled } from '../src/farm/firstSteps';
import { bedKey, dig, newGarden, pass, pick, plant, ripeCount, water, type Tool } from '../src/farm/garden';
import { collect, sell, stock } from '../src/farm/stand';

const at = (tool: Tool) => ({ x: -223.5, z: -102, tool }), market = { x: -166, z: 1, tool: 'hands' as Tool };

it('leads a new farmer from bare soil to the first cash, then goes away', () => {
  const g = newGarden(), bed = () => g.beds.get(bedKey(-224, -104))!;
  expect(firstStep(g, { x: -200, z: -75, tool: 'hands' })).toMatch(/dark soil by the red barn/);
  expect(firstStep(g, at('hands'))).toMatch(/hold the hoe/); expect(firstStep(g, at('hoe'))).toMatch(/^Click the dark soil/);
  dig(g, -224, -104); expect(firstStep(g, at('hoe'))).toMatch(/seeds/); expect(firstStep(g, at('lettuce'))).toMatch(/^Click the bed/);
  plant(g, -224, -104, 'lettuce'); expect(firstStep(g, at('can'))).toMatch(/hold the left/);
  water(g, -224, -104, 2); expect(firstStep(g, at('can'))).toMatch(/speed up time/);
  pass(g, 8); expect(ripeCount(bed().plant!)).toBeGreaterThan(0); expect(firstStep(g, at('can'))).toMatch(/hands are empty/); expect(firstStep(g, market)).toMatch(/Go back/);
  for (let i = 0; i < 4; i++) pick(g, -224, -104, i);
  expect(firstStep(g, at('hands'))).toMatch(/Take what you picked/);
  stock(g.stand, 'lettuce', g.basket.lettuce); g.basket.lettuce = 0; expect(firstStep(g, market)).toMatch(/sells by itself/);
  sell(g.stand, 0.15); expect(firstStep(g, market)).toMatch(/get your cash/);
  collect(g.stand); expect(firstStep(g, market)).toBeNull();
});
it('says to water again when the soil dries out', () => {
  const g = newGarden(); dig(g, -224, -104); plant(g, -224, -104, 'tomato'); water(g, -224, -104, 2); pass(g, 11.5);
  expect(firstStep(g, at('can'))).toMatch(/dry bed/);
});
it('stays out of the way once somebody works for you, or you have built', () => {
  const g = newGarden(); expect(settled(g)).toBe(false); g.hand.jobs.dig = true; expect(firstStep(g, at('hands'))).toBeNull();
  const b = newGarden(); b.built.push('coop'); expect(settled(b)).toBe(true);
});
