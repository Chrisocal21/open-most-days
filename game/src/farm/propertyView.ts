/** Draws the property lines: a post at every corner and along the way, orange where the land is for sale and white and green where it is yours, and the sign by the road. */
import { Group, type Mesh, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import type { Buildings } from '../world/buildings';
import { Kit, type Look } from '../world/kit';
import { ROADS } from '../world/plan';
import { createSigns, type Sign } from '../world/signs';
import { distToSegment } from '../land/valley/geom';
import type { Garden } from './garden';
import { HOME_LINE, PLOTS, PLOT_IDS, markers, owns } from './property';
import type { Pt } from '../land/valley/types';

const post: Look = { layer: 'wood', tint: [0.86, 0.84, 0.8] }, board: Look = { layer: 'planks' }, white: Look = { layer: 'plain', tint: [0.86, 0.85, 0.8] }, green: Look = { layer: 'plain', tint: [0.16, 0.36, 0.2] }, orange: Look = { layer: 'plain', tint: [0.9, 0.36, 0.08] };
/** Metres between posts. */
const APART = 28;
type Ground = Pick<Valley, 'heightAt' | 'waterDepthAt' | 'trunksNear'>;

export function createPropertyView(mesh: Buildings['mesh'], ground: Ground) {
  const object = new Group(), { heightAt } = ground;
  object.name = 'property';
  const clear = (p: Pt) => ground.waterDepthAt(p.x, p.z) <= 0 && !ground.trunksNear(p.x, p.z, 0.3).length && !ROADS.some((r) => r.points.some((b, i) => i > 0 && distToSegment(p, r.points[i - 1], b) < r.half + 0.6));
  const stakes = (k: Kit, line: readonly Pt[], mine: boolean) => {
    for (const p of markers(line, APART)) if (clear(p)) {
      k.at(p.x, heightAt(p.x, p.z), p.z, 0.3);
      if (mine) k.post(0, -0.3, 0, 0.11, 1.35, white).box(0, 1.05, 0, 0.14, 0.14, 0.14, green);
      else k.post(0, -0.3, 0, 0.06, 1.45, post).box(0, 0.95, 0, 0.085, 0.14, 0.085, orange).box(0.14, 1, 0, 0.24, 0.06, 0.012, orange);
    }
  };
  const make = (name: string, draw: (k: Kit) => Sign[]) => { const g = new Group(), k = new Kit(), signs = draw(k); g.name = name; g.add(mesh(k, name)); if (signs.length) g.add(createSigns(signs)); object.add(g); return g; };
  make('home line', (k) => { stakes(k, HOME_LINE, true); return []; });
  const all = PLOT_IDS.map((id) => {
    const { name, price, sign: s, line } = PLOTS[id], y = heightAt(s.x, s.z), face = { x: s.x + Math.sin(s.yaw) * 0.02, z: s.z + Math.cos(s.yaw) * 0.02, yaw: s.yaw, w: 2.1 };
    const stand = (k: Kit) => { k.at(s.x, y, s.z, s.yaw); for (const e of [-1, 1]) k.post(e * 0.95, -0.4, -0.05, 0.11, 2.45, post); k.box(0, 0.8, 0, 2.25, 1.12, 0.04, board); };
    const sale = make(`${id} for sale`, (k) => { stakes(k, line, false); stand(k); return [
      { ...face, text: 'LAND FOR SALE', y: y + 1.72, h: 0.33, style: 'warn' }, { ...face, text: name.toUpperCase(), y: y + 1.36, h: 0.33, style: 'board' }, { ...face, text: `$${price.toLocaleString('en-US')}`, y: y + 1, h: 0.33, style: 'paint' }]; });
    const mine = make(`${id} yours`, (k) => { stakes(k, line, true); stand(k); return [
      { ...face, text: name.toUpperCase(), y: y + 1.56, h: 0.42, style: 'navy' }, { ...face, text: 'PRIVATE LAND', y: y + 1.1, h: 0.33, style: 'board' }]; });
    return { id, sale, mine };
  });
  let warming = false;
  return {
    object: object as Object3D,
    update(g: Garden) { if (!warming) for (const p of all) { p.mine.visible = owns(g, p.id); p.sale.visible = !p.mine.visible; } },
    ready(on: boolean) { warming = on; object.traverse((o) => { if (on) o.visible = true; (o as Mesh).frustumCulled = !on; }); },
  };
}
