# Hobby, vehicle and cross-game reuse roadmap

## Latest scope gate — Dec 28 (Chris)

**No major new hobby gameplay until the four core activities Farming, Fishing, Hunting and Cooking are complete and Chris approves them.** See [ENGINEERING_ROADMAP.md](ENGINEERING_ROADMAP.md) for the core proof checklist and approved exception framework. This overrides earlier references to after-current-blockers-only scheduling. Existing agreed task and core fixes proceed. Recreation venues, shops and future activity sites may have low-cost visual-only closed shells/reserved plots/signs so Chris sees the town taking shape (reuse first; no fake shops, functions or score UI). Only individually selected compact Easy Wins—especially a small photography or hiking/scenic-walk proof using existing code/assets—may become playable before the gate. If a win needs major architecture, art spend or new gameplay system, park it. No bulk imports, no large expansion until core approval.

**Dec 27, 2026 — Chris approved planning the full rural-life expansion on GitHub.** The following is the canonical optional hobby roadmap. The goal is a relaxing rural-life game, not another survival or mechanic simulator. Chris requested looking through his other games for hobbies, modular cars with zero new asset cost and a shop. The El Cajon remains the approved player starter. This file plans optional expansions and their proposed sequence; approval to plan is not blanket implementation, model import or Meshy spending permission. The main task order remains unchanged.


## Claude implementation handoff — Chris approved reuse direction (Dec 28, 2026)

**READ THIS FIRST when recreation enters the build order.** Chris wants the free repository approach and shared recreation mechanics built for Open Most Days. This supersedes the research-only status of the recreation direction, not the unverified status of individual sources. Chris still controls individual visual approvals, third-party model selection, paid work, and the order with Claude. No Meshy, no bulk imports, no brand copies. Keep the rest of this roadmap and the source shortlist below.

### 1. Coordinate with the current game

- Start with `git status`, `START_HERE.md`, `docs/RULES.md`, `TRACKER.md`, `docs/CURRENT_HANDOFF.md` and this file. Pull/merge the markdown changes without overwriting Chris's/Claude's newer work; follow the repository rules about committing/pushing game code. Do not reset, clean, undo or redeploy the live game without authorization.
- The latest START_HERE reviewed for this handoff reports the El Cajon and market restocking built, and the large farmers-market site (19.12) next. Finish the current agreed task, including its light checks. Do not interrupt the current market/production chain or silently reorder existing tasks; then schedule the smallest recreation slice with Chris. Claude can propose whether an existing market/diner/community room is the right first venue.
- Local source inspected at `3445318` (the local checkout may be newer than GitHub). `game/package.json` is TypeScript/Vite, Three.js 0.186.1, idb, and Vitest, with no general-purpose rigid-body library listed. The game uses WebGPU, so avoid importing other WebGL/Babylon/Pixi/Unity renderers into it. Recheck actual files at start.
- Inspect `game/src/main.ts` (main animation loop, input, pointer lock, createBuildings/crew/driving/gardening), `game/src/player/walker.ts`, `game/src/world/{buildings,plan,sites,signs}.ts`, `game/src/farm/{crew,stand,needs,save,time}.ts`, phone and map. Use existing world coordinate conventions, map/site registry, collision and prompts. The local save version was 27, with car/cargo fields; never hard-code that version as the current one.

### 2. First task: shared recreation adapter plus one genuinely playable pool table

**Do this as one small milestone, not a full entertainment district.**

- Audit the current first-choice source [Sk4rKr0w/8ball-threejs-game](https://github.com/Sk4rKr0w/8ball-threejs-game) (MIT reported). Read its license and exact revision, inspect actual files and dependencies. Extract/translate only reusable generic 8-ball rules, cue/ball interactions, braking/friction, cushions, pockets and fouls as suitable. If source is unsuitable, write original equivalents or review [henshmi/Classic-Pool-Game](https://github.com/henshmi/Classic-Pool-Game) (MIT reported), not a copied commercial game. Do not automatically copy its bundled models/audio/shaders/UI, install all package dependencies, or import its whole app.
- Suggested small structure, adapt names to OMD conventions: `game/src/recreation/session.ts` (one active session, entry/exit/cleanup); `aim.ts` (direction, power, charge/release/cancel); `ball.ts` (fixed-step or bounded physics helpers); `pool.ts` (pure rules/state and ball interactions); `poolView.ts` (Three.js meshes, local table transforms and feedback); matching tests. Keep the public adapter tiny and display-specific code separate from game rules so bowling, mini golf and darts can share the pieces later. Do not build all abstractions up front.
- Use OMD's world scene, camera, renderer, animation loop, dialogue/nearby interaction mechanism, and existing building registration. Define a single pool table placed inside an accessible existing room or a temporary minimal, clearly labeled test space; no new venue model until art approval. Use original simple procedural wooden table, six pockets, generic balls, cue and readable scoring. Keep balls/cue/other interactive parts separately addressable. No imported models required for the proof.
- Player approaches table, sees use prompt, enters a playable first-person table view, aims and sets power, shoots, watches balls settle, sees score/turn feedback, exits and returns to ordinary walking. Practice is free. If implementing a complete match, implement the selected 8-ball rules and scratch/reset cleanly; don't call a practice mode a complete match. Add an NPC opponent only after solo play is reliable.
- Capture input in one place. While a session is active, movement, gardening/held-tool actions, driving, weapon use and incompatible interactions cannot run behind it. Integrate with current pointer-lock state, dialog/phone, map and pause behavior: handle Escape, focus loss, context switch, exit and reset; clear held keys and release lingering button state; restore camera/control state once and at a safe valid position. Do not seize pointer lock without user interaction. Game clock and staffed work use existing rules; no separate global pause/world update or duplicate loop.
- Use fixed time step or bounded substeps, capped catch-up, deterministic tests, table-local bounds, collision handling, friction, sleeping/settled-state detection, and reset all local bodies. No mesh-to-mesh full world simulation. Leave no per-frame cost when the player is not playing beyond showing static props. Keep ball bodies lightweight; add [cannon-es](https://github.com/pmndrs/cannon-es) (MIT reported) only if an actual controlled prototype proves existing/lightweight physics inadequate and Chris approves the dependency. Pool-specific planar physics need not be generalized to every game.

### 3. Follow-on milestones — one at a time

| Milestone | Reuse and implementation | Demonstration |
|---|---|---|
| Darts | [raulr/darts](https://github.com/raulr/darts) / [darts-scorer-core](https://github.com/bogwro/darts-scorer-core), MIT reported. Use original 3D board and trajectory/score; reuse session and aim/release. | One board; clear hit regions (single/double/triple/bull/miss), practice session, optional 301/501 later. |
| Arcade | **Chris's own Artcade first**; inspect its house games and permissions. Back in the Day's screen/seat pattern. Pinball alternative [js_flipper](https://github.com/pemmyz/js_flipper), MIT reported. | One original cabinet; one working game using a canvas texture or in-world UI; controls isolated, score saved, no game running when inactive. Original generic gameplay and visuals; no recognizable proprietary clones, brands or music. |
| Mini golf | [freegamestore-online/minigolf](https://github.com/freegamestore-online/minigolf) (MIT), [Open-Golf](https://github.com/mgerdes/Open-Golf) (MIT, C reference), inspect actual code. Reuse aim, bounded physics and session. | One original course hole with tee, slope/obstacles, cup, stroke count, out-of-bounds reset; expand to 3 then 9 only after playtest. First use procedural geometry; evaluate Kenney CC0 kit after visual review. |
| Bowling | [freegamestore-online/bowling](https://github.com/freegamestore-online/bowling) (MIT, Babylon reference), [node-bowling](https://github.com/tphummel/node-bowling) (MIT, score library). Adapt rules, not engine. | One lane and ten distinct pins, aim/power, reliable knockdown, gutter, frame/reset, strike/spare/tenth-frame scoring. Test a whole game. |
| More physical games | Extend shared session, aim or ball/throw helpers only as applicable. Use original geometry and rules. | One cornhole, horseshoes, shuffleboard, ramp-ball, disc golf or ring-toss activity at a time. |
| Table games and community life | chess.js, checkers/dominoes candidates; owned Artcade/Ruckus, photo, fishing, garden, NPC schedule and Gazette. | One playable local game or optional event; no new network/account, separate economy or forced calendar tasks. |

Venue names and architecture remain concepts until Chris approves mockups (The Last Stop, Quarter Past, Back Nine, Almost Spare are **working names**). Pool and darts can share a tavern/diner room; the arcade can be a single cabinet there first. Do not block game logic on expensive art or on a new building model. Keep a clear path to move each venue into its own approved building later. If a food counter becomes a buyer, use the existing product/distribution/restaurant records. Staffed player businesses continue operating when Chris is off doing hobbies; closed if nobody is covering the counter. Verify actual existing clerk, crew and inventory behavior first; no parallel staffing/economy.

### 4. Source, save, testing and handoff gates

- **Source:** for any accepted imported portion, record source URL, exact immutable revision, filenames or package/version, license and required notices, original author, changes and any separately licensed dependencies/media in a third-party notice inventory. Reject missing-license code, GPL imports without explicit compatibility review, third-party art of unclear provenance, game-specific proprietary assets and existing commercial game recreations. No imported music or copyrighted broadcasts. No external service/API, account, paid runtime or real-money play. Mark candidates FOUND until verified, ACQUIRED only if actually downloaded, and INTEGRATED only after successful implementation. For assets, add exact source/license and status to ASSET_TRACKER; confirm scale, triangle count, texture, pivots, separable functional pieces and original looks. Do not pay for generation or remake assets already owned.
- **Save:** one canonical versioned game save via `game/src/farm/save.ts` and existing IndexedDB infrastructure; do not use upstream localStorage keys or a second game save. Initially persist minimal completed scores/preferences if needed, not live rigid-body state; safely restart any abandoned round after reload unless a real resume system is chosen. Migrate older saves with sensible defaults and test old/new save round-trips. No recreation requirement, forced purchases, gambling or impact on inventory. Free practice first.
- **Light checks per milestone:** pure unit tests for rule/scoring, session entry/exit/cancel, held-key reset, bounded physics behavior, collision outcomes and repeatable resets as applicable; run `npm test` and `npm run build` in `game/`. Verify one browser play loop with actual controls, then exit, walk, use a normal tool/phone and reload without losing existing save. Check near/far inactive performance and current error/report logging. If full F9/performance checks are not run, record honestly. Do not mark Chris-playtested unless Chris actually approves. Never claim an external repo has been tested/integrated just because it was researched.
- **Stop after one working milestone.** Give Chris a short update: built, reused source/revision/license, new assets (if any), checks passed/failed, unresolved issues, and where/how to find and play the result. Keep the tracker/guides synced according to repo rules; ask before committing/pushing game code. Continue when Chris's workflow allows; next candidate is darts. No broad rewrite, no 19-game dump, no new paid assets.

**Success:** Chris can drive into town, walk inside, play a fully interactive recreation activity and leave to go fishing or home, while his assigned farm/market staff continue their normal existing operations. This is a small-town life game, not a collection of disconnected webpages.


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

## The rural-life expansion: design direction

**Chris approved planning all of these activities on GitHub.** The working farm remains the foundation. Hobbies are deliberately optional and respected as recreation, not just an income grind.

> Grow the farm. Go somewhere. Do something because you want to. Come back whenever.

| Play style | What the player can do |
|---|---|
| Relax | Drive, camp, photograph wildlife, watch birds or stars, walk trails |
| Make things | Woodwork, decorate, preserve food, process dairy/honey, leather and other byproducts |
| Collect | Old cars, antiques, roadside finds, photo journal, metal-detected items |
| Earn | Farm sales, restaurant orders, deliveries, optional crafted goods and restoration |
| Automate | Hire workers and leave existing production/delivery loops running while out exploring |

No hunger/thirst/survival meter, mandatory vehicle breakdowns, compulsory daily chores, timed loss of ordinary goods or forced hobby progression. Existing bear behavior and the current save/automation rules remain unchanged. No real money for cars, cosmetics, parts, tools, hobbies or content. Free repainting. No real brands. Humor belongs in believable NPC reactions and store signs, not mandatory comedy quests.

## Proposed expansion sequence (does not override TRACKER.md)

Each row is a small vertical slice, not a commitment to build the whole category at once. Current farming/crew/market tasks remain the primary build order. The only vehicle implementation already approved is El Cajon Stage 1 as specified in PLAYER_PICKUP. Chris chooses when the subsequent slices are authorized.

| Slice | Minimum scope | Depends on | Done when Chris can play it |
|---|---|---|---|
| A — Mobility | El Cajon from Salvage Road: optimize model, open/close panels, enter/drive/park/exit, then actual cargo transfers | Existing approved Stage 1, next stages reviewed individually | Drive from Home to market, carry/load/unload one crate, park and reload without losing or duplicating it |
| B — Garage hobby | Still Runs Auto lot with one optional additional modular car, compatible hitch/rack, free repaint and a saved ownership record | A, display model inspected, price/part compatibility approved | Browse/test-drive/buy one car with game money, install/remove an accessory, repaint for free, save and find it parked |
| C — Explore | Photo journal, 3–5 discoverable viewpoints, trail hints, one ambient bird or existing wildlife species | A or existing walking routes; existing phone/map | Take a photo, discover a location, reread the journal after reload; no income required |
| D — Gather and find | One foraging spot type, one roadside collectible, one accepted shop item or recipe | Existing item/collection rules and goods catalog | Find an item, keep/sell/cook it, refill at controlled later time, never collect twice from one spot |
| E — Woodshop / home | One small workbench loop: wood -> one sellable/usable item, place one furnishing | Inventory, placement/clearance, usable room module or safe outdoor bench | Make one planter/wooden crate, move/remove it or sell once, persist ownership and placement |
| F — Weekend away | One accessible campsite, placeable tent, optional cookware, camper rack or existing trailer | Cargo and movable accessory contract; existing food/cooking rules | Pack reusable gear, drive/walk to site, set up tent, enjoy meal/fish/photo, pack up without losing gear |
| G — Farm value chains | One byproduct at a time; prioritize current bones/fat/hides, then approved dairy/wheat and proposed beekeeping/preserves | Existing sources/recipes; PRODUCT_BLOCKERS, GOODS_AND_DISTRIBUTION | Turn actual stored goods into a useful new sellable product exactly once; save/reload |
| H — Local trade | One market-to-diner delivery, then optional route expansion and distribution company | Cargo/logistics, one existing walk-in diner, Stock reservations | Accept, reserve, actually load/unload order and receive one payment; incomplete jobs may wait or cancel safely |
| I — Collecting and leisure variety | Optional barn-find restoration, antiques, detector, cycling, boating, stargazing, expanded orchard | Earlier discovery/ownership/vehicles and user-selected one activity | Each feature passes a distinct activity-specific playtest before adding the next |

Start with the smallest slice and favor reuse that removes barriers for several activities. A beautiful asset alone is not a working activity.

## Hobby and activity specifications

**Read across each row.** Items/rewards, locations and buyer names here are proposals, not live code, prices or mandatory quests. Use existing buildings/roads/trails and verified item IDs before making new assets. Mark every new implementation as planned, built awaiting playtest, or approved; do not introduce duplicate products/meshes.

### H01–H04: cars, exploration, gathering

| Activity | First playable action | Tools / visual needs | Progression / outcome |
|---|---|---|---|
| H01 Car collecting/restoration | View a used car at Still Runs Auto, test drive, buy or leave; install a compatible part | Existing El Cajon; one audited local car body; original modular parts, showroom/garage props | Add one optional restoration project and personal collection; not required to drive starter. Repair limited to chosen project cars, sell/trade with no debt; no timer. |
| H02 Photography | Open phone camera, aim at a landmark or animal, save photo | Baja photo logic and render thumbnail, existing UI/map; no new physical camera needed | Discovery journal, personal albums, optional local photo commissions/postcards, clear photos/delete function. No score needed. |
| H03 Birdwatching and wildlife journal | Observe one bird/animal safely from a trail; record sighting | Existing animals and ambient Least Concern bird shapes, photo sightings | Checklist with location/day, broad hints, not a hunting requirement. Optional binocular accessory later. |
| H04 Foraging | Collect a marked in-game berry/herb/mushroom spot | Existing crop interaction; 1–2 reuse/code plant models; basket or bag | Keep, cook or sell validated *game* items; saved refill state. No real edible mushroom-identification guide. Eventually orchard/seasonal variants. |

### H05–H08: making and outdoor trips

| Activity | First playable action | Tools / visual needs | Progression / outcome |
|---|---|---|---|
| H05 Woodworking | Buy/collect permitted wood, use existing bench to make one crate or planter | Owned logs, bench, basic tools; modular furniture reused/code shapes | Birdhouses, shelves, tables, stools; use at Home or sell at Field & Fence/market. Optional creative placement, no mandatory crafting tree. |
| H06 Home decoration | Place a single shelf/chair/planter in a usable room or outside | Existing furnished room modules and movable objects; named mounting points | Rearrange, move into storage, reclaim, freely customize eligible finishes; NPC navigation must remain clear. |
| H07 Camping / road trips | Load tent/cooler, travel to designated scenic stop, deploy and stow | Owned Least Concern tent/campfire; approved El Cajon removable camper rack; existing fishing/cooking | Relax and cook optional meals, fish, view the night sky, take pictures. No survival penalty or obligation to sleep. |
| H08 Boating/fishing excursions | Launch existing fishing boat and visit one reachable lake spot | OMD boat, trailer and fishing rod/fish; no new fish assets | Explore shores, camp, bring fish home or market; boats remain in the world with saved cargo/ownership. Optional hireable fishing worker already planned. |

### H09–H12: production and trade

| Activity | First playable action | Tools / visual needs | Progression / outcome |
|---|---|---|---|
| H09 Beekeeping | Place one hive and collect a bowl/jar of honey once ready | Original simple box hive + sparse bee visual; existing coop-style production. No complete bee system verified. | Honey -> market/recipes; wax -> candles or woodworking finish as proposed. Optional worker harvesting, no punishing swarm/disease simulation. |
| H10 Dairy | Feed/milk one cow with saved stock count | Supply Line code cow, approved milk collection and dairy-processing references; reuse props | Milk -> market, cream/butter/cheese -> dairy fridge or restaurant orders. No additional paid cow model implied. |
| H11 Orchard and preserves | Harvest one fruit or existing strawberry batch, make one jar of preserves | Existing crops first, generic jar/label; orchard model only after crop review | Jam/juice, diner/bakery buyers. Apple orchard trees and new produce remain held until selected. |
| H12 Mobile butcher and tannery | Park and deploy one approved removable workshop kit, process actual input and store output | Existing butcher/hide logistics; separate bench, covered bin, dry-work station | Choice: at-home/market processing, field handling or mobile module; exact yields and recipes approved separately. No graphic cutting or real-life how-to. Transport/storage must conserve inventory. |

### H13–H17: collecting, leisure, distribution

| Activity | First playable action | Tools / visual needs | Progression / outcome |
|---|---|---|---|
| H13 Antiques and roadside finds | Visit a marked accessible roadside find or opt-in barn sale | Existing loot/refill/discovery logic; original or licensed spare objects | Display collectibles, refurbish or sell; confirm property permissions, no stealing. Reuse one shop counter before opening a new building. |
| H14 Metal detecting | Sweep an abstract detection zone, recover one collectible | Simple code detector prop, quiet beep/haptic equivalent, cached spot IDs; new detector interaction | Old coins, tokens, small scrap (fictional items), journal or sell. No real excavation instructions. |
| H15 Cycling / trail walking | Follow one marked path to a scenic viewpoint | Walker, map/discovery; generic bicycle candidate not yet approved for import | Scenic route log, no speed competition or required distance. Optional bike rack only after bike geometry is verified. |
| H16 Stargazing | Open a night-view journal from a campsite or overlook | Existing sky/day-night, simple view markers; optional telescope later | Descriptive discoveries, optional photo album; no precise astronomical simulation needed. |
| H17 Local deliveries / farmers' market routes | Select one restaurant order, reserve stock, load goods, drive and unload | Existing player vehicle/cargo, crates, route board and one receiving counter | Recurring buyers, expanded routes and optional driver. Preserve actual supply; never duplicate goods or payment. Follow GOODS_AND_DISTRIBUTION. |

H09–H12 tie directly to production-chain dependencies. Make manual hobby gear reusable when a hired worker can later take over a repeatable farm task. Do not turn personal collecting, camping or photos into mandatory automated jobs.

## A world that connects the hobbies

| Existing/approved place | Proposed shared purpose | Avoid |
|---|---|---|
| Home farm / garage | Park/store owned vehicles, craft, deploy/pack hobby kits, display furniture | Another home building or duplicate farm market |
| Back Forty Farm Market / Miller's Corner Market | Retail and existing farm/market schedules; receipt for hobby products only if configured buyer accepts them | Inventing competing market inventories |
| Still Runs Auto | Used cars, parts, accessory counter, garage, free paint, optional trade-ins; same approved name/sign | Separate dealership, mandated repairs, real purchases |
| Field & Fence Supply | Wood/bench supplies, bee gear, gardening supplies, optional outdoor equipment counter | New shop until existing store can serve these items |
| Existing woods, trails, lakes and fishing area | Defined safe/legal camp spots, scenic viewpoints, observation and discoveries | Procedurally filling every acre with pickups or markers |
| Existing diner/buyers (when available) | Natural reason for crop, preserves, dairy, meat and fish deliveries | New menus with unavailable ingredients, forced schedules |
| Optional used-goods / outdoor shop counter | Antiques, camping equipment, detector accessories; expand only if demand justifies | Additional full buildings/paid models before content works |

### Optional NPC interactions

Existing cast names and behaviors stay canonical in NPC_ROSTER; no new NPC required for the MVP. Give hobby locations a few dry, affectionate lines or tip requests, never forced quests. Examples for review: a dealer notes an old car “starts most days”; a shop worker asks whether the player is buying wood or accidentally acquiring a shed; a birdwatcher recommends a quiet overlook. No borrowed character/dialogue. NPCs may wander, drive and react while the player relaxes; avoid infinite scripted pressure.

## Player progression and economy

- Own one usable El Cajon; optional earned-money shopping for another car, rack or camper module. No monetization and no required car upgrade.
- Keep one wallet, inventory and supply ledger; gear exists physically or in a documented storage slot. Parked vehicles remain locatable. Carry capacity and attachment compatibility are validated by measured dimensions, not arbitrary infinite stacks.
- Discovery journal can progress with **no income**. A quiet walk, scenic photo, picnic, birdsong or campsite can be satisfying on its own.
- Saleable hobbies have a buyer and reason for an input/output; personal activities do not require invented currencies. Prices and exact unlock costs remain proposals in STORE_PRICES or GOODS_AND_DISTRIBUTION; Chris reviews balance.
- Restoring, cooking, decorating, farming and selling can be stopped mid-task. No expiration on ordinary jobs or permanent loss from waiting (retain existing explicit bear behavior).
- For shop/accessory ownership, a transaction is atomic: cash minus approved game price exactly once; one unique owned item/vehicle; fitted parts move out of storage; detached parts return to storage; reject swaps when capacity or compatibility fails without deleting items.

## Implementation and playtest contract

Before a hobby is eligible to build: select one slice with Chris, check the registry/credits, inspect actual reusable source and model, define inputs/outputs and persistence, and make the smallest playable loop. Every item or prop is movable/attachable only where functionality requires; static details may remain batched. Keep textures ≤1K and vehicle ordinary LOD around ≤15k triangles (or explicitly review measured LOD), never raw heavy imports. No unnecessary dependencies, Meshy or external paid generation.

| Test | Required result |
|---|---|
| Persistence | Relevant gear, photos/discoveries, ownership, planted/placed things and stock survive reload; old saves migrate without losing them |
| Conservation | Transfers, recipes, finds and sale/delivery payouts consume/credit exactly once; failed and canceled actions restore their reservations |
| Relaxation | No new mandatory survival, clock-pressure, vehicle breakdown or repetitive chores; the player can stop and return |
| Input & environment | First-person controls consistent; nearby interactions clearly prompted, parked vehicle/accessories and room geometry actually usable |
| Performance and source | Verify exact license/credit, inspect triangle count, pivots, mount sockets/collision, build and relevant tests; compare F9 and user playtest |
| Approval | Record planned vs built vs Chris-playtested; only mark complete after his in-game approval |

**What to do next:** stick to current tracker priorities. When the vehicle task starts, use the El Cajon source and Baja existing instance adapter first. After the car/actual cargo proof, review one optional hobby slice; the top choices are garage, photo journal and foraging. This is a roadmap, not an instruction to build 17 features immediately. New asset decisions remain governed by ASSET_TRACKER, with no paid Meshy task unless Chris selects the specific scope and budget.

## Read before implementation

- [PLAYER_PICKUP.md](PLAYER_PICKUP.md) — current approved vehicle plan and El Cajon.
- [ASSET_TRACKER.md](ASSET_TRACKER.md) — source availability and artist approvals, no duplicates.
- [PRODUCT_BLOCKERS.md](PRODUCT_BLOCKERS.md) — byproduct systems still ahead of optional cosmetic models.
- [STORE_PRICES.md](STORE_PRICES.md) — existing proposed store prices; no changes to those prices in this handoff.
- [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md) — current and planned products/buyers.
- [TRACKER.md](../TRACKER.md) — unchanged build order. Chris decides which expansion is built.
 
Source files and assets were inspected in local checkouts: Salvage Road `18193a4`, Project Baja `2b138dd`, Least Concern `f1d23b3`, Supply Line `df65272`, OMD `c298f54` locally, and local threejs-worldgen `625146f`. Tests were not run and no game behavior was changed. Confirm each reused asset's source/licensing and preserve notices before publishing.

## Outside-the-box reuse: town life and non-farming apps (Dec 28, 2026)

**PROPOSED — Chris review only.** These are additional opportunities, not new build authorizations or changes to the current 17-hobby roadmap. Reuse first-party logic and design patterns, not entire applications, external service integrations, third-party media or unverified guest content. The point is to give the player a life outside work, not another daily checklist.

| Candidate | What already exists in the source | What it could become in Open Most Days |
|---|---|---|
| Back in the Day | `src/scene/Seats.tsx`, `SeatedFocus.tsx`, `TV.tsx`, `Remote.tsx`, `GameScreen.tsx`, `RecordPlayer.tsx` and `docs/01-feature-map.md` | Sit on a porch, bench, diner stool or dock; watch a fictional local TV program; operate a radio or computer in the farmhouse/bunkhouse. Adapt seat/camera and interaction patterns to OMD's existing Three.js controller. |
| Artcade / Ourcade | `games/registry.js`, house-game implementations under `games/solitaire`, `games/mahjong`, and `games/sketchpad` | Optional cards, puzzles and drawing on an in-world computer or community-center table. A player could design a postcard or display a sketch. Audit ownership/dependencies; no guest games by default. |
| CookbookVerse (cbv) | `src/lib/pantry-match.ts`, `src/lib/ingredients.ts`, ingredient/fridge and grocery checklist UI | "What can I cook with what I have?" recipe suggestions from actual game inventory, recipe cards, a diner specials board. Extend the existing cooking system; use only canonical ingredients and recipes, one inventory ledger. |
| WX / Weather98 | WX forecast and weather-detail components in `src/components` and `src/utils/weather.ts`; Weather98 weather/map views | Improve the existing in-game phone weather app; fictional county weather report on radio or a farmhouse terminal. Use the game's clock and simulated weather, not real weather, location, or APIs. |
| Peace | `docs/FEATURE_MAP.md`, `src/catalog.js`, `src/fabrication.js`, `src/main.js`, `src/saves.js`: snapping, placement preview and rotation | Build a dock, fence, porch, raised bed, display shelf, picnic spot or greenhouse add-on from small modular pieces. Reuse placement/undo ideas, not the entire builder or its asset palette. |
| Wandr / WanderLog | Wandr `docs/02-feature-map.md`, `app/MapView.tsx`; WanderLog `components/blocks/PhotoBlock.tsx`, `MapBlock.tsx` and product overview | A local visitor guide, scenic stops, captioned photo album, home photo frames, custom postcards and seasonal scrapbook. Extend OMD's map/photo journal; hidden discoveries stay hidden until found. No real accounts, map service or GPS. |
| Gridlock | README documents grid placement, adjacency checks and undo | Optional town beautification: contribute a bench, garden or picnic table and actually see neighbors use it. Use lightweight placement validation, not a second city-management game. |
| Ruckus Live | `web/README.md` and game/content handoffs describe party-game rounds and a shared screen | County fair, casual trivia, garden/photography exhibitions, community game nights. Start with original local-only activities; no multiplayer services, imported questions or mandatory prizes. Inspect round code before reuse. |
| FieldKit | README describes operations PWA; document view in `components/documents/DocumentView.tsx` | Farm office computer for manifests, receipts, employee schedules and restaurant orders. A design/workflow reference for the same existing jobs, inventory and distribution records; no separate economy, cloud accounts or real work data. |
| Castle Builder | `docs/feature-map.md`, `src/flycam.js`, `src/world.js`, `src/save.js` | Review camera framing and save patterns for scenic game photos; photo effects must not change actual world weather or gameplay state. This is an extension of the existing planned photography hobby, not another hobby system. |

### Original small-town layer (new ideas, not existing source features)

- **The Open Most Days Gazette:** a fictional weekly paper with weather, odd classified ads, farm reports, NPC gossip and event notices. Occasional subtle clues about the garage conspiracy character; no explicit location spoilers. Generate from existing in-game events and authored text, not a news feed or external AI.
- **A real social calendar:** a seasonal county fair, community-center game night, roadside coffee, porch visits, and local gatherings. Attend, leave or ignore freely; NPCs follow their ordinary schedules and no essential unlock is gated by attendance.
- **Mail and keepsakes:** a physical mailbox with original notes from residents, optional local delivery errands, a photo/recipe album and a shelf for discoveries. Reuse existing delivery and journal data rather than adding another currency or inventory.

### Suggested first experiments (after current blockers; not authorized)

1. **Sit and settle:** one usable porch chair with camera transition and look-around, then reuse the same interaction on benches, docks and diner seats. One small interior with a fictional local TV/weather screen is enough for the next test.
2. **Kitchen helper:** surface pantry-matched recipes using existing item IDs, quantities and cooking rules; a suggestion is not a craft transaction.
3. **Gazette and community life:** one bulletin board or newspaper, a handful of original recurring lines and one optional gathering. Existing shops and NPCs suffice.
4. **A playable evening:** one first-party puzzle or sketchpad at an existing computer; release input correctly on exit and persist only game-local progress.

### Guardrails and source status

- Local inspection snapshots: Back in the Day `859d408`; Artcade `cc221c7`; CookbookVerse `e24ab43`; WX `3a63cf4`; Peace `ec149ae`; Wandr `8779b4f`; WanderLog `40ad958`; Gridlock `1a4687a`; Ruckus Live `b173d76`; FieldKit `412a507`; Castle Builder `8901948`. Weather98 was inspected locally, no Git revision verified. Some candidates are documentation/design references rather than proven drop-in code; confirm behavior, dependencies and ownership at integration.
- Keep everything local to the fictional game world: no real APIs, accounts, locations, private data or imported copyrighted broadcasts, recordings, logos or questions. Use original or individually verified licensed content; preserve required notices.
- One game clock, inventory, economy, map and save. No copied app running a parallel simulation. Suspend movement/gameplay controls during seated screens/mini-games and restore them reliably on exit.
- These are reuse candidates, not new GLBs, not Meshy orders, and not live features. Track new props through ASSET_TRACKER before creating anything. No code changed or tested during this audit; current priorities and approvals remain unchanged.

## Open Most Days — why the name works (Dec 28, 2026)

**Chris approved the direction:** this is a relaxed first-person rural-life sandbox, not a farming simulator. The farm and businesses support a life, not the other way around. The player can spend a whole day bowling, restoring a car, exploring, fishing, or sitting on a porch while hired staff handle work. Chris also approved the outside-the-box reuse direction and asked for a bar with pool/darts, arcade, mini golf, bowling and similar recreational activities. This is design/planning approval; it does not authorize implementation, a new build order, or paid assets.

### Staffing is the meaning behind the title

- A player-operated shop can open when the player chooses to work it, or when an assigned employee is present and working. If nobody is covering the counter, the shop is closed; reflect actual coverage on its open/closed sign, map and phone status.
- A farmhand completes only the farm tasks they are assigned and equipped to do. Unstaffed manual tasks wait for the player; normal passive world systems continue under existing rules. Paid sales and production must reflect actual available stock and work, never phantom inventory.
- Other NPC-owned places follow their own staffing/schedules, independently of the player's farm. Staff roles, wages and precise shift rules need Chris review; use existing employee and inventory records instead of inventing a second economy.
- The player is free to close for the day, choose a shorter workday, or delegate. No attendance penalty, mandatory recreation, login streak or artificial urgency. Preserve save state and existing crop/product behavior.
- Where customer sales are simulated, use the same stock reservations and exact-once payouts as manual sales. Make staff coverage, actual work and business availability legible in the existing phone/dashboard.
- **Design test:** can Chris take the entire day off and enjoy town while a staffed farm/market operates? With no coverage, does the player's market close cleanly and reopen when somebody returns? Neither case should secretly duplicate items or require the player to grind.

### Proposed recreation district — names, layouts and exact venue scope await Chris's approval

These venues are original concepts in the worn, realistic Midwest look. Start with small rooms/low-cost procedural props and existing NPCs, not full independent game engines. They can use existing buildings or share a location before investing in standalone buildings.

| Venue / working name (proposed only) | First playable activity | Later optional activities |
|---|---|---|
| **The Last Stop** — neighborhood tavern & grill | One playable pool table (practice, then simple NPC opponent); social NPCs, seating | Darts, shuffleboard, jukebox with original or licensed audio, trivia, food orders |
| **Quarter Past** — small-town arcade | One working cabinet with an audited first-party Artcade game; free practice | Additional original arcade/puzzle games, local high scores, pinball, skee-ball |
| **Back Nine** — roadside mini golf | Three short original holes, shared ball/aim/putting interaction | Expand to nine when fun; NPC games, playful farm-themed obstacles |
| **Almost Spare** — old-school bowling alley | One playable lane, simple aim/power and ordinary ten-pin scoring | A few lanes, bowling with NPCs, friendly league nights and snack bar |
| **County fair / community hall** | Open gathering space, picnic seating and portable games | Cornhole, horseshoes, trivia night, produce displays, photo exhibits, car meets, fishing derby |
| **County park / quiet recreation** | Benches, walking trail and lookout | Disc golf, birdwatching, camping and picnic games; connect existing hobby roadmap instead of duplicating it |

Additional low-cost candidates: chess/checkers, cards, dominoes, tabletop foosball, ring toss, badminton and an optional driving range. These are proposed, not approved individual build tasks or asset orders.

### Reusable systems (verify before porting)

| Shared system | Reuse route / first proof |
|---|---|
| Interact, sit, look, enter/exit screen | Back in the Day seat/TV/remote systems; adapt into OMD first-person interactions and restore movement on exit |
| Arcade cabinet UI and games | Artcade registry plus audited first-party games, e.g. Solitaire/Mahjong. No guest game or third-party assets without license verification. |
| Round/session/score state | Ruckus Live design and round flow; inspect actual code before moving it. Simple local play first; optional friendly NPC opponents later. |
| Rolling ball, collision and aim | Inspect OMD's existing collision and physics abstractions first; independent small recreation tests for pool, mini golf, bowling, skee-ball. No verified ready-made billiards, bowling, or golf implementation in the inspected Artcade registry. Don't assume vehicle physics solves ball physics. |
| Throw/aim/power | Small original skill mechanic for darts, cornhole and horseshoes; avoid requirements for complex equipment or full-body player animation. |
| Schedules and gatherings | Existing OMD NPC schedules, map/phone and social calendar/Gazette proposal; venue presence, conversation, and coverage independent of the player's routine. |
| Business supply | Optional tavern/alley grill/snack counter buys real crops, dairy, eggs, meat or prepared goods through the existing distribution/buyer ledger. Recreational venues need not be player-owned. A later ownership/staffing expansion requires separate approval. |

### Build order proposal (after current tracker priorities; choose one with Chris)

1. Shared seating and an existing bar/diner/community room: make somewhere to relax.
2. **Pool + darts** in one small venue, shared aim input and score session. No forced quests or wagering.
3. **Arcade:** one first-party working cabinet. Reuse original game code, no separate account, no real-money play.
4. **Mini golf:** three-hole prototype sharing simple ball behavior.
5. **Bowling:** one lane, pins, resets and scoring; optimize before adding lanes.
6. Add casual NPC opponents and gatherings; expand only based on playtest. If a future food counter becomes an actual buyer, connect it to the existing distribution system and verify item conservation.

### Acceptance and asset rules

- Play free or optionally use small fictional in-game fees only after balance approval. No real-money revenue, gambling, premium currencies or progression gates for recreation.
- Player can enter, play, pause/leave and resume normal world controls. Games have clean resets, readable scores, local save where appropriate and no world-state corruption.
- Reuse existing procedural assets and source/license-verified free items before creating new art. Keep interactive balls, cues, pins, cabinets, removable props and doors separately addressable. Do not submit anything to Meshy until Chris approves the specific visual, scope and cost.
- NPCs can have relatable original one-liners, friendly rivalries and harmless quirks. Examples for review: "That table leans. That's my official statement." / "I used to bowl a 200. Don't ask which year." Keep comedy light, no borrowed game characters or lines.
- Venue names, mockups, ownership rules, physical dimensions, scores/physics balance, exact fees and new store inventories are pending review. No new code, GLB or paid generation in this handoff.

## Free/open-source recreation shortlist (Dec 28, 2026)

**FOUND — research candidates, not imported or build-approved.** Repository landing pages, exposed license files/metadata and upstream asset pages were checked. No repo was cloned, executed, security-tested or integrated. Use owner-controlled source first where equivalent; otherwise prefer permissive code (MIT/BSD/Apache-2.0) and CC0 assets. Preserve notices. A public repo is not automatically licensed, and the repo's code license does not necessarily cover bundled art, music, brand names, fonts, third-party code or models.

### Gameplay code

| Activity | Upstream repository | Published license | Integration assessment |
|---|---|---|---|
| 3D pool | [Sk4rKr0w/8ball-threejs-game](https://github.com/Sk4rKr0w/8ball-threejs-game) | MIT | **First-choice candidate.** Three.js, cue, collisions/friction, 8-ball rules. Extract generic physics/rules; adapt OMD controls, build its own table; separate model/texture audit. |
| Pool fallback | [henshmi/Classic-Pool-Game](https://github.com/henshmi/Classic-Pool-Game) | MIT | Canvas, pool physics and AI; reference for NPC aiming. No need to port renderer. |
| Darts | [raulr/darts](https://github.com/raulr/darts) | MIT | Working Pixi.js HTML5 dart game per README; adapt aiming/score logic, reimplement world interaction and board visuals. |
| Darts scoring | [bogwro/darts-scorer-core](https://github.com/bogwro/darts-scorer-core) | MIT | JS scoring module; review legacy dependency versions and tests, avoid UI/framework import. |
| Bowling | [freegamestore-online/bowling](https://github.com/freegamestore-online/bowling) | MIT | Browser 3D bowling using Babylon.js, ten-frame score reported by [upstream demo](https://freegamestore.online/games/bowling). Extract/adapt rules and ball/pin logic, not Babylon or host services. Verify actual physics implementation. |
| Bowling scoreboard | [tphummel/node-bowling](https://github.com/tphummel/node-bowling) | MIT | Dependency-free scorekeeping according to README, supports incomplete games; test strikes/spares and tenth frame. No ball/pin physics. |
| Mini golf | [freegamestore-online/minigolf](https://github.com/freegamestore-online/minigolf) | MIT | Browser putting game with hazards and moving obstacles, exact render/physics architecture needs inspection. Use aim/power/stroke logic if suitable, not its courses or daily challenge scheme. |
| Mini golf physics/reference | [mgerdes/Open-Golf](https://github.com/mgerdes/Open-Golf) | MIT | C-based 3D minigolf with collision/response and level editing, browser build available. Reference or translate small generic routines, not a second renderer/engine. |
| Pinball | [pemmyz/js_flipper](https://github.com/pemmyz/js_flipper) | MIT | Plain Canvas ball, flipper, bumper and plunger game. Adapt onto an original cabinet/table layout; no imported music or branded art. |
| Foosball | [pea1bee/football-game](https://github.com/pea1bee/football-game) | MIT | Vanilla JS Canvas table soccer; adapt control/scoring concepts into 3D table. Verify fork/asset provenance. |
| Roll-and-score arcade game | [lightlessdays/Skeeball-VR](https://github.com/lightlessdays/Skeeball-VR) | MIT | Unity/C# reference only, not direct browser port. Build original ramp, rings and scoring using OMD ball physics, avoid branded names/logos. |
| Chess | [jhlywa/chess.js](https://github.com/jhlywa/chess.js) | BSD-2-Clause | TypeScript move validation and state; does not include AI. Use own board and simple optional NPC opponent. |
| Checkers | [kingdomStack/Simple-Checkers-Game](https://github.com/kingdomStack/Simple-Checkers-Game) | MIT (README) | Vanilla JS rules and human/AI play; verify license file, rule variant and source provenance before adopting. |
| Dominoes | [ppyne/dominoes](https://github.com/ppyne/dominoes) | BSD-3-Clause | Double-six, computer opponent described by README; separate rules from presentation. |
| Arcade library | [techsocialnetwork/tsn-arcade](https://github.com/techsocialnetwork/tsn-arcade) | MIT (README) | Small client-side games; consider generic snake, tile-number puzzle and original paddle/brick game logic only, with individual provenance review. Artcade house games preferred. No copying protected classics' sprites, names, soundtracks, layouts or other recognizable content. |
| Arcade research library | [prateek121/90s-games](https://github.com/prateek121/90s-games) | MIT | 114 small Canvas games claimed by README. Source catalogue only; many entries recreate protected commercial games, so use only genuinely original/generic permitted code and replace all presentation. No bulk import. |
| Trivia | [dmcslab/BrainZap](https://github.com/dmcslab/BrainZap) | MIT | Local offline quiz structure reference; write OMD's own questions instead of copying bundled content; prefer existing Ruckus Live round patterns. |
| Shared turn-based library, optional | [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io) | MIT | State/turn handling and bots. Probably overkill for local board games; don't add networking/server dependency. |
| Shared 3D physics, optional | [pmndrs/cannon-es](https://github.com/pmndrs/cannon-es) | MIT | Lightweight JS rigid-body library; only consider if existing OMD physics is insufficient. Pool, bowling, golf, ramp-ball, shuffleboard, horseshoes and cornhole could share one bounded physics abstraction/aim control. |

### Free 3D asset candidates (visual review first)

| Upstream asset | Published license | Use |
|---|---|---|
| [Kenney Minigolf Kit](https://kenney-assets.itch.io/minigolf-kit) | CC0-1.0 | 120+ models per publisher, optimized color map. Original course arrangement; inspect scale, format, collision and fit with realistic worn Midwest look; retexture as needed. |
| [Kenney Mini Arcade](https://kenney-assets.itch.io/mini-arcade) | CC0-1.0 | 20 models per publisher in OBJ/FBX/glTF. Use cabinet geometry as placeholder or adapt to OMD aesthetic, don't duplicate owned props. |
| [Deplorable Mountaineer Bowling Ball and Pins](https://deplorablemountaineer.itch.io/bowling-ball-and-pins) | CC0 indicated by publisher's CC0 tag; confirm included license text before import | Blender/FBX separate pin and ball models; choose low-poly version, export GLB, map rigid-body collider and independently inspect count/pivots. |
| [Poly by Google bowling pin on Poly Pizza](https://poly.pizza/m/92eI1h_UJpU) | Creative Commons Attribution (listing; verify exact version and attribution) | Alternate single pin OBJ/glTF, not automatically preferred over CC0 or Procedural. |

### Hold / gaps and reuse plan

- [Putt Quest](https://github.com/leonvanzyl/3d-golf-sonnet) and [Golf 9](https://github.com/jasanbornn/golfgame) look relevant (Three.js); **no repository-wide license was visible in checked file lists.** Do not copy code/assets without explicit permission.
- [Tailuge Billiards](https://github.com/tailuge/billiards) and [iliagrigorevdev/bowling](https://github.com/iliagrigorevdev/bowling) are GPL-3.0 projects, not selected for direct inclusion. Free of charge is different from unrestricted redistribution; choose permissive candidates instead unless Chris explicitly reviews compatibility and requirements.
- No suitably licensed, verified drop-in browser repos selected for cornhole, horseshoes, shuffleboard, disc golf or ring toss. These are small original implementations using the same aim/power/release, flight or rolling-ball physics and scoring system. Fair/exhibitions, fishing tournaments, gardening contests and photography can reuse the existing OMD activities, photo journal, and NPC scheduling; Ruckus Live for event rounds. No second game engine.
- Start with pool plus darts, then a single original arcade cabinet, then one mini golf hole and one bowling lane; each needs Chris's playtest. Current build order unchanged.
- **Before reuse:** record repo URL, exact revision and files, all licenses/credits in a third-party notice inventory; audit dependencies, all media, required attribution and modifications; isolate and test; use OMD scene, time, inputs, inventory and save. Register any approved asset in ASSET_TRACKER (source and status) rather than regenerate. Treat each as FOUND, not acquired, integrated, live or approved. No model generation or spending.

## Real phone companion app

Chris requested a real-phone companion while the PC game runs: one live map and NPC assignments remotely, with no direct character/world actions. See [COMPANION_APP.md](COMPANION_APP.md) for the separate architecture, Ruckus reuse, scope, security, connectivity limits and phased Claude handoff. This is not a recreation mini-game, additional simulation or change in current build order.

## Dec 28 — unified tablet controls and companion interoperability

Chris wants the full first-person game playable on PC, supported tablets and capable phones, by **touch, keyboard + mouse, or physical controller**. Touch uses left thumb movement/steering, right camera swipe and an original context-sensitive four-face-button cluster. Full game requires actual hardware and browser testing, not desktop emulation. See [MOBILE_GAME.md](MOBILE_GAME.md). Every pool/darts/arcade/golf/bowling and later recreation milestone should consume the same shared input/session actions for all supported modes; never require a mouse/keyboard or controller for core gameplay. The [COMPANION_APP.md](COMPANION_APP.md) remains a separate NPC-management interface with the gesture-controlled offline 3D map, no simulated stale economy and no direct player gameplay. Claude should fit these related workstreams into existing priorities, one tested milestone at a time. No blanket implementation/paid services/models or new build order from this documentation.
