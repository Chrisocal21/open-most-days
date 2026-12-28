/** The farmhand, the tractor, the kitchen, the market, the store worker, the market's menu and the phone, joined to the garden and the page. */
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import type { Bare } from '../land';
import type { Buildings } from '../world/buildings';
import { pushOutOf } from '../world/farmyard';
import { createCrewView, type CrewView } from './crewView';
import { CLERK_NAME, Keeper, ROUND, carrying, handOver, hello, lookingAtClerk, thanks } from './clerk';
import { createPersonView } from './clerkView';
import { createHomeBase } from './building';
import { createCleaning } from './cleaning';
import { createGrowing } from './growing';
import { createHenkeeping } from './henkeeping';
import { Greetings, YOU, type Greeter } from './greet';
import { createMockups } from './mockups';
import { POST as BUTCHER_POST, createButchering } from './butchering';
import { createSmoking } from './smoking';
import { Farmhand, type Did, type Self } from './farmhand';
import { MATE_HOMES, createSeats } from './seats';
import { MATES } from './cast';
import { GOOD_AT, MATE_IDS, type MateId } from './needs';
import type { HunterId } from './hunt';
import { firstStep } from './firstSteps';
import { CROP_NAME, away, total } from './garden';
import type { Gardening, Special } from './gardening';
import type { Hunter } from './hunter';
import type { Fisher } from './fisher';
import { caught, stacked, type FisherId } from './fishers';
import { BOWLS, COOK, CUTS, COLUMNS, DEEP, FOOD, GRILLS, canLay, ladle, lay, makeSalad, missing, missingStew, nextToGrill, ready, startStew, stewDone, takeOff } from './kitchen';
import { createKitchenView, loadFoods, type Foods3D } from './kitchenView';
import { onYou, sectionAt } from './market';
import { createMarketMenu } from './marketMenu';
import { createMarketView } from './marketView';
import { createMachineView } from './machineView';
import { createCargoView, type CargoView } from './cargoView';
import { sellBasket, crops } from './cargo';
import { loadMeats, type Meats } from './meatView';
import { BOARD, CASH, FLOOR, GRILL, HALF, KITCHEN, POT, SHOP, SMOKE, STAND, TENDS, collect } from './stand';
import { farmApps, type FarmApps } from '../phone/apps';
import { clockText, dollars, notes } from '../phone/home';
import { createPhone, type Phone } from '../phone/phone';
import { rateName, type Pace } from './time';

export type Crew = {
  /** What Hal is doing. */ readonly keeper: string; view: CrewView; /** What stands in your car's bed, and the two pickups. */ cargo: CargoView; hand: Farmhand; /** The farmhands you hired. */ mates: Map<MateId, Farmhand>;
  /** The hunter, once he is here, for his app. */
  hunter: Hunter | null; /** The hunters you hired. */ hunters: Map<HunterId, Hunter>; /** Those who fish for you. */ fishers: Map<FisherId, Fisher>; /** The fish and the trays, to draw more of them. */ goods: { fish: Foods3D['fish']; meats: Meats }; /** Who is waving at whom. */ greetings: Greetings;
  /** Takes out your phone, and puts away whichever is open: the phone or the market's menu. */
  readonly open: boolean; show(): void; hide(): void;
  /** The blueprint in your hands: turn it, or put it away. False if you hold none. */ turnPlan(): boolean; dropPlan(): boolean;
  /** `foot`: you are there on foot, so people can greet you. */ update(dt: number, camera: PerspectiveCamera, foot?: boolean): void;
  /** If you are in the tractor or the store worker, the nearest place outside. */
  /** `feet`: how high yours are. Leave it out for anything that stays on the ground. */ push(x: number, z: number, r: number, feet?: number): { x: number; z: number } | null;
};

/** Parked this near the market, he unloads your car for you (m). */
const LOT = 24;
/** People this near you greet each other (m). Farther off nobody would see it. */
const SIGHT = 90;
export async function createCrew(gardening: Gardening, valley: Valley, clock: () => number, ui: { phone: HTMLDialogElement; market: HTMLDialogElement; purse: HTMLElement; steps: HTMLElement; time: HTMLElement; pace: Pace; closed: () => void; openMap: () => void; wear: (place: Bare, on: boolean) => void; sky: FarmApps['sky']; farm: Pick<Buildings, 'mesh' | 'model' | 'wallPush' | 'room'> }): Promise<Crew> {
  const { garden, sounds } = gardening, view = await createCrewView(valley.heightAt, gardening.view.fruit, gardening.view.loose), eye = new Vector3(), from = new Vector3(), to = new Vector3();
  const [food, meats] = await Promise.all([loadFoods(), loadMeats()]), kitchen = await createKitchenView(valley.heightAt, gardening.view.loose, food, meats), market = createMarketView(valley.heightAt, gardening.view.fruit, gardening.view.loose, food, meats);
  const clerk = await createPersonView('clerk', new Vector3(STAND.x, valley.heightAt(STAND.x, STAND.z) + FLOOR, STAND.z)), hal = new Keeper(garden, () => gardening.changed()), [butchery, smokehouse, machines, cargo] = await Promise.all([createButchering(gardening, valley, meats), createSmoking(gardening, valley, meats, food, ui.sky().wind), createMachineView(valley.heightAt), createCargoView(valley.heightAt, gardening.view.fruit, gardening.view.loose, meats)]);
  const greetings = new Greetings(), base = createHomeBase(gardening, valley, ui.farm, { fruit: gardening.view.fruit, loose: gardening.view.loose }, ui.wear);
  const cleaning = createCleaning(gardening, valley.heightAt, food, meats), growing = await createGrowing(gardening, valley.heightAt), hens = createHenkeeping(gardening, valley.heightAt), mockups = createMockups(garden, valley.heightAt, ui.farm, view.twin, greetings), seats = createSeats(garden, valley.heightAt, ui.farm.mesh);
  view.object.add(cleaning.object, growing.object, hens.object, base.object, mockups.object, seats.object, kitchen.object, market.object, clerk.object, machines.object, cargo.object, ...butchery.objects, ...smokehouse.objects);
  const people = view.ready;
  view.ready = (on) => { people(on); kitchen.ready(on); market.ready(on); clerk.ready(on); butchery.ready(on); smokehouse.ready(on); machines.ready(on); cargo.ready(on); base.ready(on); cleaning.ready(on); growing.ready(on); hens.ready(on); mockups.ready(on); };
  const near = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - eye.x, z - eye.z) / 22) ** 2;
  const did = (d: Did) => {
    const loud = near(d.x, d.z);
    if (d.what === 'dug' || d.what === 'plowed') { gardening.view.dirt(d.x, d.z, to.set(0, 0, 0)); }
    if (d.what === 'cut') { gardening.view.dirt(d.x, d.z, to.set(0, 0, 0)); }
    if (d.what === 'planted' && loud) sounds.play('plant', loud);
    if (d.what === 'picked') { if (d.bed) gardening.view.shake(d.bed); if (loud) sounds.play('pick', loud); }
    gardening.changed();
  }, hand = new Farmhand(garden, did), mates = new Map<MateId, Farmhand>();
  /** Where each waits, near Eli, and a place of their own at the counter. */
  const SPOT: Record<MateId, Pick<Self, 'home' | 'aside'>> = { owen: { home: MATE_HOMES.owen, aside: 0.8 }, tess: { home: MATE_HOMES.tess, aside: -0.8 } };
  /** Whoever is hired and not here yet walks over from the bunkhouse. */
  const arrive = () => {
    for (const id of MATE_IDS) if (garden.mates[id].hired && !mates.has(id)) {
      const { x, z, tint } = MATES[id];
      mates.set(id, new Farmhand(garden, did, hand.yard, { who: (g) => g.mates[id], from: { x, z }, ...SPOT[id], ...GOOD_AT[id] }));
      view.hire(tint);
    }
  };
  arrive();

  // ---------- the market and the kitchen, by hand ----------
  const floor = valley.heightAt(STAND.x, STAND.z) + FLOOR, boxAt = new Vector3(STAND.x + CASH, floor + 1.02, STAND.z + 0.1), shop = createMarketMenu(ui.market, gardening, ui.closed);
  const kGround = valley.heightAt(KITCHEN.x, KITCHEN.z), grillAt = COLUMNS.map((c, i) => ({ c, at: new Vector3(KITCHEN.x + GRILL + (i - 1) * 0.4, kGround + 0.95, KITCHEN.z) })), boardAt = new Vector3(KITCHEN.x + BOARD, kGround + 0.95, KITCHEN.z), potAt = new Vector3(KITCHEN.x + POT, kGround + 0.62, KITCHEN.z);
  let cuts = 0, words = '', wordsFor = 0, talks = 0, met = false, chat = Math.floor(Math.random() * 60), served = '', servedFor = 0, servedAt = potAt;
  /** Meals never pass through your hands, so say where they went. */
  const out = (at: Vector3, what: string, one = false) => { servedAt = at; served = `${what} ${one ? 'is' : 'are'} on the Hot food counter. ${one ? 'It sells' : 'They sell'} by ${one ? 'itself' : 'themselves'}, and the money goes in the cash box`; servedFor = 5; };
  const say = (t: string) => { words = `${CLERK_NAME}: "${t}"`; wordsFor = 2.5 + t.length * 0.05; talks = 0.8 + t.length * 0.045; };
  /** The grill, the stew pot and the cutting board. What you cook goes straight out on the stand. */
  const cooking = (off: (p: Vector3) => number): Special | null => {
    const k = garden.kitchen;
    if (off(potAt) < 0.4) {
      if (stewDone(k)) return { hint: `Click to ladle out ${BOWLS} bowls of stew. They sell for $${FOOD.stew.price} each`, ok: true, act: () => { const n = ladle(k); if (n) { out(potAt, `${n} bowls of stew`); gardening.changed(); } } };
      if (k.pot) return { hint: `The stew is cooking, ${Math.max(1, Math.round((k.pot.done / COOK) * 100))}% done`, ok: false };
      const need = missingStew(garden).map((c) => (c === 'meat' ? 'stew meat' : CROP_NAME[c][c === 'potato' ? 1 : 0]));
      if (need.length) return { hint: `Stew needs 2 stew meat, 2 potatoes, a carrot and an onion. Missing: ${need.join(', ')}`, ok: false };
      return { hint: 'Click to put a stew on', ok: true, act: () => { if (startStew(garden)) { gardening.changed(); } } };
    }
    if (off(boardAt) < 0.42) {
      const need = missing(garden).map((c) => CROP_NAME[c][c === 'tomato' ? 1 : 0]);
      if (need.length) return { hint: `A salad needs a lettuce, a carrot, an onion and 2 tomatoes. Missing: ${need.join(', ')}`, ok: false };
      return { hint: cuts ? `Keep chopping, ${CUTS - cuts} to go` : `Click to chop a salad. It sells for $${FOOD.salad.price}`, ok: true, act: () => {
        cuts++; kitchen.chop();
        if (cuts < CUTS) return;
        cuts = 0;
        if (makeSalad(garden)) { out(boardAt, 'Your salad', true); gardening.changed(); }
      } };
    }
    const spot = grillAt.reduce((m, p) => (off(p.at) < off(m.at) ? p : m));
    if (off(spot.at) > 0.38) return null;
    const { c } = spot, first = COLUMNS.indexOf(c) * DEEP, on = k.grill.slice(first, first + DEEP).filter((s) => s !== null), next = c === 'fish' ? nextToGrill(garden) : null, dish = next && FOOD[GRILLS[next]], what = c !== 'fish' ? CROP_NAME[c][1] : next ? FOOD[next].name[0] : 'fish or meat', done = on.filter(ready).length;
    if (done) return { hint: `Click to take ${done === 1 ? 'it' : `${done}`} off and put ${done === 1 ? 'it' : 'them'} on the stand`, ok: true, act: () => { const n = takeOff(garden, c); if (n) { out(spot.at, n === 1 ? 'Your cooking' : `${n} plates`, n === 1); gardening.changed(); } } };
    if (canLay(garden, c)) return { hint: `Click to lay ${what} on the grill${dish ? `. It sells for $${dish.price}` : ''}`, ok: true, act: () => { if (lay(garden, c)) { gardening.changed(); } } };
    return { hint: on.length ? `Cooking, ${Math.max(1, Math.round((Math.min(...on.map((s) => s.done)) / COOK) * 100))}% done` : c === 'fish' ? 'Fish, backstrap, ribs and ground meat go here' : `No ${what} in your basket or at the stand`, ok: false };
  };
  gardening.special = (e, ahead, dt) => {
    const atShop = base.special(e, ahead, dt) ?? cleaning.special(e, ahead, dt) ?? growing.special(e, ahead) ?? hens.special(e, ahead) ?? mockups.special(e, ahead) ?? smokehouse.special(e, ahead, dt) ?? butchery.special(e, ahead, dt);
    if (atShop) return atShop;
    if (Math.abs(e.x - STAND.x - 1) > HALF + 7 || Math.abs(e.z - STAND.z) > 5) return null;
    /** How far the crosshair passes from a point. */
    const off = (p: Vector3) => { from.copy(p).sub(e); const along = from.dot(ahead); return along < 0 ? Infinity : from.addScaledVector(ahead, -along).length(); };
    const s = garden.stand, b = off(boxAt);
    if (b < 0.32) return s.box ? { hint: `Click to take $${s.box}`, ok: true, act: () => { collect(s); gardening.changed(); } } : { hint: 'The cash box is empty', ok: false };
    if (e.x > KITCHEN.x - 2.4) { const c = cooking(off); if (c) return servedFor > 0 && off(servedAt) < 0.42 ? { ...c, hint: served } : c; }
    const spot = { x: e.x - STAND.x, y: e.y - floor, z: e.z - STAND.z }, spoken: Special | null = wordsFor > 0 ? { hint: words, ok: false, speech: true } : null;
    if (garden.clerk.works && lookingAtClerk(spot, ahead, undefined, hal)) {
      const parked = Math.hypot(garden.car.x - STAND.x, garden.car.z - STAND.z) < LOT, goods = carrying(garden) + (parked ? crops(garden.cargo.car) : 0), pay = s.box ? `take $${s.box.toLocaleString('en-US')}` : '', give = goods ? `hand ${CLERK_NAME} what you ${carrying(garden) ? `are carrying${parked && crops(garden.cargo.car) ? ' and what is in your car' : ''}` : 'have in your car'}` : '';
      return { hint: spoken?.hint ?? `Click to ${[give, pay].filter(Boolean).join(' and ') || `talk to ${CLERK_NAME}`}`, ok: true, speech: spoken !== null, act: () => {
        const got = handOver(garden);
        if (parked) for (let n = sellBasket(garden, garden.cargo.car); n; n = sellBasket(garden, garden.cargo.car)) got.goods += n; // he fetches the baskets in himself
        if (got.goods || got.cash) { say(thanks(got)); gardening.changed(); } else say(hello(garden, clock(), chat++));
      } };
    }
    const section = sectionAt(spot, ahead);
    if (!section) return spoken;
    const mine = section.products.reduce((n, p) => n + onYou(garden, p), 0), what = section.id === 'smoked' ? 'smoked meat and fish' : section.name.toLowerCase();
    return { hint: `Click for ${what}${mine ? `. You have ${mine} to put out` : ''}`, ok: true, act: () => shop.show(section) };
  };

  // ---------- the phone ----------
  const phone: Phone = createPhone(ui.phone, { time: () => clockText(clock()), cash: () => garden.stand.cash, box: () => garden.stand.box, notes: () => notes(garden), pace: ui.pace },
    farmApps({ keeper: () => hal.doing, gardening, hand, mates, hunter: () => self.hunter, hunters: () => self.hunters, fishers: () => self.fishers, sky: ui.sky, go: (app) => phone.go(app), openMap: ui.openMap, place: (id) => { phone.hide(); base.place(id); } }), ui.closed);
  let refresh = 0, real = Date.now(), said = '', told = '', step = '', drops = 0;

  /** You cannot walk through the store worker. */
  const hold = (x: number, z: number, r: number) => {
    const dx = x - STAND.x - hal.x, dz = z - STAND.z - hal.z, d = Math.hypot(dx, dz), far = ROUND + r;
    return !garden.clerk.works || d >= far ? null : { x: STAND.x + hal.x + (d > 1e-6 ? dx / d : 1) * far, z: STAND.z + hal.z + (d > 1e-6 ? dz / d : 0) * far };
  };

  /** Nor through a machine, parked or moving. */
  const BODIES: [{ x: number; z: number; yaw: number }, [number, number, number, number]][] = [[hand.tractor, [-1.5, -4.6, 1.5, 2.3]], [hand.harvester, [-2.4, -3.5, 2.4, 4.1]], [hand.truck, [-1.36, -4, 1.36, 3.5]], [hand.trailer, [-1.24, -1.9, 1.24, 3.4]], [hand.yard.road.pickup, [-1.1, -2.95, 1.1, 2.8]], [hand.yard.road.hunters, [-1.1, -2.95, 1.1, 3.45]]];
  const solid = (x: number, z: number, r: number) => { for (const [at, box] of BODIES) { const p = pushOutOf({ x: at.x, z: at.z, yaw: at.yaw, solid: { box } }, x, z, r); if (p) return p; } return null; };

  /** Everybody near enough to see, for the greeting. Whoever is driving is left out. */
  const about = (all: Farmhand[], foot: boolean): Greeter[] => {
    const at = (x: number, z: number) => Math.hypot(x - eye.x, z - eye.z) < SIGHT, list: Greeter[] = [], still = (m: string) => m === 'idle' || m === 'sit' || m === 'brow', strolls = (m: string) => still(m) || m === 'walk' || m === 'run';
    all.forEach((h, i) => { const load = i ? garden.mates[[...mates.keys()][i - 1]].load : garden.hand.load, empty = total(load) === 0; if (!h.riding && at(h.x, h.z)) list.push({ id: i ? [...mates.keys()][i - 1] : 'eli', x: h.x, z: h.z, yaw: h.yaw, idle: empty && still(h.move), free: empty && strolls(h.move) }); });
    for (const [id, h] of [['dale', self.hunter], ...self.hunters] as [string, Hunter | null][]) if (h && !h.riding && at(h.x, h.z)) list.push({ id, x: h.x, z: h.z, yaw: h.yaw, idle: still(h.move), free: strolls(h.move) });
    for (const [id, f] of self.fishers) if (at(f.x, f.z)) { const empty = !caught(f.work) && !stacked(f.work); list.push({ id, x: f.x, z: f.z, yaw: f.yaw, idle: empty && still(f.move), free: empty && strolls(f.move) }); }
    // these three nod: see gestures.ts
    if (garden.clerk.works) { const busy = hal.walking || hal.working || talks > 0; list.push({ id: 'hal', x: STAND.x + hal.x, z: STAND.z + hal.z, yaw: hal.yaw, idle: !busy, free: false }); }
    if (garden.butcher.works) list.push({ id: 'walt', x: SHOP.x + BUTCHER_POST.x, z: SHOP.z + BUTCHER_POST.z, yaw: 0, idle: !garden.butcher.on, free: false });
    if (garden.smoke.works) list.push({ id: 'gus', x: SMOKE.x + TENDS.x, z: SMOKE.z + TENDS.z, yaw: 0, idle: true, free: false });
    list.push(...mockups.people());
    if (foot) list.push({ id: YOU, x: eye.x, z: eye.z, yaw: 0, idle: false, free: false });
    return list.filter((p) => at(p.x, p.z));
  };

  const self: Crew = {
    greetings,
    get keeper() { return hal.doing; },
    view, cargo, hand, mates, hunter: null, hunters: new Map(), fishers: new Map(), goods: { fish: food.fish, meats },
    get open() { return phone.open || shop.open; },
    turnPlan: () => base.turn(), dropPlan: () => base.cancel(),
    show() { base.cancel(); phone.show(); },
    hide() { phone.hide(); shop.hide(); },
    push: (x, z, r, feet) => hold(x, z, r) ?? butchery.push(x, z, r) ?? smokehouse.push(x, z, r) ?? base.push(x, z, r, feet) ?? mockups.push(x, z, r) ?? seats.push(x, z, r) ?? solid(x, z, r),
    update(dt, camera, foot = false) {
      eye.copy(camera.position);
      const now = Date.now();
      if (now - real > 5000 && ui.pace.rate) { away(garden, (now - real) / 60_000); gardening.changed(); } // the tab was hidden, or the laptop asleep
      real = now;
      arrive();
      const all = [hand, ...mates.values()], loads = [garden.hand.load, ...[...mates.keys()].map((id) => garden.mates[id].load)];
      if (dt > 0) for (const h of all) h.update(dt);
      view.update(hand, camera);
      if (dt > 0) greetings.step(dt, about(all, foot));
      all.forEach((h, i) => view.people[i].update(dt, h, loads[i], camera, greetings.of(i ? [...mates.keys()][i - 1] : 'eli')));
      machines.update(dt, hand, garden, camera); cargo.update(dt, hand.yard.road, garden, camera);
      market.update(garden, camera);
      wordsFor -= dt; talks -= dt; servedFor -= dt;
      const off = Math.hypot(eye.x - STAND.x - hal.x, eye.z - STAND.z - hal.z);
      // he says hello when you come up, once each visit
      if (off > 12) met = false;
      else if (off < 4.2 && !met && garden.clerk.works && dt > 0) { met = true; say(hello(garden, clock(), chat++)); }
      hal.update(dt, talks > 0);
      { const x = STAND.x + hal.x, z = STAND.z + hal.z; clerk.update(dt, garden.clerk.works, talks > 0, camera, { ...hal, x, z, y: Math.abs(hal.x) < HALF + 0.2 && hal.z < 0.35 ? floor : valley.heightAt(x, z) }, greetings.of('hal')); }
      kitchen.update(dt, garden.kitchen, cuts, camera);
      base.update(dt); seats.update();
      cleaning.update(dt, camera);
      growing.update(dt, camera);
      hens.update(dt, camera, clock());
      mockups.update(dt, camera);
      butchery.update(dt, camera, greetings);
      smokehouse.update(dt, camera, greetings);
      all.forEach((h, i) => {
        if (!h.pouring || dt <= 0 || near(h.x, h.z) <= 0) return;
        view.people[i].spout(from);
        to.set(h.x + Math.sin(h.yaw) * 0.8, valley.heightAt(h.x, h.z) + 0.1, h.z + Math.cos(h.yaw) * 0.8);
        for (drops += dt * 80; drops >= 1; drops--) gardening.view.drop(from, to);
      });
      const t = `${clockText(clock())}, ${rateName(ui.pace.rate).toLowerCase()}`;
      if (t !== told) { ui.time.textContent = told = t; ui.time.dataset.rate = `${ui.pace.rate}`; }
      if ((refresh -= dt) <= 0) {
        refresh = 0.4;
        if (phone.open) phone.fill();
        if (shop.open) shop.fill();
        const t = dollars(garden.stand.cash);
        if (t !== said) ui.purse.textContent = said = t;
        const next = firstStep(garden, { x: eye.x, z: eye.z, tool: gardening.tool }) ?? '';
        if (next !== step) { ui.steps.textContent = step = next; ui.steps.hidden = !next; }
      }
    },
  };
  return self;
}
