/**
 * Buildings you put where you like: a blueprint goes down, it is paid for once, and the building goes up by itself as the hours pass.
 * What it does to your money and how it goes up, with nothing about how it looks. Where one may stand is in placing.ts.
 */
import type { Pt } from '../land/valley/types';
import { toWorld } from '../world/farmyard';
import { BUILDS, BUILD_IDS, has, type Build, type BuildId } from './base';
import type { Garden } from './garden';
import type { Pose } from './car';
import { OLD_FISH_SHED } from './spots';

/** Where one stands, and how much of it is up: 0 for the bare blueprint, 1 when it is finished. */
export type Site = Pose & { up: number };
export type Sites = Partial<Record<BuildId, Site>>;
/** What you can place so far: where it stood before you could, the ground it needs in its own metres (left, back, right, front), and the game hours it takes to go up. */
export type Placing = { was: Pose; room: [number, number, number, number]; hours: number };
export const PLACED: Partial<Record<BuildId, Placing>> = {
  fishing: { was: OLD_FISH_SHED, room: [-3.5, -3.9, 3.5, 4.1], hours: 5 },
};
export const placeable = (id: BuildId): Placing | undefined => PLACED[id];
/** Once this much is up, there are walls to bump into. */
export const WALLED = 0.5;

/** Where it stands: where you put it, or else where it has always been. */
export const poseOf = (g: Garden, id: BuildId): Pose => g.sites[id] ?? PLACED[id]!.was;
/** Is there anything of it on the ground: a blueprint, half a building or all of it? */
export const started = (g: Garden, id: BuildId) => has(g, id) || !!g.sites[id];
/** How much of it is up. */
export const upTo = (g: Garden, id: BuildId) => (has(g, id) ? 1 : g.sites[id]?.up ?? 0);

/** A place on the building where it stood before, on the building where it stands now. */
const carry = (from: Pose, to: Pose, p: Pt): Pt => {
  const dx = p.x - from.x, dz = p.z - from.z, c = Math.cos(from.yaw), s = Math.sin(from.yaw);
  return toWorld(to, dx * c - dz * s, dx * s + dz * c);
};
const shifted = new Map<string, Build>();
/** The building as it stands on your farm, with its walls and posts where you put them. */
export function standing(g: Garden, id: BuildId): Build {
  const b = BUILDS[id], p = PLACED[id], to = g.sites[id];
  if (!p || !to) return b;
  const key = `${id} ${to.x} ${to.z} ${to.yaw}`, was = shifted.get(id), turn = to.yaw - p.was.yaw, go = <T extends Pt>(q: T): T => ({ ...q, ...carry(p.was, to, q) });
  if (was && (was as Build & { key?: string }).key === key) return was;
  const now = { ...b, key, sign: { ...go(b.sign), yaw: b.sign.yaw + turn }, corners: b.corners.map(go), posts: b.posts.map(go), yaw: b.yaw + turn, round: b.round?.map(go), walls: b.walls?.map((w) => ({ ...go(w), yaw: w.yaw + turn })) };
  shifted.set(id, now);
  return now;
}

/** Put its blueprint down here and pay for it, or move the one you have, for nothing. False, and nothing changes, if you cannot pay. Look at `blocked` (placing.ts) first. */
export function putDown(g: Garden, id: BuildId, { x, z, yaw }: Pose): boolean {
  if (!PLACED[id]) return false;
  const was = g.sites[id];
  if (!started(g, id)) {
    if (g.stand.cash < BUILDS[id].price) return false;
    g.stand.cash -= BUILDS[id].price;
  }
  g.sites[id] = { x, z, yaw, up: has(g, id) ? 1 : was?.up ?? 0 };
  return true;
}
/** `hours` go by, and what is going up goes on. */
export function passSites(g: Garden, hours: number): void {
  for (const id of BUILD_IDS) {
    const s = g.sites[id], p = PLACED[id];
    if (!s || !p || s.up >= 1) continue;
    s.up = Math.min(1, s.up + hours / p.hours);
    if (s.up > 1 - 1e-9) { s.up = 1; if (!has(g, id)) g.built.push(id); }
  }
}
/** Game hours until it is finished. */
export const hoursLeft = (g: Garden, id: BuildId) => (1 - upTo(g, id)) * (PLACED[id]?.hours ?? 0);
