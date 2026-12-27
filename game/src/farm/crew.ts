/** The farmhand, the tractor, the kitchen, the market and the menus, joined to the garden and the page. */
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { pushOutOf } from '../world/farmyard';
import { createCrewView, type CrewView } from './crewView';
import { Farmhand } from './farmhand';
import { CROP_NAME, total } from './garden';
import type { Gardening, Special } from './gardening';
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { CLOTHES, GARMENTS, HUNT_JOBS, SPARE, lacking, make, sellFur, wear, type HuntJob } from './hunt';
import type { Hunter } from './hunter';
import { COOK, CUTS, COLUMNS, DEEP, FOOD, canLay, carriedFish, lay, makeSalad, missing, ready, sellFood, takeOff } from './kitchen';
import { createKitchenView, loadFoods } from './kitchenView';
import { onYou, sectionAt } from './market';
import { createMarketMenu } from './marketMenu';
import { createMarketView } from './marketView';
import { JOBS, needs, report, type Job } from './needs';
import { BOARD, CASH, FLOOR, GRILL, HALF, KITCHEN, STAND, collect, sellWhileAway } from './stand';

const NAMES: Record<Job, string> = { dig: 'Dig beds', plow: 'Plow the field', plant: 'Plant tomatoes', corn: 'Plant corn', carrot: 'Plant carrots', potato: 'Plant potatoes', onion: 'Plant onions', lettuce: 'Plant lettuce', strawberry: 'Plant strawberries', water: 'Water', pick: 'Pick what is ripe', stand: 'Run the stand', cook: 'Cook meals' };

export type Crew = {
  view: CrewView; hand: Farmhand;
  /** The hunter, once he is here, for his part of the menu. */
  hunter: Hunter | null;
  /** Shows the job menu, and hides whichever menu is open: that one or the market's. */
  readonly open: boolean; show(): void; hide(): void;
  update(dt: number, camera: PerspectiveCamera): void;
  /** If you are in the tractor, the nearest place outside it. */
  push(x: number, z: number, r: number): { x: number; z: number } | null;
};

export async function createCrew(gardening: Gardening, valley: Valley, ui: { menu: HTMLDialogElement; market: HTMLDialogElement; purse: HTMLElement; closed: () => void }): Promise<Crew> {
  const { garden, sounds } = gardening, view = await createCrewView(valley.heightAt, gardening.view.fruit, gardening.view.loose), eye = new Vector3(), from = new Vector3(), to = new Vector3();
  const food = await loadFoods(), kitchen = await createKitchenView(valley.heightAt, gardening.view.loose, food), market = createMarketView(valley.heightAt, gardening.view.fruit, gardening.view.loose, food);
  view.object.add(kitchen.object, market.object);
  const people = view.ready;
  view.ready = (on) => { people(on); kitchen.ready(on); market.ready(on); };
  const near = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - eye.x, z - eye.z) / 22) ** 2;
  const hand = new Farmhand(garden, (d) => {
    const loud = near(d.x, d.z);
    if (d.what === 'dug' || d.what === 'plowed') { gardening.view.dirt(d.x, d.z, to.set(0, 0, 0)); if (loud) sounds.play('hoe', loud * 2, 0.72); }
    if (d.what === 'planted' && loud) sounds.play('plant', loud);
    if (d.what === 'picked') { if (d.bed) gardening.view.shake(d.bed); if (loud) sounds.play('pick', loud); }
    if (d.what === 'cooked' && loud) sounds.play('hoe', loud * 0.8, 1.9);
    gardening.changed();
  });

  // ---------- the market and the kitchen, by hand ----------
  const floor = valley.heightAt(STAND.x, STAND.z) + FLOOR, boxAt = new Vector3(STAND.x + CASH, floor + 1.02, STAND.z + 0.1), shop = createMarketMenu(ui.market, gardening, ui.closed);
  const kGround = valley.heightAt(KITCHEN.x, KITCHEN.z), grillAt = COLUMNS.map((c, i) => ({ c, at: new Vector3(KITCHEN.x + GRILL + (i - 1) * 0.4, kGround + 0.95, KITCHEN.z) })), boardAt = new Vector3(KITCHEN.x + BOARD, kGround + 0.95, KITCHEN.z);
  let cuts = 0;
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
    const { c } = spot, first = COLUMNS.indexOf(c) * DEEP, on = k.grill.slice(first, first + DEEP).filter((s) => s !== null), what = c !== 'fish' ? CROP_NAME[c][1] : carriedFish(k) + k.out.bluegill + k.out.pike ? 'fish' : 'meat', done = on.filter(ready).length;
    if (done) return { hint: `Click to take ${done === 1 ? 'it' : `${done}`} off and put ${done === 1 ? 'it' : 'them'} on the stand`, ok: true, act: () => { if (takeOff(garden, c)) { sounds.play('pick', 0.9); gardening.changed(); } } };
    if (canLay(garden, c)) return { hint: `Click to lay ${what} on the grill`, ok: true, act: () => { if (lay(garden, c)) { sounds.play('hoe', 0.8, 1.9); gardening.changed(); } } };
    return { hint: on.length ? `Cooking, ${Math.max(1, Math.round((Math.min(...on.map((s) => s.done)) / COOK) * 100))}% done` : c === 'fish' ? 'Fish and meat go here' : `No ${what} in your basket or at the stand`, ok: false };
  };
  gardening.special = (e, ahead) => {
    if (Math.abs(e.x - STAND.x) > HALF + 6 || Math.abs(e.z - STAND.z) > 5) return null;
    /** How far the crosshair passes from a point. */
    const off = (p: Vector3) => { from.copy(p).sub(e); const along = from.dot(ahead); return along < 0 ? Infinity : from.addScaledVector(ahead, -along).length(); };
    const s = garden.stand, b = off(boxAt);
    if (b < 0.32) return s.box ? { hint: `Click to take $${s.box}`, ok: true, act: () => { collect(s); sounds.play('pick', 0.8, 1.5); gardening.changed(); } } : { hint: 'The cash box is empty', ok: false };
    if (e.x > KITCHEN.x - 2.4) { const c = cooking(off); if (c) return c; }
    const section = sectionAt({ x: e.x - STAND.x, y: e.y - floor, z: e.z - STAND.z }, ahead);
    if (!section) return null;
    const mine = section.products.reduce((n, p) => n + onYou(garden, p), 0), what = section.name.toLowerCase();
    return { hint: `Click for ${what}${mine ? `. You have ${mine} to put out` : ''}`, ok: true, act: () => { sounds.play('pick', 0.5, 0.8); shop.show(section); } };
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
    fillHunt();
    set(saying, `Right now: ${JOBS.some((j) => jobs[j]) || hand.job ? hand.doing : 'waiting for a job. Turn one on below.'}`);
  }
  // ---------- the hunter's page and the clothes page ----------
  const tabs = [...menu.querySelectorAll<HTMLButtonElement>('.tabs button')], pages = [...menu.querySelectorAll<HTMLElement>('.page')];
  tabs.forEach((t, i) => t.addEventListener('click', () => { tabs.forEach((o, j) => { o.setAttribute('aria-selected', String(i === j)); pages[j].hidden = i !== j; }); fill(); }));
  const HUNTS: Record<HuntJob, string> = { deer: 'Hunt deer', rabbit: 'Hunt rabbits', boar: 'Hunt boar', sell: 'Sell spare furs' }, hunts = menu.querySelector('.hunts')!, hunterSays = menu.querySelector('.hunter-says')!;
  const huntRows = HUNT_JOBS.map((job) => {
    const row = document.createElement('label'), words = document.createElement('span'), name = document.createElement('b'), need = document.createElement('small'), tick = document.createElement('input');
    name.textContent = HUNTS[job]; tick.type = 'checkbox'; tick.setAttribute('role', 'switch');
    words.append(name, need); row.append(words, tick); hunts.append(row);
    tick.addEventListener('change', () => { garden.hunt.hunter.jobs[job] = tick.checked; gardening.changed(); fill(); });
    return { job, row, need, tick };
  });
  const item = (into: Element, title: string, press: () => void) => { const row = document.createElement('div'), words = document.createElement('span'), name = document.createElement('b'), need = document.createElement('small'), button = document.createElement('button'); name.textContent = title; button.type = 'button'; button.addEventListener('click', () => { press(); gardening.changed(); fill(); }); words.append(name, need); row.append(words, button); into.append(row); return { need, button }; };
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1), many = (k: Kind, n: number) => `${n} ${NATURE[k].fur}${n === 1 ? '' : 's'}`;
  const furRows = KINDS.map((k) => ({ k, ...item(menu.querySelector('.furs')!, cap(`${NATURE[k].fur}s`), () => { sellFur(garden, k); }) }));
  const clothRows = GARMENTS.map((g) => ({ g, ...item(menu.querySelector('.clothes')!, CLOTHES[g].name, () => { const h = garden.hunt; if (h.made.includes(g)) wear(h, g, !h.wear.includes(g)); else make(h, g); }) }));
  function fillHunt() {
    const { hunt } = garden, set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
    for (const { job, row, need, tick } of huntRows) {
      const { jobs } = hunt.hunter, n = job === 'sell' ? KINDS.reduce((a, k) => a + Math.max(0, hunt.furs[k] - SPARE), 0) : self.hunter?.about(job) ?? 0;
      set(need, job === 'sell' ? `Keeps ${SPARE} of each for clothes${n ? `. ${n} to sell on his next trip` : ''}` : `${n ? `${n} in the woods behind the farm` : 'None about just now. They come back'}. ${NATURE[job].meat} meat each`);
      tick.checked = jobs[job]; row.classList.toggle('now', job !== 'sell' && self.hunter?.hunting === job);
    }
    const { meat } = hunt.hunter;
    set(hunterSays, `Right now: ${self.hunter?.doing ?? 'not here yet'}${meat ? `. ${meat} meat on his back` : ''}`);
    for (const { k, need, button } of furRows) { set(need, `You have ${hunt.furs[k]}`); set(button, `Sell one, $${NATURE[k].price}`); button.disabled = !hunt.furs[k]; }
    for (const { g, need, button } of clothRows) {
      const c = CLOTHES[g], made = hunt.made.includes(g), short = lacking(hunt, g);
      set(need, made ? c.about : `${c.about}. Takes ${KINDS.filter((k) => c.needs[k]).map((k) => many(k, c.needs[k]!)).join(' and ')}`);
      set(button, made ? (hunt.wear.includes(g) ? 'Take off' : 'Put on') : 'Make it'); button.disabled = !made && short.length > 0;
    }
  }
  let refresh = 0, real = Date.now(), said = '', drops = 0;

  const self: Crew = {
    view, hand, hunter: null,
    get open() { return menu.open || shop.open; },
    show() { fill(); menu.showModal(); },
    hide() { if (menu.open) menu.close(); shop.hide(); },
    push: (x, z, r) => pushOutOf({ x: hand.tractor.x, z: hand.tractor.z, yaw: hand.tractor.yaw, solid: { box: [-1.5, -4.6, 1.5, 2.3] } }, x, z, r),
    update(dt, camera) {
      eye.copy(camera.position);
      const now = Date.now();
      if (now - real > 5000) { sellWhileAway(garden.stand, now - real); sellFood(garden.kitchen, garden.stand, (now - real) / 60_000); gardening.changed(); } // the tab was hidden, or the laptop asleep
      real = now;
      if (dt > 0) hand.update(dt);
      view.update(dt, hand, garden.hand.load, camera);
      market.update(garden, camera);
      kitchen.update(dt, garden.kitchen, cuts, camera);
      if (hand.pouring && dt > 0 && near(hand.x, hand.z) > 0) {
        view.spout(from);
        to.set(hand.x + Math.sin(hand.yaw) * 0.8, valley.heightAt(hand.x, hand.z) + 0.1, hand.z + Math.cos(hand.yaw) * 0.8);
        for (drops += dt * 80; drops >= 1; drops--) gardening.view.drop(from, to);
      }
      if ((refresh -= dt) <= 0) {
        refresh = 0.4;
        if (menu.open) fill();
        if (shop.open) shop.fill();
        const t = `$${garden.stand.cash}`;
        if (t !== said) ui.purse.textContent = said = t;
      }
    },
  };
  return self;
}
