/** The named places on the M map. No drawing in here. Metres, x east, z south. */
import type { Viewpoint } from '../land';
import { MARKETS, atMarket } from '../farm/cast';
import { SHOP, SMOKE, STAND } from '../farm/stand';
import { SQUARE_0_0 } from '../world/square_0_0';

export type Place = { name: string; about: string; yours?: boolean; /** Where its pin stands. */ x: number; z: number; /** Where you stand, and look, when you go there. */ view: Viewpoint };

const view = (name: string): Viewpoint => {
  const v = SQUARE_0_0.viewpoints.find((p) => p.name === name);
  if (!v) throw new Error(`no viewpoint called ${name}`);
  return v;
};
const at = (name: string, x: number, z: number, about: string, more: Partial<Place> = {}): Place => ({ name, about, x, z, view: more.view ?? view(name), ...more });

export const PLACES: readonly Place[] = [
  at('Home', -180, -118, 'Your farmhouse, barn and garden.', { yours: true }),
  at('Farm Market', STAND.x, STAND.z, 'Where everything you grow, catch and cook is sold.', { yours: true, view: { name: 'Farm Market', pos: { x: STAND.x + 8, z: STAND.z + 13, h: 1.7 }, look: { x: STAND.x, z: STAND.z, h: 1.8 } } }),
  ...[{ name: 'Butcher Shop', p: SHOP, about: 'Bring what you hunt. It is cut and packed here.' }, { name: 'Smokehouse', p: SMOKE, about: 'Meat and fish, smoked and dried over a wood fire.' }].map(({ name, p, about }) => at(name, p.x, p.z, about, { yours: true, view: { name, pos: { x: p.x - 1.3, z: p.z + 6, h: 1.7 }, look: { x: p.x, z: p.z, h: 1.8 } } })),
  at('The Lake', -500, -605, 'Docks, a boat ramp and a cabin on the shore.'),
  at('The Creek', 200, -396, 'Runs in from the east, along the foot of the Big Woods.'),
  at('Big Woods', 300, -690, 'Mountain forest, climbing to the snow.'),
  at('Hunting Camp', 336, -486, 'A cabin at the end of Lake Road.', { view: { name: 'Hunting Camp', pos: { x: 337, z: -462, h: 1.7 }, look: { x: 334, z: -492, h: 3 } } }),
  at('River Bottoms', -627, -180, 'The best soil on the map.'),
  at('The Bluff', -765, -40, 'Bare rock, and a long view over the river.'),
  at('The Crossroads', -180, 150, 'A small mountain town: diner, store, fire station, seed store.', { view: { name: 'The Crossroads', pos: { x: -180, z: 80, h: 1.7 }, look: { x: -180, z: 200, h: 3 } } }),
  at('The Marsh', 420, 235, 'Reeds and standing water. Good for ducks.'),
  at('The Prairie', 480, 550, 'A high meadow of tall dry grass.'),
  at('Orchard Hill', -240, 573, 'Fruit trees in rows, under a snowy wall.'),
  at('East Field', 602, -120, 'The Millers\' farm: corn, beans, wheat and hay.'),
  ...MARKETS.map((m) => { const name = m.sign, pos = atMarket(m, -1.5, 11); return at(name, m.x, m.z, m.about, { view: { name, pos: { ...pos, h: 1.7 }, look: { x: m.x, z: m.z, h: 1.9 } } }); }), // stand-ins, see cast.ts
];

/** Keep what the camera turns around on the land. */
export const onMap = (v: number, half = 760) => Math.min(half, Math.max(-half, v));

/** Turn for the "you are here" arrow: 0 points up the page. `ahead` and `here` are points on the page, y down. */
export const pageTurn = (here: { x: number; y: number }, ahead: { x: number; y: number }) => Math.atan2(ahead.x - here.x, here.y - ahead.y);
