/** The land you own and the land you can buy: where the property lines run, what each piece costs, and buying it. Nothing about how it looks. */
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Garden } from './garden';
import type { Pose } from './car';

export type PlotId = 'river' | 'lake' | 'camp';
export const PLOT_IDS: PlotId[] = ['river', 'lake', 'camp'];
/** Metres, x east, z south. `sign` looks at the road you come in on. */
export type Plot = { name: string; /** Paid once ($). */ price: number; /** What lives there and what it is good for. */ about: string; /** How to find it. */ where: string; line: Pt[]; sign: Pose; /** Buildings you place yourself may stand here. */ build: boolean; /** What is still to come here, once it is yours. */ later: string };
const P = (...at: [number, number][]): Pt[] => at.map(([x, z]) => ({ x, z }));

/** Home: from the highway up past the hay field, and from the woods in the west to North Road. Yours from the first day. */
export const HOME_LINE = P([-345, -374], [10, -374], [10, 2], [-345, 2]);
export const PLOTS: Record<PlotId, Plot> = {
  river: { name: 'River Landing', price: 2500, about: 'Quiet riverbank with bluegill and pike, and room for your fishing shed', where: 'Follow the farm lane west from Home, to the river', build: true, later: 'You can put your fishing shed here',
    line: P([-345, -294], [-426, -294], [-409, -250], [-422, -205], [-438, -160], [-345, -160]), sign: { x: -348.5, z: -194.5, yaw: Math.PI / 2 } },
  lake: { name: 'Lake Cabin', price: 6000, about: 'A cabin on the lake, by the boat ramp, with good fishing right off the shore', where: 'On Lake Road, north of the creek', build: false, later: 'The cabin cannot be opened yet',
    line: P([-436, -485], [-404, -487], [-384, -493], [-366, -497], [-352, -500], [-352, -456], [-372, -454.5], [-405, -460.5], [-436, -461]), sign: { x: -387.5, z: -460, yaw: 0 } },
  camp: { name: 'Hunting Camp', price: 8000, about: 'A cabin in the woods, with deer, rabbits and boar close by', where: 'On Lake Road, at the edge of the Big Woods', build: false, later: 'The cabin cannot be opened yet',
    line: P([262, -463], [330, -473], [462, -457], [482, -460], [482, -592], [262, -592]), sign: { x: 329, z: -475, yaw: 0 } },
};
/** Land that belongs to somebody else and is not for sale, for the map. */
const box = (x0: number, z0: number, x1: number, z1: number) => P([x0, z0], [x1, z0], [x1, z1], [x0, z1]);
export const NEIGHBORS: Pt[][] = [box(20, -368, 378, 2), box(390, -368, 798, 2), box(-694, -306, -561, 2), box(20, 402, 480, 546), box(-345, 442, 9, 646), box(-340, 45, 9, 296)];

export const owns = (g: Garden, id: PlotId) => g.land.includes(id);
/** Pay for it and it is yours for good. False, and nothing changes, if it is yours already or you cannot pay. */
export function buyLand(g: Garden, id: PlotId): boolean {
  const { price } = PLOTS[id];
  if (owns(g, id) || g.stand.cash < price) return false;
  g.stand.cash -= price; g.land.push(id);
  return true;
}
/** Which piece you can buy, or have bought, this is on, `in_` metres or more inside its line. */
export const plotAt = (p: Pt, in_ = 0): PlotId | null => PLOT_IDS.find((id) => sdPolygon(p, PLOTS[id].line) <= -in_) ?? null;

/** Where the markers along a line go: every corner, and in between no more than `apart` metres from the next. */
export const markers = (line: readonly Pt[], apart: number): Pt[] => line.flatMap((a, i) => { const b = line[(i + 1) % line.length], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / apart); return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })); });
