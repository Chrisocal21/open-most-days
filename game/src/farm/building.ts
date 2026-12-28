/** The home base by hand: what a plot's sign says, the benches and bins inside, and the walls you bump into. Buying is on the phone (src/phone/apps.ts). */
import { Vector3, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { pushOutOf } from '../world/farmyard';
import type { Buildings } from '../world/buildings';
import { WALLED, hoursLeft, placeable, poseOf, putDown, standing, started, upTo } from './blueprint';
import { apron, blocked, lineUp, roomAt } from './placing';
import { createRaisingView } from './raisingView';
import { PLOTS, PLOT_IDS, buyLand, owns } from './property';
import { createPropertyView } from './propertyView';
import { BARS, BAR_WIDE, BRIDGE, begun, bridgeHours, bridgePush, mendBridge, mended } from './bridge';
import { createBridgeView } from './bridgeView';
import type { Bare } from '../land';
import type { Pose } from './car';
import { doorSolid, inDoorway, inFrame, inRoom, openLeaf, pushOutOfAll, shutDoor, swing } from './room';
import { HOMES } from './roomHomes';
import { createRoomsView } from './roomView';
import { bunkWalls, storeyFloor, storeyOf } from './bunk';
import { BEDS, livesIn, ownerOf } from './cast';
import { BENCH, BUILDS, BUNK, ROOMS, bunkLevel, BUILD_IDS, GARAGE, HATCH, PALLETS, VEG_BIN, WORKBENCH, FISH_SHED, has, type BuildId } from './base';
import { createBaseView, type Produce } from './baseView';
import { TUNES, TUNE_IDS, nextTune, tune } from './garage';
import { BASKET, CROP_NAME, carried } from './garden';
import { SHED } from './machines';
import type { Gardening, Special } from './gardening';
import { boxAhead } from './reach';
import { SILO_HOLDS, hatch, roomInSilos } from './silos';
import { CRATEFUL, STORAGE_HOLDS, bin, crateMoney, crateWorth, held, nextCrate, packCrate, roomInStorage, storable, waiting } from './storage';

export type HomeBase = { object: Object3D; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; push(x: number, z: number, r: number, feet?: number): { x: number; z: number } | null; update(dt: number): void; ready(on: boolean): void;
  /** Take up the blueprint of a building you place yourself. */ place(id: BuildId): void; /** Turn it a quarter. False if you hold none. */ turn(): boolean; /** Put it away again. */ cancel(): boolean };
const REACH = 4;
/** Seconds you hold to pack one crate. */
const PACKING = 1.4;
/** And to do one job at the workbench. */
const TUNING = 3;
/** And to buy a piece of land or pay for the bridge, so that no slip of the hand does it. */
const SIGNING = 1.5;

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`, toGo = (h: number) => (h < 1 ? 'Less than an hour' : h < 1.5 ? 'About an hour' : `About ${Math.round(h)} hours`);

export function createHomeBase({ garden, changed }: Pick<Gardening, 'garden' | 'changed'>, valley: Valley, farm: Pick<Buildings, 'mesh' | 'model' | 'wallPush' | 'room'>, produce: Produce, wear: (place: Bare, on: boolean) => void): HomeBase {
  const view = createBaseView(valley.heightAt, farm, produce), local = new Vector3(), look = new Vector3(), up = new Vector3(0, 1, 0);
  let packed = 0, worked = 0, signed = 0, crossed = mended(garden);
  view.update(garden);

  // ---------- the blueprint in your hands ----------
  const raising = createRaisingView(farm.mesh, valley.heightAt), ground = { ...valley, wallPush: farm.wallPush };
  const property = createPropertyView(farm.mesh, valley), bridge = createBridgeView(farm.mesh, valley);
  // the rooms in the bunkhouse, four downstairs and four over them: each door and light is as you left it until you close the game
  const level = bunkLevel(valley.heightAt), you = { x: 0, z: 0, storey: 0 };
  const rooms = BEDS.map((_, i) => { const storey = i >> 2, m = ROOMS[i % 4], name = ownerOf(i); return { m, storey, name, door: shutDoor(), lit: false, lived: false }; });
  const lodgings = createRoomsView(rooms.map(({ m, storey, name }, i) => ({ m, floor: storeyFloor(storey), number: i + 1, name, home: HOMES[i] })), level, farm.room);
  view.object.add(raising.object, property.object, bridge.object, lodgings.object);
  let holding: BuildId | null = null, quarters = 0, seen = false, done = has(garden, 'fishing'), worn: Bare | null = null, wornKey = '';
  /** How far off you can put it, and how near (m). */
  const FAR = 24, CLOSE = 7;
  /** Where you are looking at the ground, no nearer than it takes to stand clear of it. */
  const aim = (eye: Vector3, ahead: Vector3): { x: number; z: number } => {
    const flat = Math.max(0.05, Math.hypot(ahead.x, ahead.z));
    let t = CLOSE / flat; for (; t < FAR / flat; t += 0.25) if (eye.y + ahead.y * t <= valley.heightAt(eye.x + ahead.x * t, eye.z + ahead.z * t)) break;
    return { x: eye.x + ahead.x * t, z: eye.z + ahead.z * t };
  };
  const placing = (id: BuildId, eye: Vector3, ahead: Vector3): Special => {
    const p = aim(eye, ahead), at = lineUp(p.x, p.z, quarters), { name, price } = BUILDS[id], paid = started(garden, id);
    const no = !paid && garden.stand.cash < price ? `You need $${price}` : blocked(garden, id, at, ground);
    seen = true; raising.ghost(at, no === null);
    return { hint: `${no ?? `Click to ${paid ? 'move' : 'build'} the ${name.toLowerCase()} here${paid ? '' : `, $${price}`}`}. R turns it, X puts it away`, ok: no === null, act: () => {
      if (no !== null || !putDown(garden, id, at)) return;
      holding = null; raising.ghost(null, true); changed();
    } };
  };
  /** The ground under it and its gravel. */
  const under = (at: Pose): Bare => {
    const cs = roomAt('fishing', at, 6), xs = cs.map((c) => c.x), zs = cs.map((c) => c.z), c = Math.cos(at.yaw), s = Math.sin(at.yaw), { half, back } = FISH_SHED, lane = apron(at);
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), inside: (x, z) => { const dx = x - at.x, dz = z - at.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < half + 0.7 && v > back - 0.5 && v < lane; } };
  };
  /** The grass goes from under it, and grows back where it stood. */
  const tread = () => {
    const at = started(garden, 'fishing') ? poseOf(garden, 'fishing') : null, key = at ? `${at.x} ${at.z} ${at.yaw}` : '';
    if (key === wornKey) return;
    if (worn) wear(worn, false);
    wornKey = key; worn = at && under(at);
    if (worn) wear(worn, true);
  };
  /** Looking at one that is still going up. */
  const goingUp = (eye: Vector3, ahead: Vector3): Special | null => {
    const s = garden.sites.fishing;
    if (!s || has(garden, 'fishing')) return null;
    const dx = s.x - eye.x, dz = s.z - eye.z, away = Math.hypot(dx, dz), h = hoursLeft(garden, 'fishing');
    if (away > 11 || (away > 4 && (ahead.x * dx + ahead.z * dz) / away < 0.8 * Math.hypot(ahead.x, ahead.z))) return null;
    return { hint: `The fishing shed is going up, ${Math.floor(s.up * 100)}% done. ${toGo(h)} to go`, ok: false };
  };
  /** The hatch at the foot of the silos' lift. */
  const atHatch = (eye: Vector3, ahead: Vector3): Special | null => {
    if (!has(garden, 'silos') || boxAhead(eye, ahead, REACH, HATCH.x, valley.heightAt(HATCH.x, HATCH.z) + HATCH.high, HATCH.z, 1.2, 1.1, 1.2) === null) return null;
    const { corn } = garden.silos, mine = garden.basket.corn, inside = `${corn.toLocaleString('en-US')} of ${SILO_HOLDS.toLocaleString('en-US')} ears`, act = () => { if (hatch(garden)) changed(); };
    if (mine) return roomInSilos(garden) ? { hint: `Click to put in your ${mine} corn. The silos hold ${inside}`, ok: true, act } : { hint: `The silos are full: ${inside}`, ok: false };
    if (!corn) return { hint: 'The silos are empty', ok: false };
    return carried(garden) < BASKET ? { hint: `Click to fill your basket with corn. The silos hold ${inside}`, ok: true, act } : { hint: `Your basket is full. The silos hold ${inside}`, ok: false };
  };
  /** In front of the farm storage: the bin, the packing bench and the crates that are waiting. */
  const atStorage = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    if (!has(garden, 'storage') || Math.abs(eye.x - SHED.x) > 20 || Math.abs(eye.z - SHED.z) > 14) return null;
    local.set(eye.x - SHED.x, eye.y - valley.heightAt(SHED.x, SHED.z), eye.z - SHED.z).applyAxisAngle(up, -SHED.yaw); look.copy(ahead).applyAxisAngle(up, -SHED.yaw);
    const seen = (b: { out: number; wide: number; deep: number }, x: number, tall: number) => boxAhead(local, look, REACH, x, tall / 2, b.out, b.wide, tall, b.deep) !== null, s = garden.storage, all = held(garden), n = (k: number) => k.toLocaleString('en-US'), inside = `${n(all)} of ${n(STORAGE_HOLDS)}`;
    if (seen(BENCH, BENCH.x, BENCH.tall + 0.5)) {
      const c = nextCrate(garden);
      if (!c) { packed = 0; return { hint: all ? `A crate takes ${CRATEFUL} of one thing. There is not enough of any` : `Nothing to pack. Put some vegetables in the bin first`, ok: false }; }
      return { hint: packed > 0 ? `Packing ${CROP_NAME[c][1]}, ${Math.round(packed * 100)}%` : `Hold to pack ${CRATEFUL} ${CROP_NAME[c][1]} in a crate. It sells for $${crateWorth(c)}`, ok: true, hold: true, act: () => {
        if ((packed += dt / PACKING) < 1) return;
        packed = 0;
        if (packCrate(garden)) changed();
      } };
    }
    packed = 0;
    if (seen(VEG_BIN, VEG_BIN.x, VEG_BIN.tall + 0.3)) {
      const mine = storable(garden.basket), act = () => { if (bin(garden)) changed(); };
      if (mine) return roomInStorage(garden) ? { hint: `Click to put away your ${mine} vegetables and berries. The storage holds ${inside}`, ok: true, act } : { hint: `The storage is full: ${inside}`, ok: false };
      if (!all) return { hint: garden.basket.corn ? 'Corn goes in the silos. This is for the rest' : 'The storage is empty', ok: false };
      return carried(garden) < BASKET ? { hint: `Click to fill your basket. The storage holds ${inside}`, ok: true, act } : { hint: `Your basket is full. The storage holds ${inside}`, ok: false };
    }
    if (PALLETS.x.some((x) => seen(PALLETS, x, 1.5))) { const w = waiting(garden), h = Math.max(1, Math.ceil(s.next)); return { hint: w ? `${n(w)} crate${w === 1 ? '' : 's'}, worth $${n(crateMoney(garden))}. The store picks up in ${h} hour${h === 1 ? '' : 's'}` : 'Packed crates wait here for the store in town', ok: false }; }
    return null;
  };
  /** In the garage: the workbench. */
  const atGarage = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    if (!has(garden, 'garage') || Math.abs(eye.x - GARAGE.x) > 9 || Math.abs(eye.z - GARAGE.z) > 9) { worked = 0; return null; }
    local.set(eye.x - GARAGE.x, eye.y - valley.heightAt(GARAGE.x, GARAGE.z), eye.z - GARAGE.z).applyAxisAngle(up, -GARAGE.yaw); look.copy(ahead).applyAxisAngle(up, -GARAGE.yaw);
    if (local.z > -GARAGE.deep && boxAhead(local, look, REACH, WORKBENCH.x, 1, WORKBENCH.out, WORKBENCH.wide, 2, WORKBENCH.deep) !== null) {
      const id = nextTune(garden), { cash } = garden.stand;
      if (!id) return { hint: `All ${TUNE_IDS.length} jobs are done. Your hoe, can and knife are as good as they get`, ok: false };
      const { work, price, about } = TUNES[id];
      if (cash < price) return { hint: `Parts to ${work}: $${price}. You have $${cash.toLocaleString('en-US')} on you`, ok: false };
      return { hint: worked > 0 ? `Working, ${Math.round(worked * 100)}%` : `Hold to ${work} for $${price}. ${about}`, ok: true, hold: true, act: () => {
        if ((worked += dt / TUNING) < 1) return;
        worked = 0;
        if (tune(garden)) changed();
      } };
    }
    worked = 0;
    return null;
  };
  /** At the door of a room in the bunkhouse, or its light switch. From inside, only that room's. */
  const atRoom = (eye: Vector3, ahead: Vector3): Special | null => {
    you.x = eye.x; you.z = eye.z; you.storey = storeyOf(eye.y - level - 1.45);
    if (!has(garden, 'bunkhouse') || Math.abs(eye.x - BUNK.x) > 12 || Math.abs(eye.z - BUNK.z) > 12) return null;
    const p = inFrame(ROOMS[0], eye.x, eye.z), near = 2.6, floor = rooms.filter((q) => q.storey === you.storey), own = floor.find((q) => inRoom(q.m, eye.x, eye.z));
    local.set(p.x, eye.y - level - storeyFloor(you.storey), p.z); look.copy(ahead).applyAxisAngle(up, -BUNK.yaw);
    if (own) { const { m } = own, f = m.front - m.wall; if (p.z < f && boxAhead(local, look, near, m.light.x, m.light.y, f - 0.02, 0.18, 0.24, 0.06) !== null) return { hint: `Click to turn the light ${own.lit ? 'off' : 'on'}`, ok: true, act: () => { own.lit = !own.lit; } }; }
    let at: (typeof rooms)[number] | null = null, best = Infinity;
    for (const q of own ? [own] : floor) {
      const { m, door } = q, d = m.door, leaf = openLeaf(m), seen = door.open ? boxAhead(local, look, near, d.x - d.wide / 2, d.tall / 2, leaf.z, 0.16, d.tall, leaf.deep) : boxAhead(local, look, near, d.x, d.tall / 2, m.front - 0.04, d.wide, d.tall, 0.08);
      if (seen !== null && seen < best) { at = q; best = seen; }
    }
    if (!at) return null;
    const { m, door, name, lived } = at;
    if (door.open && inDoorway(m, eye.x, eye.z)) return { hint: 'Step out of the doorway to shut the door', ok: false };
    return { hint: `Click to ${door.open ? 'shut' : 'open'} ${lived ? `${name}'s door` : 'the door. Nobody lives here yet'}`, ok: true, act: () => { door.open = !door.open; } };
  };
  /** The road up to each end of the bridge, driven bare again once you can cross. */
  const APPROACH: Bare[] = [[BRIDGE.south, -392], [-436, BRIDGE.north]].map(([z0, z1]) => ({ x0: BRIDGE.x - 2.4, x1: BRIDGE.x + 2.4, z0, z1 })); let paved = false;
  /** At the sign by the road of a piece of land. */
  const atLand = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    for (const id of PLOT_IDS) {
      const { sign: s, name, price, about, later } = PLOTS[id];
      if (Math.abs(eye.x - s.x) > REACH + 2 || Math.abs(eye.z - s.z) > REACH + 2) continue;
      local.set(eye.x - s.x, eye.y - valley.heightAt(s.x, s.z), eye.z - s.z).applyAxisAngle(up, -s.yaw); look.copy(ahead).applyAxisAngle(up, -s.yaw);
      if (boxAhead(local, look, REACH + 1, 0, 1.3, 0, 2.3, 1.5, 0.2) === null) break;
      const cost = `$${price.toLocaleString('en-US')}`, { cash } = garden.stand;
      if (owns(garden, id)) return { hint: `${name} is yours. ${later}`, ok: false };
      if (cash < price) return { hint: `${name}, ${cost}. ${about}. You have $${cash.toLocaleString('en-US')} on you`, ok: false };
      return { hint: signed > 0 ? `Signing the papers, ${Math.min(100, Math.round(signed * 100))}%` : `Hold to buy ${name} for ${cost}. ${about}`, ok: true, hold: true, act: () => {
        if ((signed += dt / SIGNING) < 1) return;
        signed = 0;
        if (buyLand(garden, id)) changed();
      } };
    }
    return atBridge(eye, ahead, dt);
  };
  /** At either barricade of the bridge that is out. */
  const atBridge = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    if (!mended(garden)) for (const b of BARS) {
      if (Math.abs(eye.x - b.x) > BAR_WIDE / 2 + 2 || Math.abs(eye.z - b.z) > REACH + 2) continue;
      if (boxAhead(local.set(eye.x - b.x, eye.y - valley.heightAt(b.x, b.z), eye.z - b.z), ahead, REACH + 1, 0, 1, 0, BAR_WIDE, 2.2, 0.5) === null) break;
      const cost = dollars(BRIDGE.price), { cash } = garden.stand;
      if (begun(garden)) return { hint: `The bridge is going up, ${Math.floor(garden.bridge! * 100)}% done. ${toGo(bridgeHours(garden))} to go`, ok: false };
      if (cash < BRIDGE.price) return { hint: `The bridge is out. Mending it costs ${cost}. You have ${dollars(cash)} on you`, ok: false };
      return { hint: signed > 0 ? `Ordering the timber, ${Math.min(100, Math.round(signed * 100))}%` : `Hold to mend the bridge for ${cost}. It builds itself, and opens the road to the lake and the Big Woods`, ok: true, hold: true, act: () => {
        if ((signed += dt / SIGNING) < 1) return;
        signed = 0;
        if (mendBridge(garden)) changed();
      } };
    }
    signed = 0;
    return null;
  };
  return {
    object: view.object,
    special(eye, ahead, dt) {
      if (holding) return placing(holding, eye, ahead);
      const open = goingUp(eye, ahead) ?? atRoom(eye, ahead) ?? atHatch(eye, ahead) ?? atStorage(eye, ahead, dt) ?? atGarage(eye, ahead, dt) ?? atLand(eye, ahead, dt);
      if (open) return open;
      for (const id of BUILD_IDS) {
        const { sign: s, name, price } = BUILDS[id];
        if (has(garden, id) || placeable(id) || Math.abs(eye.x - s.x) > REACH + 1 || Math.abs(eye.z - s.z) > REACH + 1) continue;
        local.set(eye.x - s.x, eye.y - valley.heightAt(s.x, s.z), eye.z - s.z).applyAxisAngle(up, -s.yaw); look.copy(ahead).applyAxisAngle(up, -s.yaw);
        if (boxAhead(local, look, REACH, 0, 1.1, 0, 1.9, 1.3, 0.2) === null) continue;
        return { hint: `${name}, $${price.toLocaleString('en-US')}. To buy it, press J and open Property`, ok: false };
      }
      return null;
    },
    push(x, z, r, feet) {
      const out = bridgePush(garden, x, z, r); if (out) return out;
      if (has(garden, 'bunkhouse') && Math.abs(x - BUNK.x) < 14 && Math.abs(z - BUNK.z) < 14) { const p = pushOutOfAll([...(feet === undefined ? BUILDS.bunkhouse.walls! : bunkWalls(feet - level)), ...rooms.filter((q) => q.storey === (feet === undefined ? 0 : storeyOf(feet - level))).map((q) => doorSolid(q.m, q.door))], x, z, r); if (p) return p; }
      for (const id of PLOT_IDS) { const s = PLOTS[id].sign; if (Math.abs(s.x - x) < 4 && Math.abs(s.z - z) < 4) { const p = pushOutOf({ ...s, solid: { box: [-1.15, -0.12, 1.15, 0.06] } }, x, z, r); if (p) return p; } }
      for (const id of BUILD_IDS) {
        const { sign: s, posts, thick, yaw, round = [], walls = [] } = standing(garden, id), up = has(garden, id) || (!!placeable(id) && upTo(garden, id) >= WALLED), t = up ? thick / 2 : 0;
        if (!up && placeable(id)) continue;
        if (!up) { const p = pushOutOf({ ...s, solid: { box: [-0.95, -0.12, 0.95, 0.06] } }, x, z, r); if (p) return p; continue; }
        for (const q of posts) { const p = pushOutOf({ ...q, yaw, solid: { box: [-t, -t, t, t] } }, x, z, r); if (p) return p; }
        for (const q of round) { const p = pushOutOf({ ...q, yaw: 0, solid: { round: q.r } }, x, z, r); if (p) return p; }
        if (id !== 'bunkhouse') for (const w of walls) { const p = pushOutOf(w, x, z, r); if (p) return p; }
      }
      return null;
    },
    update(dt) {
      const up = has(garden, 'bunkhouse'), near = Math.hypot(you.x - BUNK.x, you.z - BUNK.z) < 24;
      for (const [i, q] of rooms.entries()) {
        const { door } = q, lived = livesIn(garden, i);
        if (lived !== q.lived) q.lived = q.lit = lived; // moved in: the light goes on
        if (!door.open && door.k > 0 && q.storey === you.storey && inDoorway(q.m, you.x, you.z)) door.open = true; // you stepped into it as it was closing
        swing(door, dt);
      }
      lodgings.update(up, near, rooms);
      view.update(garden); property.update(garden); bridge.update(garden); tread();
      if (mended(garden) !== crossed) { crossed = mended(garden); changed(); }
      if (crossed && !paved) { paved = true; for (const p of APPROACH) wear(p, true); }
      raising.build(started(garden, 'fishing') ? poseOf(garden, 'fishing') : null, upTo(garden, 'fishing'));
      if (has(garden, 'fishing') !== done) { done = has(garden, 'fishing'); changed(); } // finished: save it
      if (!seen) raising.ghost(null, true); // your hands are busy with something else
      seen = false;
    },
    ready(on) { view.ready(on); raising.ready(on); property.ready(on); bridge.ready(on); lodgings.ready(on); if (!on) { view.update(garden); property.update(garden); bridge.update(garden); } },
    place(id) { if (placeable(id)) { holding = id; quarters = 0; } },
    turn() { if (!holding) return false; quarters = (quarters + 1) % 4; return true; },
    cancel() { if (!holding) return false; holding = null; raising.ghost(null, true); return true; },
  };
}
