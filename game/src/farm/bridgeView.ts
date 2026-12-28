/** Draws the bridge over the creek: broken off behind its barricades, going up timber by timber, and done. */
import { Group, type Mesh, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import type { Buildings } from '../world/buildings';
import { Kit } from '../world/kit';
import { createSigns } from '../world/signs';
import { barricade } from '../world/works';
import { BARS, BAR_WIDE, BRIDGE, LONG, MIDDLE, begun, floorAlong, mended } from './bridge';
import type { Garden } from './garden';
import { LOOKS, createAssembly, type Piece } from './raisingView';

/** Where its two rows of posts stand, in metres north of its middle. */
const BENTS = [-2.6, 4.5], PLANKS = 62;
/** The bridge taken apart, in the order it goes up. Its own metres: x runs north from its middle, y is the real height. */
export function bridgePieces(): Piece[] {
  const out: Piece[] = [], W = BRIDGE.half, end = LONG / 2, add = (look: Piece['look'], at: Piece['at'], size: Piece['size'], lean = 0) => out.push({ look, at, size, lean });
  const top = (x: number) => floorAlong(x + end), slope = Math.atan2(top(1) - top(0), 1), stops = [-end, ...BENTS, end], spans = stops.slice(1).map((b, i) => ({ mid: (stops[i] + b) / 2, long: b - stops[i] }));
  for (const e of [-1, 1]) add('concrete', [e * (end - 0.45), top(e * end) - 1.05, 0], [0.9, 1.1, 2 * W + 0.4]);
  for (const x of BENTS) { const high = top(x) - 0.75 - 0.9; for (const z of [-W + 0.4, 0, W - 0.4]) add('timber', [x, 0.9 + high / 2, z], [0.3, high, 0.3]); }
  for (const x of BENTS) add('timber', [x, top(x) - 0.6, 0], [0.32, 0.3, 2 * W + 0.5]);
  for (const { mid, long } of spans) for (const z of [-W + 0.4, 0, W - 0.4]) add('timber', [mid, top(mid) - 0.27, z], [long + 0.02, 0.38, 0.26], slope);
  for (let i = 0; i < PLANKS; i++) { const x = -end + (LONG * (i + 0.5)) / PLANKS; add('gray', [x, top(x) - 0.04, 0], [LONG / PLANKS - 0.02, 0.08, 2 * W + 0.3]); }
  for (const e of [-1, 1]) for (let i = 0; i <= 7; i++) { const x = -end + 0.1 + ((LONG - 0.2) * i) / 7; add('gray', [x, top(x) + 0.42, e * W], [0.15, 1.3, 0.15]); }
  for (const e of [-1, 1]) for (const { mid, long } of spans) for (const h of [0.5, 0.98]) add('frame', [mid, top(mid) + h, e * (W - 0.1)], [long, 0.18, 0.06], slope);
  return out;
}

export function createBridgeView(mesh: Buildings['mesh'], valley: Pick<Valley, 'heightAt' | 'waterLevelAt' | 'isWater'>) {
  const object = new Group(), shut = new Group(), stumps = new Group(), pieces = bridgePieces(), rising = createAssembly(mesh, pieces, (k) => [-14, valley.heightAt(BRIDGE.x, MIDDLE + 14), (k - 1) * 1.4]);
  object.name = 'bridge';
  const bars = new Kit(), old = new Kit(), whole = new Kit();
  for (const { x, z, yaw } of BARS) {
    barricade(bars.at(x, valley.heightAt(x, z), z, yaw), BAR_WIDE);
    // what is left of the old one, going down into the water
    const d = -Math.cos(yaw); let edge = z; while (Math.abs(edge - z) < 40 && !valley.isWater(x, edge)) edge += d * 0.4;
    for (let i = 0; i < 3; i++) for (const s of [-1.9, 1.9]) old.at(x + s, valley.waterLevelAt(x, edge), edge + d * i * 1.7).beam([0, -1.6, 0], [s * 0.05 * i, 0.9 - i * 0.35, d * 0.12 * i], 0.24, 0.24, LOOKS.timber);
  }
  shut.add(mesh(bars, 'bridge barricades'), createSigns(BARS.map(({ x, z, yaw }) => ({ text: 'BRIDGE OUT', x, y: valley.heightAt(x, z) + 1.75, z: z + Math.cos(yaw) * 0.14, yaw, w: 2, h: 0.6, style: 'warn' as const }))));
  stumps.add(mesh(old, 'old bridge'));
  whole.at(0, 0, 0);
  for (const { look, at: [x, y, z], size: [w, h, d], lean = 0 } of pieces) {
    const c = (Math.cos(lean) * w) / 2, s = (Math.sin(lean) * w) / 2;
    if (h > w && h > d) whole.post(x, y - h / 2, z, w, h, LOOKS[look]); else if (d > w) whole.box(x, y - h / 2, z, w, h, d, LOOKS[look]); else whole.beam([x - c, y - s, z], [x + c, y + s, z], d, h, LOOKS[look]);
  }
  const done = mesh(whole, 'mended bridge');
  for (const o of [done, rising.object]) { o.position.set(BRIDGE.x, 0, MIDDLE); o.rotation.y = Math.PI / 2; }
  object.add(shut, stumps, done, rising.object);
  let warming = false;
  return {
    object: object as Object3D,
    update(g: Garden) {
      if (warming) return;
      done.visible = mended(g); shut.visible = !done.visible; stumps.visible = !begun(g); rising.object.visible = begun(g) && !done.visible;
      if (rising.object.visible) rising.show(g.bridge!);
    },
    ready(on: boolean) { warming = on; if (on) rising.show(0.5); object.traverse((o) => { if (on) o.visible = true; if (o.parent !== rising.object) (o as Mesh).frustumCulled = !on; }); },
  };
}
