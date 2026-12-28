/** The named places on the M map. No drawing in here. Metres, x east, z south. */
import type { Viewpoint } from '../land';
import { MARKETS, atMarket } from '../farm/cast';
import { SHOP, SMOKE, STAND } from '../farm/stand';
import type { Garden } from '../farm/garden';
import { BARS, BRIDGE, begun, mended } from '../farm/bridge';
import { HOME_LINE, NEIGHBORS, PLOTS, PLOT_IDS, owns } from '../farm/property';
import type { Pt } from '../land/valley/types';
import { SQUARE_0_0 } from '../world/square_0_0';

export type Place = { name: string; about: string; yours?: boolean; /** What it costs, while it is for sale. */ sale?: number | null; /** Where its pin stands. */ x: number; z: number; /** Where you stand, and look, when you go there. */ view: Viewpoint };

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
  at('River Bottoms', -627, -180, 'The best soil on the map.'),
  at('The Bluff', -765, -40, 'Bare rock, and a long view over the river.'),
  at('The Crossroads', -180, 150, 'A small mountain town: diner, store, fire station, seed store.', { view: { name: 'The Crossroads', pos: { x: -180, z: 80, h: 1.7 }, look: { x: -180, z: 200, h: 3 } } }),
  at('The Marsh', 420, 235, 'Reeds and standing water. Good for ducks.'),
  at('The Prairie', 480, 550, 'A high meadow of tall dry grass.'),
  at('Orchard Hill', -240, 573, 'Fruit trees in rows, under a snowy wall.'),
  at('East Field', 602, -120, 'The Millers\' farm: corn, beans, wheat and hay.'),
  ...MARKETS.map((m) => { const name = m.sign, pos = atMarket(m, -1.5, 11); return at(name, m.x, m.z, m.about, { view: { name, pos: { ...pos, h: 1.7 }, look: { x: m.x, z: m.z, h: 1.9 } } }); }), // stand-ins, see cast.ts
];

/** A pin for each piece of land you can buy, saying whether it is yours yet. You are put down in front of its sign. */
export const landPins = (g: Garden): Place[] => PLOT_IDS.map((id) => {
  const { name, about, price, sign: s, later, line } = PLOTS[id], out = 3.6, mid = (k: 'x' | 'z') => (Math.min(...line.map((p) => p[k])) + Math.max(...line.map((p) => p[k]))) / 2;
  return { name, x: mid('x'), z: mid('z'), get about() { return owns(g, id) ? `${about}. ${later}.` : `${about}. For sale: hold the mouse on the sign to buy it.`; }, get yours() { return owns(g, id); }, get sale() { return owns(g, id) ? null : price; },
    view: { name, pos: { x: s.x + Math.sin(s.yaw) * out, z: s.z + Math.cos(s.yaw) * out, h: 1.7 }, look: { x: s.x, z: s.z, h: 1.4 } } };
});
/** And one for the bridge over the creek. You are put down on the Home side of it. */
export const bridgePin = (g: Garden): Place => ({ name: 'Creek Bridge', x: BRIDGE.x, z: (BRIDGE.south + BRIDGE.north) / 2, get sale() { return begun(g) ? null : BRIDGE.price; }, get yours() { return mended(g); },
  get about() { return mended(g) ? 'Mended. North Road runs on to the lake, Lake Cabin and Hunting Camp.' : begun(g) ? `Going up, ${Math.floor(g.bridge! * 100)}% done.` : 'Washed out. Hold the mouse on the barricade to mend it, and the road to the lake opens.'; },
  view: { name: 'Creek Bridge', pos: { x: BRIDGE.x, z: BARS[0].z + 3.8, h: 1.7 }, look: { x: BRIDGE.x, z: BARS[0].z, h: 1.3 } } });
/** The property lines, as the map draws them now. */
export const landLines = (g: Garden): { line: Pt[]; color: string }[] => [
  ...NEIGHBORS.map((line) => ({ line, color: '#e9e2d0' })), ...PLOT_IDS.filter((id) => !owns(g, id)).map((id) => ({ line: PLOTS[id].line, color: '#ff8a1f' })),
  ...(mended(g) ? [{ line: [-1, 1].flatMap((e) => [e, -e].map((k) => ({ x: BRIDGE.x + k * BRIDGE.half, z: e < 0 ? BRIDGE.south : BRIDGE.north }))), color: '#c9b48e' }] : []),
  { line: HOME_LINE, color: '#4fe07a' }, ...PLOT_IDS.filter((id) => owns(g, id)).map((id) => ({ line: PLOTS[id].line, color: '#4fe07a' })),
];

/** Keep what the camera turns around on the land. */
export const onMap = (v: number, half = 760) => Math.min(half, Math.max(-half, v));

/** Turn for the "you are here" arrow: 0 points up the page. `ahead` and `here` are points on the page, y down. */
export const pageTurn = (here: { x: number; y: number }, ahead: { x: number; y: number }) => Math.atan2(ahead.x - here.x, here.y - ahead.y);
