/** The farmhand, the tractor, the stand and the job menu, joined to the garden and the page. */
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { pushOutOf } from '../world/farmyard';
import { createCrewView, type CrewView } from './crewView';
import { Farmhand } from './farmhand';
import { CROP_IDS, CROP_NAME, total, type CropId } from './garden';
import type { Gardening, Special } from './gardening';
import { COOK, CUTS, COLUMNS, DEEP, FISH, FOOD, MEALS, canLay, carriedFish, lay, makeSalad, missing, ready, sellFood, serve, takeOff } from './kitchen';
import { createKitchenView } from './kitchenView';
import { JOBS, needs, report, type Job } from './needs';
import { BOARD, CASH, FISH_PART, GRILL, HALF, KITCHEN, MEAL_PART, OUT, PLACE, STAND, STORE, collect, onCounter, sellWhileAway, stock, stored } from './stand';

const NAMES: Record<Job, string> = { dig: 'Dig beds', plow: 'Plow the field', plant: 'Plant tomatoes', corn: 'Plant corn', carrot: 'Plant carrots', potato: 'Plant potatoes', onion: 'Plant onions', lettuce: 'Plant lettuce', strawberry: 'Plant strawberries', water: 'Water', pick: 'Pick what is ripe', stand: 'Run the stand', cook: 'Cook meals' };
/** Seconds between each one while you hold the button at the stand. */
const EACH = 0.08;

export type Crew = {
  view: CrewView; hand: Farmhand;
  /** Shows and hides the job menu. */
  readonly open: boolean; show(): void; hide(): void;
  update(dt: number, camera: PerspectiveCamera): void;
  /** If you are in the tractor, the nearest place outside it. */
  push(x: number, z: number, r: number): { x: number; z: number } | null;
};

export async function createCrew(gardening: Gardening, valley: Valley, ui: { menu: HTMLDialogElement; purse: HTMLElement; closed: () => void }): Promise<Crew> {
  const { garden, sounds } = gardening, view = await createCrewView(valley.heightAt, gardening.view.fruit, gardening.view.loose), eye = new Vector3(), from = new Vector3(), to = new Vector3();
  const kitchen = await createKitchenView(valley.heightAt, gardening.view.fruit, gardening.view.loose);
  view.object.add(kitchen.object);
  const people = view.ready;
  view.ready = (on) => { people(on); kitchen.ready(on); };
  const near = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - eye.x, z - eye.z) / 22) ** 2;
  const hand = new Farmhand(garden, (d) => {
    const loud = near(d.x, d.z);
    if (d.what === 'dug' || d.what === 'plowed') { gardening.view.dirt(d.x, d.z, to.set(0, 0, 0)); if (loud) sounds.play('hoe', loud * 2, 0.72); }
    if (d.what === 'planted' && loud) sounds.play('plant', loud);
    if (d.what === 'picked') { if (d.bed) gardening.view.shake(d.bed); if (loud) sounds.play('pick', loud); }
    if (d.what === 'cooked' && loud) sounds.play('hoe', loud * 0.8, 1.9);
    gardening.changed();
  });

  // ---------- the stand, by hand ----------
  const ground = valley.heightAt(STAND.x, STAND.z), partAt = CROP_IDS.map((c) => ({ c, at: new Vector3(STAND.x + PLACE[c], ground + 1, STAND.z) })), boxAt = new Vector3(STAND.x + CASH, ground + 1.05, STAND.z + 0.1);
  const fishAt = new Vector3(STAND.x + FISH_PART, ground + 1, STAND.z), mealsAt = [-0.5, 0, 0.5].map((x) => new Vector3(STAND.x + MEAL_PART + x, ground + 1, STAND.z));
  const kGround = valley.heightAt(KITCHEN.x, KITCHEN.z), grillAt = COLUMNS.map((c, i) => ({ c, at: new Vector3(KITCHEN.x + GRILL + (i - 1) * 0.4, kGround + 0.95, KITCHEN.z) })), boardAt = new Vector3(KITCHEN.x + BOARD, kGround + 0.95, KITCHEN.z);
  let wait = 0, cuts = 0;
  /** The grill and the cutting board. What you cook goes straight out on the stand. */
  const cooking = (off: (p: Vector3) => number): Special | null => {
    const k = garden.kitchen;
    if (off(boardAt) < 0.42) {
      const need = missing(garden).map((c) => CROP_NAME[c][c === 'tomato' ? 1 : 0]);
      if (need.length) return { hint: `A salad needs a lettuce, a carrot, an onion and 2 tomatoes. Missing: ${need.join(', ')}`, ok: false };
      return { hint: cuts ? `Keep chopping, ${CUTS - cuts} to go` : `Click to chop a salad. It sells for $${FOOD.salad.price}`, ok: true, act: () => {
        cuts++; kitchen.chop(); sounds.play('hoe', 1.1, 2.1);
        if (cuts < CUTS) return;
        cuts = 0;
        if (makeSalad(garden)) { sounds.play('pick', 0.8, 1.2); gardening.changed(); }
      } };
    }
    const spot = grillAt.reduce((m, p) => (off(p.at) < off(m.at) ? p : m));
    if (off(spot.at) > 0.38) return null;
    const { c } = spot, first = COLUMNS.indexOf(c) * DEEP, on = k.grill.slice(first, first + DEEP).filter((s) => s !== null), what = c === 'fish' ? 'fish' : CROP_NAME[c][1], done = on.filter(ready).length;
    if (done) return { hint: `Click to take ${done === 1 ? 'it' : `${done}`} off and put ${done === 1 ? 'it' : 'them'} on the stand`, ok: true, act: () => { if (takeOff(garden, c)) { sounds.play('pick', 0.9); gardening.changed(); } } };
    if (canLay(garden, c)) return { hint: `Click to lay ${what} on the grill`, ok: true, act: () => { if (lay(garden, c)) { sounds.play('hoe', 0.8, 1.9); gardening.changed(); } } };
    return { hint: on.length ? `Cooking, ${Math.max(1, Math.round((Math.min(...on.map((s) => s.done)) / COOK) * 100))}% done` : c === 'fish' ? 'Fish go here. Catch some at the lake' : `No ${what} in your basket or at the stand`, ok: false };
  };
  gardening.special = (e, ahead, dt) => {
    wait -= dt;
    if (Math.abs(e.x - STAND.x) > HALF + 6 || Math.abs(e.z - STAND.z) > 5) return null;
    /** How far the crosshair passes from a point. */
    const off = (p: Vector3) => { from.copy(p).sub(e); const along = from.dot(ahead); return along < 0 ? Infinity : from.addScaledVector(ahead, -along).length(); };
    const s = garden.stand, b = off(boxAt), near = partAt.reduce((m, p) => (off(p.at) < off(m.at) ? p : m)), crop: CropId = near.c;
    if (b < 0.32) return s.box ? { hint: `Click to take $${s.box}`, ok: true, act: () => { collect(s); sounds.play('pick', 0.8, 1.5); gardening.changed(); } } : { hint: 'The cash box is empty', ok: false };
    if (e.x > KITCHEN.x - 2.4) { const c = cooking(off); if (c) return c; }
    const k = garden.kitchen, meals = Math.min(...mealsAt.map(off));
    if (off(fishAt) < Math.min(0.6, off(near.at), meals)) {
      const out = FISH.map((f) => `${k.out[f]} ${FOOD[f].name[0]}`).join(' and ');
      if (!carriedFish(k)) return { hint: `${out} on ice. You have no fish with you`, ok: false };
      return { hint: `Hold to lay your fish on ice. ${out} for sale`, ok: true, hold: true, act: () => {
        if (wait > 0) return;
        wait = EACH * 2;
        const f = FISH.find((id) => k.fish[id])!;
        k.fish[f] -= serve(k, f, 1);
        sounds.play('pick', 0.5, 1.2); gardening.changed();
      } };
    }
    if (meals < Math.min(0.5, off(near.at))) {
      const out = MEALS.filter((f) => k.out[f]).map((f) => `${k.out[f]} ${FOOD[f].name[k.out[f] === 1 ? 0 : 1]}`).join(', ');
      return { hint: out ? `For sale: ${out}` : 'Meals go here. Cook some on the grill next to the stand', ok: false };
    }
    if (off(near.at) > 0.7) return null;
    const what = CROP_NAME[crop][1], count = `${onCounter(s, crop)} of ${OUT} on the counter, ${stored(s, crop).toLocaleString('en-US')} in storage`;
    if (s.shelf[crop] >= STORE) return { hint: 'The storage is full', ok: false };
    if (!garden.basket[crop]) return { hint: `${count}. You have no ${what} with you`, ok: false };
    return { hint: `Hold to put ${what} out. ${count}`, ok: true, hold: true, act: () => {
      if (wait > 0) return;
      wait = EACH;
      garden.basket[crop] -= stock(s, crop, 1);
      sounds.play('pick', 0.5, 1.2); gardening.changed();
    } };
  };

  // ---------- the job menu ----------
  const { menu } = ui, list = menu.querySelector('.jobs')!, sum = menu.querySelector('.sum')!, saying = menu.querySelector('.saying')!;
  const rows = JOBS.map((job) => {
    const row = document.createElement('label'), words = document.createElement('span'), name = document.createElement('b'), need = document.createElement('small'), tick = document.createElement('input');
    name.textContent = NAMES[job]; tick.type = 'checkbox'; tick.setAttribute('role', 'switch');
    words.append(name, need); row.append(words, tick); list.append(row);
    tick.addEventListener('change', () => { garden.hand.jobs[job] = tick.checked; gardening.changed(); fill(); });
    return { job, row, need, tick };
  });
  const cards = ['Cash', 'In the box', 'Plants', 'Ripe', 'Dry'].map((n) => { const c = document.createElement('div'), b = document.createElement('b'); c.append(b, n); sum.append(c); return b; });
  const all = (on: boolean) => { for (const j of JOBS) garden.hand.jobs[j] = on; gardening.changed(); fill(); };
  menu.querySelector('.all')!.addEventListener('click', () => all(true));
  menu.querySelector('.none')!.addEventListener('click', () => all(false));
  menu.addEventListener('close', ui.closed);
  function fill() {
    const n = needs(garden), r = report(garden, n), { jobs } = garden.hand;
    const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
    [`$${garden.stand.cash}`, `$${garden.stand.box}`, `${n.planted}`, `${total(n.count)}`, `${n.dry.length}`].forEach((t, i) => set(cards[i], t));
    for (const { job, row, need, tick } of rows) {
      set(need, r[job].text);
      tick.checked = jobs[job];
      row.classList.toggle('wants', r[job].wants && !jobs[job]);
      row.classList.toggle('now', hand.job === job);
    }
    set(saying, `Right now: ${JOBS.some((j) => jobs[j]) || hand.job ? hand.doing : 'waiting for a job. Turn one on below.'}`);
  }
  let refresh = 0, real = Date.now(), said = '', drops = 0;

  return {
    view, hand,
    get open() { return menu.open; },
    show() { fill(); menu.showModal(); },
    hide() { menu.close(); },
    push: (x, z, r) => pushOutOf({ x: hand.tractor.x, z: hand.tractor.z, yaw: hand.tractor.yaw, solid: { box: [-1.5, -4.6, 1.5, 2.3] } }, x, z, r),
    update(dt, camera) {
      eye.copy(camera.position);
      const now = Date.now();
      if (now - real > 5000) { sellWhileAway(garden.stand, now - real); sellFood(garden.kitchen, garden.stand, (now - real) / 60_000); gardening.changed(); } // the tab was hidden, or the laptop asleep
      real = now;
      if (dt > 0) hand.update(dt);
      view.update(dt, hand, garden.hand.load, garden.stand.shelf, camera);
      kitchen.update(dt, garden.kitchen, cuts, camera);
      if (hand.pouring && dt > 0 && near(hand.x, hand.z) > 0) {
        view.spout(from);
        to.set(hand.x + Math.sin(hand.yaw) * 0.8, valley.heightAt(hand.x, hand.z) + 0.1, hand.z + Math.cos(hand.yaw) * 0.8);
        for (drops += dt * 80; drops >= 1; drops--) gardening.view.drop(from, to);
      }
      if ((refresh -= dt) <= 0) {
        refresh = 0.4;
        if (menu.open) fill();
        const t = `$${garden.stand.cash}`;
        if (t !== said) ui.purse.textContent = said = t;
      }
    },
  };
}
