import { VALLEY } from '../../../src/land/valley/layout';
import { GENERATOR_VERSION, type ValleyData } from '../../../src/land/valley/types';
import { baseShape } from '../../../src/land/valley/generate/shape';
import { erode } from '../../../src/land/valley/generate/erosion';
import { carveWater } from '../../../src/land/valley/generate/carve';
import { computeBiomes, computeCover, computeNormals } from '../../../src/land/valley/generate/biomes';

const cache = new Map<number, ValleyData>();

/** A small Valley (shape, erosion, water, biomes, normals; no plants) for tests. Memoised per grid size. */
export function smallValleyData(grid = 513): ValleyData {
  let d = cache.get(grid);
  if (!d) {
    const g = baseShape(VALLEY, grid);
    erode(g, VALLEY.seed);
    const { river, water } = carveWater(g, VALLEY);
    d = {
      version: GENERATOR_VERSION, key: 'test', size: g.size, grid, height: g.h, normals: computeNormals(g),
      water, biomes: computeBiomes(g, water, VALLEY), cover: computeCover(water, VALLEY, g.size), river, tiles: [], plantModels: [],
    };
    cache.set(grid, d);
  }
  return d;
}
