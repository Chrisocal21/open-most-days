# Open Most Days — Asset Registry & Design Handoff

**Updated:** December 27, 2026
**Purpose:** One living index of everything we have mocked up, made, borrowed, found or parked. Check it before requesting any new art, model, animation or asset search. This is not a replacement for [MASTER.md](../MASTER.md) or [CREDITS.md](../CREDITS.md).

## Rules

- **Meshy only for the must-haves** on the short list in [CHATGPT_GUIDE.md](CHATGPT_GUIDE.md) (Chris, Dec 27). Notes further down that say "no Meshy" still hold for everything not on that list. Existing Meshy creations are reusable; look in Chris's existing games and local `assets-library/` first, then the approved free sources in `PARTS_LIST.md`.
- **Approval gate (Chris, Dec 27):** approving a visual mockup means approved art only. It is not authorization to spend Meshy credits, submit a generation, rig, animate, or import a model. Chris explicitly chooses which approved assets are officially made, one at a time. All outstanding approvals remain on hold unless he later authorizes that exact asset and scope. The earlier female worker model/animation authorization is superseded by the current mockup-only direction; no work was submitted and no credits were spent.
- **Modular assets (Chris, Dec 27):** all functional, movable, removable, harvestable, replaceable or customizable parts must be separate named meshes/nodes or independent GLBs, including cargo, tools, furniture, doors, lids, wheels, tailgates, racks, machine attachments and product containers. Give moving parts correct hinge/axle pivots, parts stable names, and attachments named `spot_...` sockets. Keep paint/material slots separate where recoloring is supported. Building and vehicle shells must have actual open cavities and walkable/usable spaces where required, not just painted openings. Never permanently fuse optional props into the base asset. Static detail such as bolts, grain, wear and trim may be baked/merged; this is not a promise of full disassembly of every object. Inspect each delivered GLB for actual separability, geometry, dimensions, licensing and triangle/texture budget before declaring it usable. A single combined mesh is a raw source, not proof that parts work. See [vehicle contract](../vehicles/README.md). No new generation from this rule alone.
- One canonical record per asset or asset family. Add variations and replacement history to that record, not a duplicate entry.
- **Mockup** is visual direction, not an implemented feature. **In repo** means a file or implementation was observed, not that Chris play-tested it. **Existing** means reusable material exists outside the current public build. **Found** means a candidate was identified but not necessarily imported. **Blocked** means provenance, license, import or review is missing.
- Record asset filename/path, origin/author, license, status, Chris's approval, and next action. Never infer a license from a download or a paid account. Public files must meet the rules in `RULES.md`; put source and license in CREDITS and licenses when actually imported.
- Leave working assets alone unless Chris requests a change. No real brands. Before any replacement, search the current repo, local library, assets from Chris's other games, and this list.
- Do not tick gameplay tasks as complete until Chris plays and approves them. Code, build/tests, and performance checks remain the implementation team's responsibility.

## 1. Approved art and mockups

| Canonical asset | Appearance / reference | Location and state | Next action |
|---|---|---|---|
| Title, logo, farm look | Worn, realistic Midwest; original logo directions and title-screen art | Root `open-most-days-*.png` mockups and previews are already in the repo; current title image recorded in `TASKS.md` | Reuse; no new branding work unless requested |
| Farmhand 01 | Navy worn cap and work jeans, cream/barn-red/navy rolled flannel, boots, gloves tucked into back pocket | Original approved concept: **Modern Midwest farmhand turnaround.png**; Meshy model already in repo | Keep the existing character |
| Tractor 01 | Mid-sized sage-green utility tractor, cream rims; no brand, freely customizable paint | Approved original Meshy reference and existing GLB; see machinery below | Reuse tractor; no manual-driving systems |
| Cultivator 01 | Approx. 3 m wide, sage frame, steel tines and leveling roller | Approved original Meshy reference and completed export; see machinery below | Check existing plow attachment before adding another tool |
| Chicken coop yard | **APPROVED by Chris.** Keep the exact in-game weathered coop; wood-post/wire fence, gate, hanging galvanized feeder, waterer, three nest boxes, five hens | Approved screenshot-based concept: **Rustic Coop with Morning Chicken Run.png**. The earlier **Rustic Midwestern Chicken Coop Yard.png** was a general reference, superseded by the screenshot-based design. The final image is in the working art library, not yet committed to this public repo. | Implement only the yard using existing/free parts; no replacement coop |
| Bear suit | Proposed fur-clothing direction; no separate new model requested | Existing fur-clothing system and bear suit are recorded in `TASKS.md` | Keep existing; Chris reviews behavior and appearance |
| Female worker 01 (Tess / Mae) | **Visual approved by Chris.** One reusable adult woman with tan canvas jacket, cream shirt, jeans, work boots, empty hands and clear A-pose | **Midwest Farm Worker Character Reference.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — no Meshy or animation authorized under current workflow.** Reference upload failed before any create; 0 credits spent. |
| Brown trout (M2) | **Visual approved by Chris.** Whole fish, olive-gold back, dark and red spots, straight side profile | **Brown Trout Side Profile.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — awaiting explicit official model approval.** Target about 2,000 triangles, embedded texture GLB; no rig. |
| Largemouth bass (M3) | **Visual approved by Chris.** Whole fish, olive-green profile, dark lateral stripe | **Largemouth Bass Side Profile.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — awaiting explicit official model approval.** Target about 2,000 triangles, embedded texture GLB; no rig. |
| Channel catfish (M4) | **Visual approved by Chris.** Whole fish, gray-blue body, whiskers, forked tail | **Realistic channel catfish side profile.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — awaiting explicit official model approval.** Target about 2,000 triangles, embedded texture GLB; no rig. |
| Field & Fence Supply sign | **Visual approved by Chris.** Dark green hand-painted lettering, weathered cream wood and red trim | **Weathered Field & Fence Supply Sign.png**, ChatGPT ImageGen, Dec 27; original 2D reference | Approved sign art only; verify final texture size, use existing game sign geometry. No Meshy. |
| Still Runs Auto sign | **Visual approved by Chris.** Faded navy lettering, weathered cream wood and barn-red border | **Weathered Still Runs Auto dealership sign.png**, ChatGPT ImageGen, Dec 27; original 2D reference | Approved sign art only; verify final texture size, use existing game sign geometry. No Meshy. |
| Dairy cow | **Visual approved by Chris.** Black-and-white Holstein, realistic, calm standing side profile | **Calm Holstein Cow Side Profile.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — no Meshy.** Inspect existing Supply Line cow first; no new model or rig made. |
| Milk collection / milking stall kit | **Visual approved by Chris; no official Meshy authorization.** Open timber stall with separate hinged gate, galvanized pail/handle, lidded milk transport can, low stool and open feed trough. | **Midwest Farm Milking Asset Sheet.png**, original ChatGPT ImageGen, Dec 27, Library ID `libfile_8eec002f8bdc81918faade15b9a072bc`. No GLBs. | **HOLD — no Meshy.** Reuse existing fence/gate, bucket and trough geometry first. No Meshy task or spend approved. Keep the gate, handle and lid separate; all props removable. |
| Dairy processing equipment kit | **Visual approved by Chris; Meshy explicitly held for later.** Compact cream separator, navy/red hand-crank butter churn and wood/steel cheese press. Separate bowls, lids, cranks, mold and pressing plate; no finished products included. | **Midwest dairy processing trio.png**, original ChatGPT ImageGen, Dec 27, Library ID `libfile_c6f53e5408988191a72bd85001cee84a`; no GLBs. | **HOLD — no Meshy.** Existing/free/code geometry first; no Meshy order or budget authorized. Use for the proposed dairy chain only after cow/milk rules. |
| Wheat growth set | **Visual approved by Chris.** Young, half-grown and ripe golden wheat, plus harvested sheaf | **Wheat from sprout to bundled sheaf.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — no Meshy.** Intended separate low-detail plant stages; reuse or code first. |
| Processing equipment kit | **Visual approved by Chris.** Worn grain mill, separate bone grinder, rendering kettle and leather workbench with vat | **Four Compact Farm Processing Workstations.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — no Meshy.** Separate stations, reusable geometry and existing props first; no GLBs made. |
| Product and packaging kit | **Visual approved by Chris.** Generic sack, tallow jar, soap bar, leather roll, milk bottle, cheese, butter and bread | **Eight rustic farm-market props.png**, original ChatGPT ImageGen, Dec 27; mockup only | **HOLD — no Meshy.** Reusable sack/jar/blocks and material variants first; no GLBs made. |
| Farmhand bunkhouse 01 | **Canonical exterior reference confirmed by Chris, Dec 27.** Two stories, four private units per floor (eight total), worn cream horizontal siding, navy and cream doors/trim, barn-red corrugated gable roof, continuous wood porches on both floors, external right-side stair and upper railing. | Earlier **Weathered Midwest Eight-Unit Farm Bunkhouse.png**; Chris re-supplied the matching two-story visual as **image(20261228-031101).webp**. The later one-story eight-door sketch is superseded, not a second building. **Approved companion references (Dec 27):** **Open-door eight-unit farm bunkhouse.png** (front); **Mirrored cream bunkhouse with left staircase.png** (corrected rear; the first rear view is superseded); **Two-story eight-unit bunkhouse cutaway.png** (interior layout, not an exterior generation input). | Preserve this exterior. Design hollow rooms, separate operable doors, walkable porch/stairs and NPC navigation; use modular geometry/reuse existing furnishings. **MESHY CREATED / RAW ONLY — NOT GAME-READY.** Task `01a2bab7-350c-71d1-8d68-c2f265d7dbbe`, 30 credits, private license reported, Meshy 7.5 standard and 2K texture. Local project input: `assets-library/incoming/omd-bunkhouse-raw-meshy-20261227.glb` (185,999,340 bytes; 5,897,528 triangles; one mesh/primitive, three embedded images; dimensions measured 13.601 × 6.5 × 7.156 m, bottom at 0). Exterior generated, independent doors not present as separate meshes and hollow rooms not verified. Optimize/rebuild hollow walkable shell and separate eight doors before integration; do not import raw model or generate duplicate. No paid retries. |
| Player pickup V01-P | **Visual approved by Chris.** Worn original navy/cream midsize extended-cab 1980s–90s-style 4x4, low easy entry, open usable cargo bed, tailgate, separate vendor-neutral cargo props. | **Dusty Navy Workhorse Pickup Concept.png**, original ChatGPT ImageGen, Dec 27, Library ID `libfile_9b17746b9f7c8191894dfb106590b4eb`; approved mockup. **Dusty Two-Tone Pickup with Open Bed.png**, original ImageGen companion view, Library ID `libfile_1a7206645b9881919a23fbe4af5a9b56`; Chris requested all doors and hood open, functional hitch and purchasable cargo attachments. New six-piece accessory concept sheet (front basket, bed rails, utility rack, rod holder, cooler, receiver hitch), Dec 27; pending visual approval, saved filename/ID not yet confirmed. Existing rack/cooler/hitch pieces are reuse candidates rather than duplicate GLBs. One canonical pickup, not a second base. Existing original 3,646-triangle farmhand pickup is preferred reuse base; see inspection in PLAYER_PICKUP.md. | **STAGE 1 APPROVED — no Meshy authorization.** Reuse the existing pickup for all real doors, hood and tailgate opening independently, hollow cab and simple visible engine bay, enter/exit and basic driving. Plan functional hitch, visible cargo and purchasable detachable hunting/farm/fishing racks and storage using in-game money; paint free. Follow `vehicles/README.md`. See [PLAYER_PICKUP.md](PLAYER_PICKUP.md) for the approved reuse plan. Stage 1 not yet implemented or tested; stages 2–3 queued for review. |

**Current approved mockup queue:** female worker (Tess/Mae) is the priority complex asset requested by Chris; the reference upload remains blocked and no paid generation has been submitted. Brown trout, largemouth bass and channel catfish are visually approved and explicitly low priority/parked. Chris also approved the dairy cow, wheat growth set, processing equipment kit and product/packaging kit visually and put all four on hold for later Meshy consideration; none is authorized for generation now. No animation requests, no license claims or imports. Chris selects official paid generation/scope. Additional NPCs may use original temporary placeholder GLBs or existing bodies; do not spend Meshy on cosmetic variety. Prioritize product/byproduct dependencies per [PRODUCT_BLOCKERS.md](PRODUCT_BLOCKERS.md). Images stay in Chris's art library / incoming asset workflow, not in the public repository.

## 2. Meshy assets already created and/or reused

All model sources below are Chris's existing creations. Where this repo records CC BY 4.0, that is the documented project attribution, not an independent verification of the original task's license setting. Do not spend credits to recreate them.

| Canonical asset | Current source / repository location | Status and next action |
|---|---|---|
| Farmhand 01 | `game/public/assets/farmhand/farmhand.glb`; `tools/farmhand/farmhand.mjs`; [credits](../game/public/assets/farmhand/CREDITS.md) | **In repo.** The script assembles walk, run, idle, plant, pick, hoe, water and brow. First Meshy exports also included individual digging, planting, watering, harvesting, walking/running and idle. Check the actual clips before adding anything. |
| Tractor interactions | Existing additional Meshy exports: climb in (`meshy-d28b4b8d.glb`), seated driving (`meshy-1ca9e2d6.glb`), climb out (`meshy-c4cd749f.glb`), seated idle (`meshy-f13c6680.glb`) | **Existing, not verified in combined farmhand GLB.** Chris said the player does not need to see him seated in the tractor; do not overbuild or regenerate. |
| Tractor 01 / plow | `game/public/assets/farmhand/tractor.glb`; `tools/farmhand/tractor.mjs`; [credits](../game/public/assets/farmhand/CREDITS.md) | **In repo.** Combined tractor and plow, with wheels separated by the script; paint materials and openable door not independently verified. Autonomy, not manual driving. |
| Cultivator 01 | Existing 3 m textured Meshy GLB (`meshy-689b99ad.glb`); intended 8,000 triangles | **Existing.** Repo has a plow bundled in tractor.glb; exact matching to the separate cultivator export not confirmed. Compare before importing either duplicate. |
| Corn — young, half, ripe, cob | Four original Meshy GLBs, 0.3 m / 1.2 m / 2.2 m / 0.25 m respectively; combined as `game/public/assets/garden/corn.glb` by `tools/garden/corn.mjs`; [credits](../game/public/assets/garden/CREDITS.md) | **In repo.** Approved pack; plants converted to vertex colors, ripe ears separated. Target raw model triangles 600 / 900 / 1,200 / 350; actual raw counts not independently verified. Do not regenerate. |
| Carrot and potato | Least Concern original models; combined as `game/public/assets/garden/roots.glb` | **In repo.** Reuse |
| Planter | Least Concern original model; `game/public/assets/garden/planter.glb` | **In repo.** Reuse |
| Store worker, butcher, smoker | Project Baja models; `game/public/assets/market/clerk.glb`, `butcher.glb`, `smoker.glb`; [credits](../game/public/assets/market/CREDITS.md) | **In repo.** All reuse existing characters. No new NPC mesh. |
| Deer, rabbit, boar | Least Concern originals; `game/public/assets/animals/{deer,rabbit,boar}.glb`; [credits](../game/public/assets/animals/CREDITS.md) | **In repo.** Reuse. Hunter uses an existing character with clothing changed in code. |
| Chicken | Our own shape, made in code (`game/src/farm/coopView.ts`) | **In the game (18.8).** The old `chicken.glb` from Least Concern has no written source, so it is not used and stays out of this repo. |
| Fishing rod, bluegill, pike | Least Concern originals; `game/public/assets/fishing/{rod,bluegill,pike}.glb` | **In repo.** The hired fishing worker should reuse these |
| Bow, meat, steak, hide, rack, campfire | Least Concern originals; `game/public/assets/hunting/` | **In repo.** Reuse |
| Jerky, stew, cooking pot, tripod, bones, firewood | Least Concern originals; `game/public/assets/market/{jerky,stew,pot,tripod,bones,logs}.glb`; [credits](../game/public/assets/market/CREDITS.md) | **In repo.** `TASKS.md` records smokehouse and stew cooking built, still awaiting Chris's play check. No asset re-creation. |
| Supply drop case | Least Concern existing original Meshy asset, local assets-library; see `PARTS_LIST.md` | **Existing, not verified in OMD repo.** Reuse when plant houses/supply drops come up |

**Raw export limitations:** Meshy GLBs were generated with 2K textures before the project optimization steps; a single exact 13-clip farmhand with the requested 30 fps, in-place motion and 1K texture limits was not delivered/validated by ChatGPT. The repo now has its own working combined files. Inspect those and their scripts before asking for changes.

**The fisherman:** `assets-library/fisherman*.glb`, 12,358 triangles, with walk, run, idle, talk and listen. **Existing, not tried in the game.** For the hired fishing worker (8.3). It looks like Chris's Meshy work: confirm, then credit it.

**Spare town people:** `assets-library/projectbaja/models/PERSON_M_*.glb`, about 18,000 triangles each, with idle, walk and talk. One woman and several men are not used yet. The walk has bad bone weights.

## 3. Free or openly licensed assets (no regeneration)

| Canonical asset | Source and license | Status |
|---|---|---|
| Existing coop, farmhouse, barns, silo, sheds, town buildings | [threejs-worldgen](https://github.com/AskAlice/threejs-worldgen), AskAlice, commit 625146f, Apache 2.0; CC0 original photo textures. `game/public/assets/buildings/farm.glb`; [building credits](../game/public/assets/buildings/CREDITS.md) | **In repo.** Do not replace coop. |
| Tomato | WeedsJS, maxliebscher, commit 0fb4aa2, MIT; `game/public/assets/garden/tomato.bin` | **In repo** per garden credits |
| Onions, lettuce, strawberries | WeedsJS, same credit, combined `game/public/assets/garden/greens.glb` | **In repo.** No new crop generation (even if a prospective list says otherwise) |
| Watering can + wicker basket | Poly Haven, Charles Nderitu and Kuutti Siitonen, CC0; `game/public/assets/garden/watering-can.glb`, `basket.glb` | **In repo.** Reuse |
| Bear | [Realistic Animated Bear 3D Model](https://sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1), WildMesh 3D, listing CC Attribution (project records CC BY 4.0); about 7,508 triangles, original 81 movements; `game/public/assets/animals/bear.glb` | **In repo.** Eight movements retained. Source listing warns of rigging problems; `TASKS.md` also flags uncertainty about original provenance. Chris retained the asset for now; no duplicate bear. |
| Greenhouse, gates, fences, raised beds, rain barrels, trellises, water wheel | Candidate: KonstruktJS, `PARTS_LIST.md` B5 | **Found, not verified imported.** Check exact free license and reuse the smallest part before implementing. |
| Seeder and tipping trailer | Candidate: threejs-worldgen, `PARTS_LIST.md`; inspect exact files, source/license first | **Found / not built.** Park until required. |
| Feeder, waterer, nest boxes, fence, eggs | Our own shapes, made in code | **In the game (18.8).** No outside assets. |
| Hydroponic house, channels, tank | Original game geometry per `PARTS_LIST.md` | **In the game (18.7).** No outside assets; the plants are the existing ones. Towers are not made. |
| Garden hand tools, crates, buckets, spade, trowel | Poly Haven candidates in `PARTS_LIST.md` G3 | **Found/listed.** Inspect exact licenses and existing props first. |

Full credit sources for the world, textures, sounds, code, and models stay in [CREDITS.md](../CREDITS.md) and the asset-local credit files. Keep this registry focused on the asset work and duplicates.

## 3a. NPC vehicle candidates — found / existing, not imported

**Use these first (Dec 27):** fifteen placeholder vehicles built in code, with a known source, are in [vehicles](../vehicles/README.md). They cover V01, V02 and V03 below. Improve these before looking for downloads.

See [NPC_ROSTER.md](NPC_ROSTER.md) for the proposed five-worker cast, personality, clothing, dialogue, schedules and vehicle assignments. Chris likes the direction. The new names, looks and exact lines are not final. Existing names Hal, Walt and Gus remain unchanged. No new NPC models or vehicle Meshy credits.

| Canonical asset | Source and license | Status |
|---|---|---|
| V01 — old pickup | Existing Project Baja `viewer/bug_viewer/public/models/VEH_M_BlueRustPickup_Drive.glb`, `PARTS_LIST.md` M6 (about 40k triangles) | **Existing candidate, blocked for import:** verify that specific model's original source/license, generic styling, reduce detail; one shared base for farmhand, hunter and smoker; Dale's hunter variant adds original low front game rack, open cargo bed, rails and cooler instead of enclosed cap |
| V01 fallback / road traffic | [threejs-vehicles](https://askalice.github.io/threejs-worldgen/vehicles/), AskAlice, Apache-2.0, `PARTS_LIST.md` B4 | **Found:** use only neutral car/pickup designs, not branded lookalikes. Procedural, not a GLB; inspect pinned project commit first. No new dependency without approval. |
| V02 — budget sedan | [Murphy '92](https://sketchfab.com/3d-models/murphy-92-low-poly-model-bae7fbb58bc04de1ab2d62cd056a4652), Daniel Zhabotinsky, listing CC Attribution, 16.4k triangles | **Found:** Hal; exact license version and downloaded model not yet verified. |
| V03 — panel van | [Shvan '92](https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f), Daniel Zhabotinsky, listing CC Attribution, 23k triangles | **Found, conditional:** Walt; inspect for sufficiently generic design, file, and exact license version, simplify. |
| V04 — vintage station wagon | [Fairheaven SW '80](https://sketchfab.com/3d-models/fairheaven-sw-80-low-poly-model-ff4cf29564094dc7bd18a8c18e988dc4), Daniel Zhabotinsky, listing CC Attribution, 23.2k triangles | **Found / parked:** optional future vehicle only. |

No files acquired, no new model generations, no in-game imports or performance checks. The listing license is not the same as verified source/file provenance. Keep RPG-style personality notes in NPC_ROSTER; keep this registry for canonical assets. Before importing: check asset library and existing game first, inspect exact license, minimize geometry, verify brand-free shape and file, add credits/licensing, and play-test.

## 3b. Town expansion design handoffs — no new asset generations

| Canonical work | Reference / asset reuse | Status |
|---|---|---|
| Dale hunter pickup cargo rack and bed | [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md); V01 base, original simple front rack/bed rail geometry, existing animal meshes as non-graphic secured cargo proxies | **Direction requested by Chris, details proposed.** No truck/rack asset imported or generated; specific V01 provenance remains unresolved. |
| NPC cast visual references | [NPC_CHARACTER_PROMPTS.md](NPC_CHARACTER_PROMPTS.md), ten character prompts (five existing workers, four future residents, Vern Bell) | **Prompt-only.** Existing five mesh models remain; new NPCs need approved existing/free model review. No image/model generation. |
| Town buildings / hollow interiors | [TOWN_INTERIORS.md](TOWN_INTERIORS.md); preserve current placed buildings, reuse original generator/modules and existing props | **Design handoff.** Nothing hollowed/modified in this session. One pilot shell before rollout. |
| Vern's garage | [TOWN_INTERIORS.md](TOWN_INTERIORS.md); existing house/garage or modular attachment, original simple props and generic sedan V02 | **Discovery direction requested by Chris; new character/details proposed.** No NPC/house mesh or dialogue implementation. |
| Goods, restaurant buyers, delivery depot | [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md); existing goods/recipes verified from code, reusable van/pickup/crate families | **Catalog and conceptual loop only.** Existing retail/processing unchanged; future goods, recipes, restaurants, freight UI and driving not implemented. |

## 4. Current design and content handoff

### Farm market worker

**Existing name in live code:** Hal, in `game/src/farm/clerk.ts`. No new character needed. Chris has not selected an alternative from the following proposed names: Mabel, June, Ruby, Clara, Bonnie. They are suggestions, not a request to replace Hal.

Optional greeting bank (not yet accepted or added; compare the existing dialogue before adding):
1. Hey there! Come on in.
2. Good to see you again!
3. Hope the farm's treating you well.
4. Take your time. We're not going anywhere.
5. Anything good growing today?
6. Beautiful day to be outside.
7. Looking for something fresh?
8. Keeping yourself busy?
9. Nothing wrong with taking it slow.
10. See you around. Take care!

### Working chicken coop

- Build around the already placed coop. The approved layout is fence, gate, feeder, water dispenser, three nesting boxes, five hens and a clear walking route.
- Proposed hen names: Nugget, Buttercup, Henrietta, Biscuit, Cluck Norris.
- Feed, collect eggs, sell eggs, let the farmhand do the job, and use eggs to begin the dairy fridge. Built (18.8). The hens are our own shapes, so no outside model was needed.

### Bear and bear suit

- **Settled by Chris, Dec 27: keep the knockdown.** The bear growls first, then charges if you stay. A hit knocks you down, you wake at home, and half the animals and cuts you carried are gone. Money, furs and clothes are never touched. This replaces the earlier idea of a bear that only bluffs. It is already built (task 9.12, `game/src/animals/bears.ts`).
- Bear suit already documented as built in `TASKS.md`, so do not commission another suit or model. Review the existing appearance with Chris.

## 5. Priority and parked items

**The build order lives in [TRACKER.md](../TRACKER.md), and it wins.** This table is only about whether the art is ready. The coop is on hold there (Chris said skip it for now).

| Priority | Work | Asset status |
|---|---|---|
| 1 | Market worker | Existing model and Hal's dialogue in repo; review optional lines |
| 2 | Working coop | Built (18.8), waiting for a look. All in code, beside the existing coop |
| 3 | Bear and suit | Built. Behavior settled: keep the knockdown |
| 4 | Jerky and stew | Existing models in repo; play check |
| 5 | Someone to fish for you | Reuse an existing character, rod and fish; no asset generation. The plan is a new hired worker, not the farmhand; waiting for Chris's yes |
| 6 | Plant houses, supply drops and hydroponics | Free greenhouse candidate, existing supply case and existing crop files; source/implementation checks |

**Back burner:** additional crop asset generation (pepper, pumpkin, cucumber and other proposed crops). Lettuce, onions and strawberries already exist in the repo; do not make duplicates. Any later asset request starts with a lookup here.

## 6. Update checklist

For the next asset: check this registry, `PARTS_LIST.md`, credits and existing project/library files; then update the matching row with a link/path to the actual asset, source/author, license evidence, status and approval. Use **existing / mockup / found / in repo / blocked / parked** as appropriate, never silently change a proposed asset to approved. Review the file when a feature is play-tested. Keep game code separate.

**Log — Dec 27:** Initial registry reconciled with the current repository and Chris's priority list. The approved coop design and source findings are recorded; only documentation changed, no new assets generated and no game behavior edited.

**Log — Dec 27 (NPC planning):** Added a proposed cast handoff and candidate vehicle sources to avoid duplicate asset work. No game code or models changed.

**Log — Dec 27 (town expansion):** Added original documents for hunting/cargo, NPC prompts, hollow interiors/Vern's garage, and goods/distribution. Chris liked roster direction; additional features remain design handoffs pending implementation/QA. No asset downloads, Meshy calls or game-code edits.

**Log, Dec 27 (tidy up, Claude Code):** Moved with the other design files into `docs/`. Bear behavior settled, fishing worker and build order matched to the plan.

**Log — Dec 27 (visual approvals):** Chris approved the three fish references and instructed that approved mockups remain in the approval list without Meshy generation unless he specifically chooses them. Female worker reference is similarly parked. No generation, rigging, downloads, or game code changed; no Meshy credits used.

**Log — Dec 27 (store signs):** Chris approved Field & Fence Supply and Still Runs Auto sign mockups; explicitly no Meshy. Two original 2D sign references saved in the art library; not imported or tested.

**Log — Dec 27 (dependency triage):** Chris prioritized Tess/Mae, temporary NPC placeholders and functional product/byproduct chains, not fish variety. See PRODUCT_BLOCKERS for reuse-first proposed assets. No models or code generated and no new credits used.

**Log — Dec 27 (production mockup approvals):** Chris approved the four production-chain reference images (cow, wheat, processing equipment, products/packaging) and explicitly put Meshy creation on hold for later. Original images are in the art library; no GLBs, imports or credits spent.

**Log — Dec 27 (bunkhouse correction):** Chris confirmed the original two-story, four-units-per-floor bunkhouse exterior and supplied its image again. The single-story interpretation is superseded. Keep exactly one canonical bunkhouse asset; no Meshy or GLB generation.

**Log — Dec 27 (bunkhouse reference approval):** Chris approved the new front/open-door, corrected rear and interior cutaway references. Use the front and corrected rear as exterior generation inputs only if officially authorized; keep the cutaway for interior/geometry inspection. No GLB created, no credits spent. Verify actual apertures, rooms and separate door leaves before integration.

**Log — Dec 27 (bunkhouse official creation authorization):** Chris said yes to one multi-image creation, max 31 credits. Resolved approved front and corrected rear references by exact Library ID. Both transfers failed before upload; no Meshy task created, no credits spent. Keep approval and blocker together; do not substitute a different image or generate a duplicate.

**Log — Dec 27 (bunkhouse submitted):** Chris downloaded the two exact references; local connector storage upload still failed due to DNS. Both uploaded successfully via Meshy web UI (main front, corrected rear in Back slot), standard geometry, 2K texture, private license setting, multi-view and no image enhancement. One generation accepted for 30 credits; inspect before game integration.

**Log — Dec 27 (bunkhouse generated and exported):** Meshy succeeded in the browser and connector confirmed task success. Exported 6.5 m tall GLB (assumed practical real-world height) to the project's local incoming directory; measured GLB structure and dimensions. Browser balance fell 30 credits; no paid scale task or rerun. Very high-poly single mesh: not a working building, do not place in public assets until optimized and room/door geometry fixed. No game code or public binary added.

**Log — Dec 27 (player pickup and modular asset rule):** Chris approved the starter pickup visual and directed removable/modular interactive parts across all new assets. The existing pickup base is reusable, not a reason to spend Meshy credits. Hobbies (foraging, beekeeping, wildlife photography, woodworking, camping, metal detecting, orchard keeping, birdwatching, antique hunting and boating) remain feature proposals; do not infer a build order from this art approval.

**Log — Dec 27 (player pickup implementation approval):** Chris explicitly approved the reuse plan and Stage 1 in PLAYER_PICKUP.md. Claude Code may adapt the reviewed Salvage Road rules and OMD vehicle assets for the initial player-driving milestone; keep Baja cargo/advanced physics for later review. No code was ported, no dependencies added, no Meshy credits spent, and no gameplay testing performed by this approval.

**Log — Dec 27 (dairy processing concept):** Original ImageGen reference for three distinct dairy processors, not the previously approved cow or packaging. Chris approved the visual and explicitly deferred Meshy; no GLB or paid Meshy request. This is a concept sheet only, not model geometry. Exact image prompt:

> Original game asset concept sheet for Open Most Days, a peaceful modern-day Midwest browser farm game. One landscape studio reference image of THREE distinct freestanding matching dairy-processing props, evenly spaced in a single row, clear empty gaps between every item: (1) compact stainless milk/cream separator with a removable top milk bowl and a small curved cream outlet spout, worn cream-painted simple pedestal base; (2) vintage-looking practical small manual butter churn, stainless cylindrical vessel with separate lift-off navy lid and barn-red hand crank, simple mechanical construction; (3) compact cheese press with a sturdy worn wood and dark steel frame, accessible simple screw mechanism and removable round perforated stainless cheese mold, with its removable round pressing plate clearly visible. The props are actual usable 3D forms with restrained wear and subtle local-farm character, realistic slightly stylized game art rather than industrial factory machinery. No finished milk bottles, cheese blocks, butter packages, cow, tables, building, other props, text, labels, branding, people, or backgrounds. Neutral light gray studio background, soft even light, front three-quarter view, full bodies visible, consistent scale and material palette, simple forms and uncluttered construction feasible for lightweight modular game models. Keep each object distinct, do not fuse them. Image meant for concept approval only, not a GLB.

**Log — Dec 27 (milk collection concept):** Original reference for the upstream milk collection equipment, distinct from the approved dairy processors, cow and packaged products. Chris approved this visual. No GLB or paid Meshy job. Exact image prompt:

> Asset approval sheet for Open Most Days, an original peaceful modern-day Midwest browser farming game. Worn, realistic, slightly stylized 3D game art that matches cream, navy and barn-red farm equipment. Landscape neutral light-gray studio backdrop; four separately spaced props, each entirely visible, consistent scale and three-quarter angle, simple clean geometry and believable proportions: (1) one small single-cow walk-through milking stall, simple weathered timber parallel side railings set on posts with a hinged opening gate at one end, open top and open clear floor, no building or base slab; (2) a galvanized mobile milking pail with a separate bent wire bail handle; (3) a stainless steel traditional milk transport can with two side handles and removable cream-colored fitted lid, clearly different from a small retail milk bottle; (4) a simple low three-legged wood milking stool with worn navy paint, plus a modest standalone wall-free galvanized feed trough beside the stall, with open usable interior. Keep all assets separate and nothing fused; place the trough clear of the stall structure. No animals, no humans, no hoses or electric machinery, no milk, no logos, no labels, no text. Flat even studio lighting, low-detail game-friendly shapes, authentic practical materials, no extra decorative clutter. The gate, lid, pail handle must be visually distinct from their base object. This is an original asset concept sheet, not a factory-sized milking parlor.

**Log — Dec 27 (player pickup functional view):** Chris requested returning to the player vehicle and possibly Meshy later. Created one additional concept showing the established navy/cream workhorse's usable cab, separately open driver door and empty cargo bed with lowered tailgate. Visual approval pending. This is a companion design view, not a new vehicle, not a GLB, and not a paid Meshy job. Exact image prompt:

> A single original unbranded player vehicle asset reference for OPEN MOST DAYS, a peaceful realistic stylized Midwest browser farming game. One conservative late 1980s to early 1990s-inspired midsize American extended-cab utility 4x4 pickup, not a reproduction of any make or real model. Worn dusty deep navy upper body and cream lower two-tone paint, subtle dents and edge wear, low easy step-in height, ordinary cream steel rims with simple all-terrain black tires, flat hood, square simple nose, understated rear bumper and a small receiver tow hitch. A truly open standard long useful rectangular pickup bed, approximately 1.55 m wide and 1.85 m long, simple ribbed dark floor, visible wheel wells, NO toolbox, NO cargo, NO rack, NO canopy. IMPORTANT view: single left rear three-quarter view slightly elevated to show full empty cargo bed and the driver door swung open about 65 degrees, genuinely hollow cab space with simple fabric seat, dark dashboard, floor, visible steering wheel and transparent clear glass; rear tailgate lowered horizontally on its real hinge and supports. The passenger door is closed. Four wheels on ground. Door, tailgate, tires/wheels, glass, steering wheel and hitch visually distinct. No people, props, animals, package items, writing, logos, model names, shadows other than soft contact, no background scenery. Plain warm-light-gray studio background, flat diffuse lighting, restrained realistic weathering, original general shape with a slightly stylized video-game look, all vehicle visible with a margin. Design inspection concept, not an assembly or GLB.

**Log — Dec 27 (player pickup opening and accessory requirements):** Chris explicitly requested every cab door, the hood and tailgate to open; functional trailer hookup; purchasable removable racks/parts for hunting, farm goods, fishing and supply hauling. In-game purchase only, paint remains free. Recorded in PLAYER_PICKUP and vehicles/README. No code, GLB or paid Meshy job.

**Log — Dec 27 (pickup accessory concept):** Original ImageGen visual sheet for six distinct removable attachment types under V01-P. Pending visual approval. Reuse existing OMD attachments first; the sheet is not evidence of additional models or functional game code. No Meshy task. Exact image prompt:

> A landscape product concept sheet of exactly SIX DISTINCT REMOVABLE vehicle attachment types for the existing worn navy-and-cream early-1990s-style original midsize 4x4 workhorse pickup in the peaceful modern-day Midwest farming game Open Most Days. Show each as a separate standalone asset with generous space, in a clean two-row by three-column studio arrangement, all original realistic slightly stylized low-detail game-art forms, no labels, no branding, no text, light gray seamless background and soft flat light. Top left: shallow sturdy STEEL FRONT BUMPER GAME/CARGO BASKET, rectangular low mounted rack with mesh platform and modest rail, pair of square detachable mounting arms, empty, sized for bundled supplies or secured whole game. Top middle: a MATCHED PAIR of removable steel pickup bed side rails with clamp feet, simple tie-down rings, navy-black worn finish, shown together but not fused. Top right: removable utility ladder/produce rack for the pickup bed, simple steel tubular uprights and two crossbars, open unobstructed center, barn-red faded paint, independent clamp feet. Bottom left: compact pickup-mounted fishing rod holder bracket with four round sleeves and padded openings, no rods installed, simple removable bracket. Bottom middle: one standalone weathered cream/olive insulated fish cooler with removable navy lid and swing handles, no contents, distinct lid and handle. Bottom right: original compact square receiver drawbar and ball hitch assembly, visible independent removable retaining pin; do not include a full trailer or vehicle. Practical old farm-store equipment, real aged steel, powder coat, and plastic with subtle chips, mud, sun fade; no fancy aftermarket showroom styling. Empty racks, no carcasses, no hunting weapons, no crops or other cargo, no truck and no scenery. Full objects visible, material/detail consistent, separable parts visually apparent. Intended as modular geometry reference only; not a GLB.
