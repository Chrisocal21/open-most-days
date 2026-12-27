/** Fishing by hand: where a cast lands, the bobber, the line, the ripples and the fish you hold up. The rules are in fishing.ts. The bobber and the sagging line are from Chris's Least Concern. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Line, LineBasicNodeMaterial, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RingGeometry, SphereGeometry, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { has } from './base';
import { FAR, FLY, Fishing, NEAR, WATER } from './fishing';
import type { Gardening, Special } from './gardening';
import { FOOD, STRINGER, carriedFish, type FishId } from './kitchen';
import { loadFish } from './kitchenView';

/** Walk this far from where you cast and the line comes in; water this near brings the rod out (m). */
const LEASH = 3, SHORE = 9, POINTS = 20;
/** How long each fish is, held up (m). */
const LONG: Record<FishId, number> = { bluegill: 0.2, pike: 0.5 };
type Water = { levelAt(x: number, z: number): number; depthAt(x: number, z: number): number };
export type FishingView = { object: Group; rules: Fishing; update(dt: number, camera: PerspectiveCamera, walking: boolean): void; ready(on: boolean): void };

export async function createFishing(gardening: Gardening, water: Water): Promise<FishingView> {
  const { garden, held, sounds } = gardening, rules = new Fishing(), object = new Group(), fish = await loadFish(), before = gardening.special, bar = document.getElementById('tension')!, fill = bar.querySelector('i')!;
  const bobber = new Group(), paint = (c: number) => new MeshStandardNodeMaterial({ color: c, roughness: 0.5 }), red = paint(0xc23a2c), white = paint(0xefece4);
  bobber.add(new Mesh(new SphereGeometry(0.095, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), red), new Mesh(new SphereGeometry(0.095, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white), new Mesh(new CylinderGeometry(0.013, 0.013, 0.13, 6).translate(0, 0.14, 0), red));
  const ringSkin = new MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), ring = new Mesh(new RingGeometry(0.88, 1, 36).rotateX(-Math.PI / 2), ringSkin);
  const spots = new Float32Array(POINTS * 3), shape = new BufferGeometry(); shape.setAttribute('position', new BufferAttribute(spots, 3));
  const line = new Line(shape, new LineBasicNodeMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.7 }));
  const shown = Object.fromEntries((['bluegill', 'pike'] as const).map((f) => { const g = new Group(), m = new Mesh(fish[f].geometry, fish[f].material); m.scale.setScalar(LONG[f]); m.rotation.x = Math.PI / 2; g.add(m); return [f, g]; })) as Record<FishId, Group>;
  object.add(bobber, ring, line, ...Object.values(shown));
  object.traverse((o) => { o.frustumCulled = false; });

  const from = new Vector3(), way = new Vector3(), tip = new Vector3(), start = new Vector3(), end = new Vector3(), foot = new Vector3();
  let level = 0, reeling = false, wantCast: number | null = null, strike = false, ripple = 1, big = 1, said = '', saidFor = 0, look = 0;
  const tell = (t: string) => { said = t; saidFor = 2.2; };
  const splash = (size: number) => { ripple = 0; big = size; ring.position.set(end.x, level + 0.02, end.z); };
  /** How far a cast this way would go, or null if there is no deep water there. */
  const reach = (e: Vector3, a: Vector3): number | null => {
    const flat = Math.hypot(a.x, a.z);
    if (flat < 0.2) return null;
    const x = a.x / flat, z = a.z / flat, drop = e.y - water.levelAt(e.x + x * 8, e.z + z * 8), aim = a.y < -0.02 ? Math.min(FAR, Math.max(NEAR, (drop / -a.y) * flat)) : FAR;
    for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) { const d = aim + s * i; if (d >= NEAR && d <= FAR && water.depthAt(e.x + x * d, e.z + z * d) > WATER) return d; }
    return null;
  };

  gardening.special = (e, a, dt): Special | null => {
    if (gardening.tool !== 'rod' || !gardening.shore) return before?.(e, a, dt) ?? null;
    const { phase } = rules;
    if (phase === 'fight') return { hint: rules.running ? 'It is running. Let go!' : 'Hold to reel it in', ok: !rules.running, hold: true, act: () => { reeling = true; } };
    if (phase === 'bite') return { hint: 'Click!', ok: true, act: () => { strike = true; } };
    if (phase === 'landed') return { hint: `A ${FOOD[rules.fish].name[0]}! You have ${carriedFish(garden.kitchen)} fish`, ok: false };
    if (phase === 'waiting') return { hint: rules.t < 3 ? 'Click when the bobber goes under' : '', ok: false, act: () => { strike = true; } };
    if (phase === 'flying') return { hint: '', ok: false };
    if (saidFor > 0) return { hint: said, ok: false };
    if (carriedFish(garden.kitchen) >= STRINGER) return { hint: `${STRINGER} fish is all you can carry. Take them to the market${has(garden, 'fishing') ? ' or your fishing shed' : ''}`, ok: false };
    const d = reach(e, a);
    return d === null ? { hint: 'Look out over deeper water', ok: false } : { hint: 'Click to cast', ok: true, act: () => { wantCast = d; } };
  };

  return {
    object, rules,
    update(dt, camera, walking) {
      if ((look -= dt) <= 0) { // is there water to fish near here?
        look = 0.4;
        let near = false;
        for (let i = 0; walking && i < 24 && !near; i++) { const a = (i % 12) * (Math.PI / 6), r = i < 12 ? SHORE / 2 : SHORE; near = water.depthAt(camera.position.x + Math.cos(a) * r, camera.position.z + Math.sin(a) * r) > WATER; }
        gardening.shore = near || rules.phase !== 'idle';
      }
      saidFor -= dt; held.rod.swing += dt;
      if (rules.phase !== 'idle' && rules.phase !== 'landed' && (!walking || gardening.tool !== 'rod' || Math.hypot(camera.position.x - foot.x, camera.position.z - foot.z) > LEASH)) { rules.stop(); if (walking) tell('You pulled the line in'); }
      if (wantCast !== null && rules.cast(wantCast)) {
        foot.copy(camera.position); from.copy(foot); camera.getWorldDirection(way).setY(0).normalize();
        level = water.levelAt(from.x + way.x * wantCast, from.z + way.z * wantCast);
        held.rod.swing = 0; sounds.play('hoe', 0.5, 2.4);
      }
      if (strike) { const s = rules.strike(); if (s === 'early') tell('Too soon. Wait for it to go under'); if (s === 'hooked') sounds.play('plant', 1.2, 1.3); }
      const heard = rules.step(dt, reeling && rules.phase === 'fight'), { phase } = rules;
      wantCast = null; strike = false;
      const weave = phase === 'fight' ? Math.sin(rules.t * 1.7) * 0.8 * Math.min(1, rules.t) * Math.min(1, rules.dist / 6) : 0;
      end.set(from.x + way.x * rules.dist - way.z * weave, level, from.z + way.z * rules.dist + way.x * weave);
      held.tip(tip);
      if (heard === 'splash') { splash(0.6); sounds.play('plant', 0.6, 1.7); }
      if (heard === 'nibble') { splash(0.25); sounds.play('plant', 0.25, 2.3); }
      if (heard === 'bite') { splash(1.1); sounds.play('plant', 1.4, 1.2); }
      if (heard === 'away') tell('It got away');
      if (heard === 'snapped') { tell('The line snapped. Let go when it runs'); sounds.play('pick', 1.2, 2); }
      if (heard === 'landed') { garden.kitchen.fish[rules.fish]++; sounds.play('plant', 1.4, 1); splash(1.2); gardening.changed(); }
      if (phase === 'fight' && ripple >= 1) splash(rules.running ? 0.9 : 0.4);

      const out = phase === 'flying' || phase === 'waiting' || phase === 'bite' || phase === 'fight';
      bobber.visible = line.visible = out && walking;
      if (phase === 'flying') { const k = Math.min(1, Math.max(0, (rules.t - 0.22) / (FLY - 0.22))); if (k <= 0) start.copy(tip); bobber.position.lerpVectors(start, end, k); bobber.position.y += Math.sin(Math.PI * k) * 1.4; }
      else {
        const twitch = rules.nibbled < 0.25 ? -Math.sin((rules.nibbled / 0.25) * Math.PI) * 0.05 : 0, under = phase === 'bite' || phase === 'fight';
        bobber.position.set(end.x + (under ? Math.sin(rules.t * 31) * 0.03 : 0), level + (under ? -0.09 + Math.sin(rules.t * 23) * 0.03 : Math.sin(rules.t * 2.2) * 0.012 + twitch), end.z);
      }
      if (line.visible) {
        const b = bobber.position, sag = phase === 'fight' ? 0.35 * (1 - rules.tension) : Math.min(0.8, tip.distanceTo(b) * 0.08);
        for (let i = 0; i < POINTS; i++) { const k = i / (POINTS - 1), y = tip.y + (b.y + 0.2 - tip.y) * k - Math.sin(Math.PI * k) * sag; spots.set([tip.x + (b.x - tip.x) * k, Math.max(level + 0.02, y), tip.z + (b.z - tip.z) * k], i * 3); }
        shape.getAttribute('position').needsUpdate = true;
      }
      ripple = Math.min(1, ripple + dt / 1.1);
      ring.visible = ripple < 1 && walking; ring.scale.setScalar((0.12 + ripple * 0.9) * big); ringSkin.opacity = 0.45 * (1 - ripple);
      const { rod } = held, ease = Math.min(1, dt * 7);
      rod.lift += (Number(phase === 'fight' || phase === 'landed') - rod.lift) * ease; rod.pull += ((phase === 'fight' ? rules.tension : phase === 'bite' ? 0.4 : 0) - rod.pull) * ease;
      for (const f of ['bluegill', 'pike'] as const) {
        const g = shown[f];
        g.visible = phase === 'landed' && f === rules.fish && walking;
        if (!g.visible) continue;
        const k = rules.t;
        g.quaternion.copy(camera.quaternion);
        g.position.set(-0.12, -0.14 - 0.4 * (1 - Math.min(1, k * 3.5)) - Math.max(0, k - 2.2) * 1.4, -0.68).applyQuaternion(camera.quaternion).add(camera.position);
        g.rotateZ(0.12); g.rotateY(Math.sin(k * 13) * 0.3 * Math.max(0, 1 - k / 2));
      }
      bar.hidden = phase !== 'fight' || !walking;
      if (!bar.hidden) { fill.style.width = `${Math.round(rules.tension * 100)}%`; bar.classList.toggle('tight', rules.tension > 0.65); }
      reeling = false;
    },
    ready(on) { for (const o of object.children) o.visible = on; },
  };
}
