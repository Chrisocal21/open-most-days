/** Gardening by hand: which tool you hold, what you are pointing at, and what a click does to it. */
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { FIELDS } from '../world/plan';
import { BASKET, TOOLS, bedKey, carried, dig, middleOf, newGarden, pass, pick, plant, ripeCount, sizeOf, squareAt, water, type Bed, type Garden, type Tool } from './garden';
import { MOUND, createGardenView, type GardenView, type Hanging } from './gardenView';
import { createHeld, type Held } from './held';
import { loadFarm, saveFarm } from './save';
import { GardenSounds } from './sounds';

const NAMES: Record<Tool, string> = { hands: 'Empty hands', hoe: 'Hoe', seeds: 'Tomato seeds', can: 'Watering can', basket: 'Basket' };
/** How far you can work the ground, and reach a tomato (m). */
const REACH = 3.1, ARM = 2.5;
const SOIL = FIELDS.filter((f) => f.crop === 'garden');

/** What a click does to something that is not the garden. With `hold`, it goes on while the button is down. */
export type Special = { hint: string; ok: boolean; hold?: boolean; act?: () => void };
export type Gardening = {
  garden: Garden;
  view: GardenView;
  held: Held;
  sounds: GardenSounds;
  /** The next tool along, or the one before. */
  turn(by: 1 | -1): void;
  hold(tool: Tool): void;
  press(down: boolean): void;
  /** `walking` is null while you are flying: hands away. `hours` is the game's running clock. */
  update(dt: number, camera: PerspectiveCamera, hours: number, walking: { speed: number } | null): void;
  save(): Promise<void>;
  ready(on: boolean): void;
  /** Something about the garden was changed from outside: draw it and save it. */
  changed(): void;
  /** Asked first each frame: whether you are pointing at something else, like the stand. */
  special: ((eye: Vector3, ahead: Vector3, dt: number) => Special | null) | null;
};

export async function createGardening(valley: Valley, hours: number, ui: { bar: HTMLElement; hint: HTMLElement; dot: HTMLElement }): Promise<Gardening> {
  let saved: Garden | null = null, canSave = true;
  try { saved = await loadFarm(); } catch (e) {
    canSave = false; // never write over a save we could not read
    console.warn('save: the saved garden could not be read; playing without saving', e);
  }
  const garden = saved ?? newGarden(), view = await createGardenView(garden, valley.heightAt), held = await createHeld(view.fruit), sounds = new GardenSounds();
  const slots = TOOLS.map((t) => { const s = document.createElement('span'); s.textContent = NAMES[t]; ui.bar.append(s); return s; });
  const eye = new Vector3(), ahead = new Vector3(), spout = new Vector3(), ground = new Vector3();
  let tool: Tool = 'hands', pressed = false, fresh = false, last = hours, dirty = false, unsaved = 0, saving: Promise<void> | null = null, drops = 0, said = '';

  const mine = (s: { x: number; z: number }) => { const m = middleOf(s); return SOIL.some((f) => m.x > f.x0 + 1.5 && m.x < f.x1 - 1.5 && m.z > f.z0 + 1.5 && m.z < f.z1 - 1.5); };
  /** Where you are looking at the ground, if it is within reach. */
  const groundAhead = (): Vector3 | null => {
    for (let t = 0.4, y = 0; t < REACH; t += 0.05) {
      ground.copy(eye).addScaledVector(ahead, t);
      y = valley.heightAt(ground.x, ground.z) + (garden.beds.has(bedKey(squareAt(ground.x, ground.z).x, squareAt(ground.x, ground.z).z)) ? MOUND * 0.7 : 0);
      if (ground.y <= y) return ground;
    }
    return null;
  };
  /** The tomato nearest the crosshair: ripe ones win. */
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
  const show = () => slots.forEach((s, i) => s.classList.toggle('on', TOOLS[i] === tool));
  show();

  const save = () => {
    if (!canSave) return Promise.resolve();
    dirty = false; unsaved = 0;
    // one at a time, so an older save never lands on top of a newer one
    return (saving = (saving ?? Promise.resolve()).then(() => saveFarm(garden)).catch((e) => { dirty = true; console.warn('save: could not save the garden', e); }));
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) void save(); });

  /** What a click would do here, and whether it can. */
  const look = (bed: Bed | undefined, at: Vector3 | null, square: { x: number; z: number } | null, t: Hanging | null): { hint: string; ok: boolean; act?: () => void } => {
    const full = carried(garden) >= BASKET, p = bed?.plant;
    if (tool === 'hands' || tool === 'basket') {
      if (t && t.ripe >= 1) return full ? { hint: 'The basket is full', ok: false } : { hint: 'Click to pick', ok: true, act: () => {
        if (!pick(garden, t.bed.x, t.bed.z, t.spot)) return;
        view.shake(t.bed); held.take(ground.set(t.x, t.y, t.z)); sounds.play('pick', 0.9); changed();
      } };
      if (t) return { hint: 'Still green', ok: false };
      if (!bed) return { hint: '', ok: false };
      if (!p) return { hint: 'Ready for a seed', ok: false };
      const ripe = ripeCount(p), state = ripe ? `${ripe} ripe` : sizeOf(p) < 1 ? `Growing, ${Math.max(1, Math.round(sizeOf(p) * 100))}% grown` : 'Tomatoes on the way';
      return { hint: bed.wet > 0 ? state : `${state}. The soil is dry, so it is waiting for water`, ok: false };
    }
    if (!square || !at) return { hint: '', ok: false };
    if (tool === 'hoe') {
      if (bed) return { hint: p ? '' : 'Dug. Ready for a seed', ok: false };
      if (!mine(square)) return { hint: 'The garden is the dark soil by the barn', ok: false };
      return { hint: 'Click to dig', ok: true, act: () => {
        const { x, z } = square, m = middleOf(square), away = ahead.clone();
        held.swing(() => { if (dig(garden, x, z)) changed(); view.dirt(m.x, m.z, away); sounds.play('hoe', 2.6, 0.72); });
      } };
    }
    if (!bed) return { hint: mine(square) ? 'Dig here first, with the hoe' : '', ok: false };
    if (tool === 'seeds') return p ? { hint: 'Already planted', ok: false } : { hint: 'Click to plant', ok: true, act: () => { if (plant(garden, bed.x, bed.z, 'tomato')) { held.dip(); sounds.play('plant', 1); changed(); } } };
    return { hint: bed.wet > 0.97 ? 'Soaked' : 'Hold to water', ok: bed.wet <= 0.97 };
  };

  const self: Gardening = {
    garden, view, held, sounds, changed, special: null,
    turn(by) { tool = TOOLS[(TOOLS.indexOf(tool) + by + TOOLS.length) % TOOLS.length]; show(); },
    hold(t) { tool = t; show(); },
    press(down) { pressed = down; fresh ||= down; }, // a quick click can start and end between two frames
    update(dt, camera, now, walking) {
      pass(garden, now - last); last = now;
      camera.getWorldDirection(ahead); eye.copy(camera.position);
      const at = walking && groundAhead(), square = at ? squareAt(at.x, at.z) : null, bed = square ? garden.beds.get(bedKey(square.x, square.z)) : undefined;
      const picking = tool === 'hands' || tool === 'basket', t = walking && picking ? tomatoAhead() : null, other = walking ? self.special?.(eye, ahead, dt) ?? null : null, can: Special = other ?? look(bed, at, square, t);
      const near = !!walking && SOIL.some((f) => eye.x > f.x0 - 8 && eye.x < f.x1 + 8 && eye.z > f.z0 - 8 && eye.z < f.z1 + 8);
      say(walking ? can.hint : '');
      ui.bar.classList.toggle('show', near || (!!walking && tool !== 'hands'));
      ui.dot.classList.toggle('show', !!walking && (near || !!other || tool !== 'hands'));
      ui.dot.classList.toggle('ok', can.ok);
      view.mark(walking && !other && !picking && square && (bed || mine(square)) ? square : null, can.ok);
      view.glow(!other && t && t.ripe >= 1 ? t : null);
      // the hoe keeps swinging while you hold the button; planting and picking are one press each
      if (walking && can.act && (fresh || (pressed && (other ? other.hold : tool === 'hoe')))) can.act();
      fresh = false;
      const pour = !!walking && !other && tool === 'can' && pressed;
      held.object.visible = !!walking;
      held.update(dt, camera, { tool, pour, moving: walking?.speed ?? 0, tomatoes: carried(garden) });
      const flow = pour ? held.tipped : 0;
      sounds.water(flow > 0.5 ? 0.8 : 0);
      if (flow > 0.6) {
        held.spout(spout);
        const to = at ?? ground.copy(eye).addScaledVector(ahead, 1.6).setY(valley.heightAt(eye.x, eye.z));
        for (drops += dt * 110; drops >= 1; drops--) view.drop(spout, to);
        if (bed && water(garden, bed.x, bed.z, dt)) changed();
      }
      view.update(dt, camera);
      unsaved += dt;
      if ((dirty && unsaved > 2) || (garden.beds.size && unsaved > 30)) void save();
    },
    save,
    ready(on) { view.ready(on); held.ready(on); },
  };
  return self;
}
