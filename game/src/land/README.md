# The land engine

Valley Landscape by mpsmith414 (MIT, https://github.com/mpsmith414/valley-landscape, commit e29335f), changed for Open Most Days.
The license is in `licenses/valley-landscape-LICENSE.txt`. Our map itself is `../world/square_0_0.ts`.

What we changed:

- `valley/types.ts`: layouts can have streams, flats, a marsh, a meadow base and a farmland horizon
- `valley/generate/places.ts`: new. Level ground and the marsh.
- `valley/generate/shape.ts`, `carve.ts`, `biomes.ts`, `index.ts`: several watercourses, gentler ground, the cover map (soil and prairie)
- `world/ground.ts`, `plants/grass.ts`: ploughed soil and dry prairie grass
- `world/lake.ts`, `river.ts`, `backdrop.ts`: marsh pools, more than one river, low farm country on the horizon
- `plants/species.ts`, `scatter.ts`: mostly hardwoods, few pines, nothing growing in ploughed fields
- `audio/place.ts`, `valley/cache.ts`: lake sounds only at the lake, and our own cache name
