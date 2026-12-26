# The land engine

Valley Landscape by mpsmith414 (MIT, https://github.com/mpsmith414/valley-landscape, commit e29335f), changed for Open Most Days.
The license is in `licenses/valley-landscape-LICENSE.txt`. Our map itself is `../world/square_0_0.ts`.

What we changed:

- `valley/types.ts`: layouts can have streams, flats, a marsh, a meadow base and yards kept clear of plants
- `valley/generate/places.ts`: new. Level ground and the marsh.
- `valley/generate/shape.ts`, `carve.ts`, `biomes.ts`, `index.ts`: several watercourses, gentler ground, a lake bowl that follows the real shore, the cover map (soil and prairie)
- `world/ground.ts`, `plants/grass.ts`: ploughed soil, dry prairie grass, and snow on high ground
- `world/lake.ts`, `river.ts`, `backdrop.ts`: marsh pools, more than one river, wooded and snow-capped mountains on the horizon
- `plants/species.ts`, `scatter.ts`: mostly hardwoods low down, pine and spruce up high, nothing above the treeline or in ploughed fields
- `index.ts`: `warm()` gets the first picture ready behind the loading screen, so there is no freeze after it
- `audio/place.ts`, `valley/cache.ts`: lake sounds only at the lake, and our own cache name
