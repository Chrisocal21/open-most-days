# Hobby, vehicle and cross-game reuse roadmap

**Dec 27, 2026 — design exploration for Chris.** The goal is a relaxing rural-life game, not another survival or mechanic simulator. Chris requested looking through his other games for hobbies, modular cars with zero new asset cost and a shop. The El Cajon remains the approved player starter. This file proposes optional expansions and selection order; it does not change the main task order, authorize implementation of new hobbies, import external models or spend Meshy credits.

## Five strongest next activities

| Rank | Activity | Minimal playable loop | Existing source to adapt |
|---:|---|---|---|
| 1 | **Old-car hobby + Still Runs Auto** | Drive El Cajon; browse used cars, optionally restore or customize an extra car, swap approved parts, take it out for a drive | Salvage Road modular car and inventory rules, Baja car-instance/slot/parts/shop systems; no new required breakdowns |
| 2 | **Photography + wildlife journal** | Drive to a viewpoint, photograph scenery/animals, save a thumbnail and discover locations; optional postcard collection | Baja `viewer/bug_viewer/src/game/{photologic,photos,discoveries}.js`, nearby-location/photo-feed rules; Least Concern `game/src/world/birds.ts` placeholder heron/birds and spook/return behavior |
| 3 | **Foraging + roadside finds** | Pick berries/herbs, discover clean abstract edible mushrooms in game, collect interesting finds; carry home or sell/cook | Least Concern `game/src/world/beachFinds.ts` deterministic refill spots, existing OMD crop collection, inventory and recipes; adapt inland not beach/survival data |
| 4 | **Woodworking / furniture** | Buy or gather permitted wood, use workbench, make planter boxes, shelves, birdhouses, rustic furniture and sell/keep them | Salvage Road `src/rules/{treeHarvest,woodCraft,woodBuild}.ts`; Least Concern `game/src/survival/crafting.ts`, `game/public/assets/models/pieces/lc-workbench.glb` and existing logs. Use modern simple recipes, don't copy survival grind |
| 5 | **Camping / road trips** | Load the removable camper rack, pitch a tent near allowed scenic spots, cook food, fish, enjoy the scenery, return whenever | Least Concern `game/public/assets/models/pieces/{lc-tent,lc-campfire,lc-workbench}.glb`, `game/src/survival/fire.ts` and placeable tent logic. Existing OMD campfire/recipes, trailer and El Cajon accessory plan |

All five are proposals except existing player-vehicle requirements. Photography and nature discovery are especially attractive because they give players something to do without economic pressure or a new batch of GLBs. Test one complete activity at a time after Chris selects it.

## Other strong candidates

| Activity | Adds | Reuse or new work |
|---|---|---|
| Beekeeping | Honey and wax for market, candles, recipes | OMD coop/livestock production pattern. Hive/bee behavior, harvesting and balancing are new; no pre-existing complete bee system verified. Simple code props first. |
| Dairy / cheese / butter | Cow care and product chains | Supply Line `src/r3d/livestock.ts` code cow uses 10-metre units; adapt scale. Already approved dairy visuals held for later, do not duplicate. |
| Antiques / barn finds | Restoration and odd saleable items, collecting | Baja `game/{loot,salvageRules,discoveries,shopStock}.js` and Salvage Road yard objects. Permission/ownership must be clear; relaxed pickup and repair, no theft loop. |
| Metal detecting | Explore trails with optional find journal; scrap and collectibles | Reuse spot generation and discovery IDs; detector interaction/audio/visual is new work, not a verified existing system. |
| Boating / leisurely fishing trips | Boat launch, lake trips, shore camping | Existing OMD boat/trailer and fishing rules; adapt propulsion/launch, no repeat fish models. |
| Cycling / trail walks | Scenic routes with optional discovery stamps | Existing OMD walker and map; generic bicycle procedural source from local threejs-worldgen, not a validated interactive cycle model. |
| Orchards / preserves | Apples, berries, jam and cider-free juice for restaurants | Existing growing/autosell and generic jars; orchard growth models parked, select later. |
| Furniture and home decorating | Make a bunkhouse/home personal, sell finished objects | Baja `game/furnish.js`, `placement/garageSurfaces.js`; use OMD room modules rather than a new building editor. |
| Farmers' markets / delivery routes | Neighborhood requests, diner orders, parcel jobs, distribution | Supply Line `src/sim/buyers.ts` and demand/production rules; Baja market/order logic; OMD passive sales and cargo. Existing [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md) remains the catalog. |
| Birdwatching / stargazing | No income required: discovery checklist, quiet outings | Least Concern bird placeholders; Baja photo/discovery logic; night scenery/journal new work. |

## Zero-new-credit vehicle shortlist

Use original Chris-owned code first; next use the verified local free procedural source. **Zero model acquisition cost is different from a free in-game vehicle.** Other cars can be bought with earned in-game money, traded or optionally restored. No real transactions. No source borrowed without required permission/attribution.

| Candidate | Exact existing source | What is modular today | Next |
|---|---|---|---|
| **El Cajon — approved** | Salvage Road `src/render/elCajon.ts`, revision `18193a4` | 14 separate body groups + 4 wheels, opening doors/hood/tailgate. Original 143,706 triangles. | First vehicle; optimize, integrate, preserve pivots. |
| **Classic compact hatchback / coupe / stepside pickup** | Salvage Road `src/render/yardVehicles.ts` (5 original styles: hatchback, farm truck, muscle coupe, barn-find sports car, stepside) | Stationary scenery meshes, aesthetic match. **Not verified to open/detach or drive.** | Choose one body after El Cajon; rebuild moving panels against the El Cajon contract, not a paid generation. |
| **Older sedan** | OMD `vehicles/improved/clerk-sedan.glb`, 1,726 triangles | 4 named wheels + driver socket, solid body; no named doors/hood/trunk. | Candidate low-detail commuter; preserve Hal's NPC vehicle. Player variant must gain true interior/doors/hood/trunk. |
| **Utility panel van** | OMD `vehicles/improved/butcher-van.glb`, 1,896 triangles | Named wheels, cargo and driver sockets, no independently named doors. | Candidate for camping/food delivery; add hollow cargo bay and opening panels as needed. Preserve Walt's variant. |
| **Box delivery truck** | Salvage Road `src/render/boxTruck.ts` (original procedural groups for rebuildable components, cab and cargo doors); OMD `vehicles/improved/delivery-truck.glb`, 4,394 tris and rear-door node | Better cargo-business fit; not all pivots/parts validated in OMD. | Reuse one, not two; select after distribution is approved. |
| **Classic wagon, generic hatchback, SUV, camper trailer, bicycle** | Local `omd-parts/threejs-worldgen`, commit `625146f`, root Apache-2.0; `packages/vehicles/src/{cars,models,mesh,body}.ts`, local vehicle package README | Procedural shapes, separate wheel mounts, visible panel seams/interior in source; **not proof of openable doors or full modularity**. GLB files under `scripts/blender/assets/glb/{vehicles,rvs}` are Git LFS pointers locally; model bytes not present. | Use only neutral unbranded original designs; inspect asset-specific source/terms and split functional meshes where needed. Do not use branded/lookalike styles or fetch unverified GLBs. |
| **Project Baja Bug and classified pickups** | Baja `viewer/bug_viewer/src/game/vehicleTypes.js`, `classifiedCars.js`, existing GLB archive | Some wheel separation and part systems, body source/brand/licensing and full removable panels not all cleared. | **Parked** as candidates; use systems, not assets, unless exact provenance and look are cleared. |

No model was generated/downloaded/imported here. No other car is confirmed fully modular in OMD. Do not imply stationary wrecks or traffic cars meet the contract. Every selected drivable car must have independent actual doors, hood, trunk/tailgate as appropriate, four wheels and customizable parts; use El Cajon-style named pivots/interior/engine bay, measured socket and collision geometry, separate paint/glass, target 15k triangles and 1K textures, source credit, F9 performance and Chris's approval. Static nuts/bolts may be baked.

## Shop — Still Runs Auto (already named and sign approved)

Do not make a second auto dealership for the same concept. Add an **optional used-car / parts / restoration expansion** to Still Runs Auto Phase 17 list; first prove the starter vehicle and cargo. Prices, extra vehicle selection and exact implementation order need Chris's review.

| Area | Purpose |
|---|---|
| Front lot | One or two physically displayed cars, preview and test drive, buy with game money |
| Parts counter | Hitch, tires, racks, cooler, camper platform, mobile work modules; each compatible with measured sockets |
| Garage bays | Install/remove parts, optional project cars, free paint. No mandatory repair, fuel or durability grind |
| Used stock / restoration | Optional barn finds, optional mechanical projects, sell/trade owned vehicles/parts without duplication |
| Existing shop integration | Field & Fence Supply sells farm/wood/bee supplies; market handles produce and crafted goods; proposed outdoor gear counter can sell equipment later, no extra shop building until needed |

Use Baja `viewer/bug_viewer/src/game/{shopStock,classifiedCars,market,benchRules,cajonParts}.js` and tests as reference, not wholesale imports. Reuse the original El Cajon instance adapter already in Baja `viewer/bug_viewer/src/cajon/{model,instance}.js`, where geometry is shared across instances and removable slots and hinges are tagged. Model comment confirms port from Salvage Road with geometry unchanged, so optimization still required. No React/R3F dependency needed when adapting pure Three.js pieces. Use stable ownership IDs, buy/sell atomic operations and saved installed/accessory state. Repaint always free (no real money). Preserve relaxed optional economy, no surprise mandatory fees, no real brands.

## Read before implementation

- [PLAYER_PICKUP.md](PLAYER_PICKUP.md) — current approved vehicle plan and El Cajon.
- [ASSET_TRACKER.md](ASSET_TRACKER.md) — source availability and artist approvals, no duplicates.
- [PRODUCT_BLOCKERS.md](PRODUCT_BLOCKERS.md) — byproduct systems still ahead of optional cosmetic models.
- [STORE_PRICES.md](STORE_PRICES.md) — existing proposed store prices; no changes to those prices in this handoff.
- [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md) — current and planned products/buyers.
- [TRACKER.md](../TRACKER.md) — unchanged build order. Chris decides which expansion is built.
 
Source files and assets were inspected in local checkouts: Salvage Road `18193a4`, Project Baja `2b138dd`, Least Concern `f1d23b3`, Supply Line `df65272`, OMD `c298f54` locally, and local threejs-worldgen `625146f`. Tests were not run and no game behavior was changed. Confirm each reused asset's source/licensing and preserve notices before publishing. 
