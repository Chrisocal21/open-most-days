/** Gardening by hand: which tool you hold, what you are pointing at, and what a click does to it. */
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { FIELDS } from '../world/plan';
import { BASKET, BOXED, CROP_NAME, noRoom, PULLED, SEED, TOOLS, bedKey, carried, dig, middleOf, newGarden, live, pick, plant, ripeCount, sizeOf, squareAt, total, water, type Bed, type Garden, type Tool } from './garden';
import { pace } from './garage';
import type { PlantLight } from '../land/plants/material';
import { MOUND, createGardenView, type GardenView, type Hanging } from './gardenView';
import { onTrack } from './machines';
import { MOST_BARRELS, MOST_BOXES, beside, boxes, hookups, placeBarrel, placeBox, takeBarrel, takeBox, unload } from './planters';
import { BARREL, SOIL as FILL } from './planterView';
import { createHeld, type Held } from './held';
import { loadFarm, saveFarm } from './save';
import { GardenSounds } from './sounds';

const NAMES: Record<Tool, string> = { hands: 'Empty hands', hoe: 'Hoe', seeds: 'Tomato seeds', corn: 'Corn seeds', carrot: 'Carrot seeds', potato: 'Seed potatoes', onion: 'Onion seeds', lettuce: 'Lettuce seeds', strawberry: 'Strawberry seeds', can: 'Watering can', basket: 'Basket', box: 'Planter box', barrel: 'Water barrel', rod: 'Fishing rod', bow: 'Bow' };
/** How far you can work the ground, and reach a tomato (m). */
const REACH = 3.1, ARM = 2.5;
const SOIL = FIELDS.filter((f) => f.crop === 'garden');

/** What a click does to something that is not the garden. With `hold`, it goes on while the button is down. */
export type Special = { hint: string; ok: boolean; hold?: boolean; /** Somebody is saying it. */ speech?: boolean; act?: () => void };
export type Gardening = {
  garden: Garden;
  view: GardenView;
  held: Held;
  sounds: GardenSounds;
  /** The next tool along, or the one before. */
  turn(by: 1 | -1): void;
  hold(tool: Tool): void;
  readonly tool: Tool;
  press(down: boolean): void;
  /** `walking` is null while you are flying: hands away. `hours` is the game's running clock. */
  update(dt: number, camera: PerspectiveCamera, hours: number, walking: { speed: number } | null): void;
  /** If you are in a planter or a barrel, the nearest place outside it. */
  push(x: number, z: number, r: number): { x: number; z: number } | null;
  save(): Promise<void>;
  ready(on: boolean): void;
  /** Something about the garden was changed from outside: draw it and save it. */
  changed(): void;
  /** Standing by water deep enough to fish: the rod comes out, and the garden tools go away. */
  shore: boolean;
  /** Asked first each frame: whether you are pointing at something else, like the stand. */
  special: ((eye: Vector3, ahead: Vector3, dt: number) => Special | null) | null;
  /** What to say while your hands are away: at the wheel. */
  away: string;
};

export async function createGardening(valley: Valley, light: PlantLight, hours: number, ui: { bar: HTMLElement; hint: HTMLElement; dot: HTMLElement }): Promise<Gardening> {
  let saved: Garden | null = null, canSave = true;
  try { saved = await loadFarm(); } catch (e) {
    canSave = false; // never write over a save we could not read
    console.warn('save: the saved garden could not be read; playing without saving', e);
  }
  const garden = saved ?? newGarden(), view = await createGardenView(garden, valley.heightAt, light), held = await createHeld(view.fruit, view.loose), sounds = new GardenSounds();
  const slots = TOOLS.map((t) => { const s = document.createElement('span'); s.textContent = NAMES[t]; ui.bar.append(s); return s; });
  const eye = new Vector3(), ahead = new Vector3(), spout = new Vector3(), ground = new Vector3();
  let tool: Tool = 'hands', pressed = false, fresh = false, last = hours, dirty = false, unsaved = 0, saving: Promise<void> | null = null, drops = 0, said = '';

  const mine = (s: { x: number; z: number }) => { const m = middleOf(s); return SOIL.some((f) => m.x > f.x0 + 1.5 && m.x < f.x1 - 1.5 && m.z > f.z0 + 1.5 && m.z < f.z1 - 1.5); };
  /** Where you are looking at the ground, if it is within reach. */
  const groundAhead = (): Vector3 | null => {
    for (let t = 0.4, y = 0; t < REACH; t += 0.05) {
      ground.copy(eye).addScaledVector(ahead, t);
      const s = squareAt(ground.x, ground.z), k = bedKey(s.x, s.z), b = garden.beds.get(k);
      y = valley.heightAt(ground.x, ground.z) + (b ? MOUND * 0.7 + (b.box ? FILL : 0) : garden.barrels.has(k) ? BARREL : 0);
      if (ground.y <= y) return ground;
    }
    return null;
  };
  /** The tomato or ear nearest the crosshair: ripe ones win. */
  const tomatoAhead = (): Hanging | null => {
    let best: Hanging | null = null, least = Infinity;
    for (const h of view.hanging) {
      const dx = h.x - eye.x, dy = h.y - eye.y, dz = h.z - eye.z, along = dx * ahead.x + dy * ahead.y + dz * ahead.z;
      if (along < 0.15 || along > ARM) continue;
      const off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along)) - h.r;
      if (off > 0.045) continue;
      const cost = Math.max(0, off) + along * 0.02 + (h.ripe >= 1 ? 0 : 1);
      if (cost < least) { least = cost; best = h; }
    }
    return best;
  };
  const changed = () => { dirty = true; view.touch(); };
  const say = (t: string) => { if (t !== said) ui.hint.textContent = said = t; };
  const speech = (on: boolean) => { if (on !== ui.hint.classList.contains('speech')) ui.hint.classList.toggle('speech', on); };
  /** The garden's tools in the garden, the rod by the water, the bow everywhere else. */
  const within = (t: Tool) => t === 'hands' || t === tool || (t === 'bow' ? !home : t === 'rod' ? self.shore : home);
  let wasShore = false, home = false;
  const show = () => slots.forEach((s, i) => { s.classList.toggle('on', TOOLS[i] === tool); s.hidden = !within(TOOLS[i]); });

  const save = () => {
    if (!canSave) return Promise.resolve();
    dirty = false; unsaved = 0;
    // one at a time, so an older save never lands on top of a newer one
    return (saving = (saving ?? Promise.resolve()).then(() => saveFarm(garden)).catch((e) => { dirty = true; console.warn('save: could not save the garden', e); }));
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) void save(); });

  const title = (t: string) => t[0].toUpperCase() + t.slice(1);
  /** What a click would do here, and whether it can. */
  const look = (bed: Bed | undefined, at: Vector3 | null, square: { x: number; z: number } | null, t: Hanging | null): { hint: string; ok: boolean; act?: () => void } => {
    if (tool === 'bow') return { hint: '', ok: false };
    if (tool === 'rod') return { hint: self.shore ? '' : 'Take the rod to the water', ok: false };
    const full = carried(garden) >= BASKET, barrel = square && garden.barrels.get(bedKey(square.x, square.z));
    if (barrel && !(t && t.ripe >= 1)) {
      const n = total(barrel.crate), row = [...hookups(garden).values()].filter((b) => b === barrel).length;
      if (tool === 'barrel') return n ? { hint: 'Empty the crate first', ok: false } : { hint: 'Click to take the barrel away', ok: true, act: () => { if (takeBarrel(garden, barrel.x, barrel.z)) { sounds.play('hoe', 1.6, 0.55); changed(); } } };
      if (tool !== 'hands' && tool !== 'basket') return { hint: '', ok: false };
      if (!n) return { hint: row ? `Looking after ${row} planter${row === 1 ? '' : 's'}. The crate is empty` : 'Nothing is hooked up. Put a planter beside it', ok: false };
      return full ? { hint: `${n} in the crate. Your basket is full`, ok: false } : { hint: `Click to take the ${n} in the crate`, ok: true, act: () => { if (unload(barrel, garden.basket)) { sounds.play('pick', 0.9); changed(); } } };
    }
    if (tool === 'hands' || tool === 'basket') {
      const p = (t?.bed ?? bed)?.plant;
      if (t && t.ripe >= 1) return full ? { hint: 'The basket is full', ok: false } : { hint: PULLED.includes(p!.crop) ? 'Click to pull it up' : p!.crop === 'lettuce' ? 'Click to cut it' : 'Click to pick', ok: true, act: () => {
        const { crop } = p!;
        if (!pick(garden, t.bed.x, t.bed.z, t.spot)) return;
        view.shake(t.bed); held.take(ground.set(t.x, t.y, t.z), crop); sounds.play('pick', 0.9); changed();
      } };
      if (t) return { hint: p && (PULLED.includes(p.crop) || p.crop === 'lettuce') ? 'Still small' : 'Still green', ok: false };
      if (!bed) return { hint: '', ok: false };
      if (!p) return { hint: 'Ready for a seed', ok: false };
      const ripe = ripeCount(p), state = ripe ? `${ripe} ripe` : sizeOf(p) < 1 ? `Growing, ${Math.max(1, Math.round(sizeOf(p) * 100))}% grown` : `${title(CROP_NAME[p.crop][1])} on the way`;
      return { hint: bed.wet > 0 ? state : `${state}. The soil is dry, so it is waiting for water`, ok: false };
    }
    if (!square || !at) return { hint: '', ok: false };
    const p = bed?.plant;
    if (tool === 'box' || tool === 'barrel') {
      const { x, z } = square, isBox = tool === 'box', full = isBox ? boxes(garden) >= MOST_BOXES || (!bed && noRoom(garden, x, z)) : garden.barrels.size >= MOST_BARRELS;
      const act = (what: (g: Garden, x: number, z: number) => boolean) => () => { if (what(garden, x, z)) { sounds.play('hoe', 1.6, 0.55); changed(); } };
      if (isBox && bed?.box) return p ? { hint: 'Something is growing in it', ok: false } : { hint: 'Click to take the empty planter away', ok: true, act: act(takeBox) };
      if (bed && (p || !isBox)) return { hint: 'This bed is in use', ok: false };
      if (!mine(square)) return { hint: 'Planters go on the dark soil by the barn', ok: false };
      if (onTrack(x, z)) return { hint: 'The farm machines drive here. Try closer to the barn', ok: false };
      if (full) return { hint: `That is the most ${isBox ? 'planters' : 'barrels'} there can be`, ok: false };
      const next = beside(square).some((s) => garden.beds.get(bedKey(s.x, s.z))?.box || (isBox && garden.barrels.has(bedKey(s.x, s.z))));
      return { hint: isBox ? (next ? 'Click to hook a planter on here' : 'Click to set down a planter') : next ? 'Click to hook up a water barrel' : 'Click to set down a barrel. It waters planters that touch it', ok: true, act: act(isBox ? placeBox : placeBarrel) };
    }
    if (tool === 'hoe') {
      if (bed) return { hint: p ? '' : 'Dug. Ready for a seed', ok: false };
      if (!mine(square)) return { hint: 'The garden is the dark soil by the barn', ok: false };
      return { hint: 'Click to dig', ok: true, act: () => {
        const { x, z } = square, m = middleOf(square), away = ahead.clone();
        held.swing(() => { if (dig(garden, x, z)) changed(); view.dirt(m.x, m.z, away); sounds.play('hoe', 2.6, 0.72); });
      } };
    }
    if (!bed) return { hint: mine(square) ? 'Dig here first, with the hoe' : '', ok: false };
    const crop = SEED[tool];
    if (crop && !BOXED.includes(crop) && bed.box) return { hint: `${title(CROP_NAME[crop][1])} ${crop === 'corn' ? 'needs' : 'need'} real ground, not a planter`, ok: false };
    if (crop) return p ? { hint: 'Already planted', ok: false } : { hint: 'Click to plant', ok: true, act: () => { if (plant(garden, bed.x, bed.z, crop)) { held.dip(); sounds.play('plant', 1); changed(); } } };
    if (bed.box && hookups(garden).has(bed)) return { hint: 'The barrel waters this one', ok: false };
    return { hint: bed.wet > 0.97 ? 'Soaked' : 'Hold to water', ok: bed.wet <= 0.97 };
  };

  const self: Gardening = {
    garden, view, held, sounds, changed, special: null, shore: false, away: '',
    get tool() { return tool; },
    turn(by) { const all = TOOLS.filter(within); tool = all[(all.indexOf(tool) + by + all.length) % all.length]; show(); },
    hold(t) { tool = t; show(); },
    press(down) { pressed = down; fresh ||= down; }, // a quick click can start and end between two frames
    update(dt, camera, now, walking) {
      live(garden, now - last); last = now;
      camera.getWorldDirection(ahead); eye.copy(camera.position);
      const at = walking && groundAhead(), square = at ? squareAt(at.x, at.z) : null, bed = square ? garden.beds.get(bedKey(square.x, square.z)) : undefined;
      const picking = tool === 'hands' || tool === 'basket', t = walking && picking ? tomatoAhead() : null, other = walking ? self.special?.(eye, ahead, dt) ?? null : null, can: Special = other ?? look(bed, at, square, t);
      const near = !!walking && SOIL.some((f) => eye.x > f.x0 - 3 && eye.x < f.x1 + 3 && eye.z > f.z0 - 3 && eye.z < f.z1 + 3);
      say(walking ? can.hint : self.away); speech(walking !== null && 'speech' in can && can.speech === true);
      if (self.shore !== wasShore || (walking && near !== home)) { wasShore = self.shore; if (walking) home = near; show(); }
      ui.bar.classList.toggle('show', !!walking);
      ui.dot.classList.toggle('show', !!walking && (near || !!other || tool !== 'hands'));
      ui.dot.classList.toggle('ok', can.ok);
      view.mark(walking && !other && !picking && tool !== 'rod' && tool !== 'bow' && square && (bed || mine(square)) ? square : null, can.ok);
      view.glow(!other && t && t.ripe >= 1 ? t : null);
      // the hoe keeps swinging while you hold the button; planting and picking are one press each
      if (walking && can.act && (fresh || (pressed && (other ? other.hold : tool === 'hoe')))) can.act();
      fresh = false;
      const pour = !!walking && !other && tool === 'can' && pressed;
      held.object.visible = !!walking;
      held.update(dt, camera, { tool, pour, moving: walking?.speed ?? 0, basket: garden.basket, pace: pace(garden, 'hoe') });
      const flow = pour ? held.tipped : 0;
      sounds.water(flow > 0.5 ? 0.8 : 0);
      if (flow > 0.6) {
        held.spout(spout);
        const to = at ?? ground.copy(eye).addScaledVector(ahead, 1.6).setY(valley.heightAt(eye.x, eye.z));
        for (drops += dt * 110; drops >= 1; drops--) view.drop(spout, to);
        if (bed && water(garden, bed.x, bed.z, dt * pace(garden, 'can'))) changed();
      }
      view.update(dt, camera);
      unsaved += dt;
      if ((dirty && unsaved > 2) || (garden.beds.size && unsaved > 30)) void save();
    },
    push(x, z, r) {
      const solid = (i: number, j: number) => { const k = bedKey(i, j); return !!garden.beds.get(k)?.box || garden.barrels.has(k); };
      let best: { x: number; z: number } | null = null, least = Infinity;
      const s = squareAt(x, z);
      for (let i = s.x - 1; i <= s.x + 1; i++) for (let j = s.z - 1; j <= s.z + 1; j++) {
        if (!solid(i, j)) continue;
        const m = middleOf({ x: i, z: j }), dx = x - m.x, dz = z - m.z, need = 0.5 + r;
        if (Math.abs(dx) >= need || Math.abs(dz) >= need) continue;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // out by the nearest side that has nothing against it
          const d = need - (a ? dx * a : dz * b);
          if (d < least && !solid(i + a, j + b)) { least = d; best = a ? { x: m.x + a * need, z } : { x, z: m.z + b * need }; }
        }
      }
      return best;
    },
    save,
    ready(on) { view.ready(on); held.ready(on); },
  };
  show();
  return self;
}
