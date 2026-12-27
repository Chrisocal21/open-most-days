/** World types for the Valley: the hand-authored layout and what generators share. */
import type { RiverSample, WaterMaps } from './generate/carve';
import type { PlantModelSet } from '../plants/generator';

export type { PlantModelSet };

/** Bump whenever any generator output changes; part of the cache key. */
export const GENERATOR_VERSION = 7;
export const WORLD_SIZE = 1600, DEFAULT_GRID = 2049, TILE_SIZE = 64, TILES = 25, LAKE_LEVEL = 0;
/** Floats per plant instance: x, y, z, yaw, scale, leanX, leanZ, tint, age, health. */
export const INSTANCE_STRIDE = 10;

export type Pt = { x: number; z: number };
export type Ridge = { points: Pt[]; height: number; width: number; rocky: number /*0 smooth … 1 granite*/ };
export type Lake = { outline: Pt[]; depth: number; level: number };
export type River = { points: Pt[]; width0: number; width1: number; depth: number };
/**
 * Another watercourse. `end` is its water level at the last point. With `start` the water falls evenly from there; without
 * it, the water follows the ground down. `fromLake`: the course begins inside the lake and runs out of it.
 */
export type Stream = River & { end: number; start?: number; fromLake?: boolean };
/** Ground levelled for people: towards `height` inside the outline, easing back to the wild ground over `soft` metres. */
export type Flat = { points: Pt[]; /** Left out: the average height of the land inside. */ height?: number; soft: number };
/** A road down the middle of `points`, `half` metres to each edge. The land is smoothed along it; it never fills in water. */
export type Road = { name: string; kind: 'paved' | 'gravel' | 'track'; half: number; points: Pt[] };
/** Wet low ground at just over `level`, with pools of standing water at `level`. */
export type Marsh = { points: Pt[]; soft: number; level: number; pools: { outline: Pt[]; depth: number }[] };
export type AreaKind = 'meadow' | 'rock' | 'beach' | 'forest' | 'soil' | 'prairie'; // the layout's `base` is the default everywhere else
export type Area = { kind: AreaKind; points: Pt[]; soft: number /*edge blend, m*/ };
export type Viewpoint = { name: string; pos: Pt & { h: number }; look: Pt & { h: number } }; // h = metres above ground (or water)
export type Layout = { seed: number; size: number; floor: number; rim: number; ridges: Ridge[]; lake: Lake; river: River; areas: Area[]; viewpoints: Viewpoint[];
  /** What grows where no area says otherwise (default forest). */
  base?: 'forest' | 'meadow';
  /** Shares of the generator's own noise to keep (default 1): ridge wander, rolling floor, rough detail. */
  warp?: number; roll?: number; rough?: number;
  /** Watercourses used instead of `river`. */
  streams?: Stream[]; flats?: Flat[]; marsh?: Marsh;
  roads?: Road[];
  /** Gravel yards and parking. */
  lots?: Pt[][];
  /** Yards and building sites: the grass is short, and no trees, shrubs or rocks grow inside these. */
  clear?: Pt[][];
  /** Trees people planted, and brush left along fences, by place. `size` scales them (default 1). */
  planted?: { x: number; z: number; size?: number; fruit?: boolean; brush?: boolean; fir?: boolean }[];
  /** Where the woods are fir and spruce with ferns under them, however low the ground. Elsewhere that takes height. */
  evergreen?: Pt[][];
  /** Tall dry grass comes up in patches through the pasture. */
  unmown?: boolean;
};
export type Biomes = { forest: number; meadow: number; rock: number; shore: number; beach: number };

/** Plant instances of one tile: a kind and variant byte per plant, and `INSTANCE_STRIDE` floats each in `data`. */
export type PlantInstances = { kind: Uint8Array; variant: Uint8Array; data: Float32Array };
/** One 64 m tile: its plants, and tree trunks as x, z, r triples (for collision and path-finding). */
export type TileData = { tx: number; tz: number; plants: PlantInstances; trunks: Float32Array };
/** Everything generated for the Valley: the terrain, water, biome maps, river course and plants. */
export type ValleyData = {
  version: number; key: string; size: number; grid: number; height: Float32Array; normals: Uint8Array;
  water: WaterMaps; biomes: Uint8Array;
  /** Per map cell: 0 bare tilled soil, 128 ordinary ground, 255 tall dry prairie. */
  cover: Uint8Array; river: RiverSample[]; tiles: TileData[]; plantModels: PlantModelSet;
};
