# The parts list

Every part we can borrow, and the license rules. Part of the plan. The front page is [MASTER.md](../MASTER.md).

**Checked:** Dec 26, 2026, by opening each repo.

Being listed is not permission to install. Take a part only when a task asks for it.

## Status

| Word | Meaning |
|---|---|
| DRAWN | Loaded and drawn in a plain Three.js test picture |
| FOUND | Opened the repo, checked the license, and the file is there. Not run. |
| LISTED | Seen on its own page only. Look closer before using it. |

## 1. Chris's own games

Look here first. All repos are at `github.com/Chrisocal21/`.

### Code and systems

| ID | Part | Where | For | Phase |
|---|---|---|---|---|
| C1 | **The base game** | `leastconcern`, the `game` folder | Walking, snap building, bow, fishing, animals that see and hear, rain, day and night, footsteps, backpack, saving, F9 | 0 |
| C2 | **Hands** | `zombiesiege`: `public/models/left-hand.glb`, `right-hand.glb`, `src/render/hand.ts`, `handRig.ts`, `handSockets.ts`, `gearTextures.ts` | Hands with fingers that grip, and gloves. The model is MIT from Amazon, so ship `hands-LICENSE.md`. | 1 |
| C3 | **The builder** | `peace`: `src/main.js` and `src/catalog.js` | Row building, nudge, copy and stamp, undo. The catalog has barn roofs, gables, railings, a barn door and hundreds more shapes. | 4 |
| C4 | **Rust recipe** | `salvageroad`: `src/render/rust.ts` | Numbers for faded paint, bare steel and rust. Read "Shaders" in `docs/BUILD_NOTES.md` first. | 0 |
| C5 | **The train's brain** | `projectbaja`, `viewer/bug_viewer/src/worlds/`: `train.js`, `railLine.js` | Speeds up and brakes like a heavy train, waits at stops, brakes if you are on the track. Has tests. | 2, 6 |
| C6 | Track, signs and gates | Same folder: `Rail.jsx`, `Train.jsx` | Crossing gates and flashing lights. Copy the shapes, not the React. | 2, 6 |
| C7 | Windmill and water tank | Same folder: `Home.jsx`, `Windmill` and `Tank` | Farmyard | 2 |
| C8 | Farm calendar | Same folder: `farmCrops.js` | What each crop looks like month by month: sprout, full, golden, stubble. Good for far-off fields. | 2, 5 |
| C9 | Farmyard layout | Same folder: `farmYards.js`, `landLayout.js` | Where barns, houses and fields go beside a road | 2 |
| C10 | Power | `projectbaja`, `viewer/bug_viewer/src/game/powerRules.js` | Each machine draws power, and too much trips the breaker | 7 |
| C11 | **Radio** | `supplyline`: `src/audio/radio.ts` | 34 stations of music made live by code, so there are no music rights. "Dusty Roads" and "Slow Porch" are perfect for the stand. | 3 |
| C12 | Sounds made by code | `supplyline`: `src/audio/sfx.ts` | Wind, birds by day, crickets by night, engine hum | 2 |
| C13 | Seasons and dates | `supplyline`: `src/sim/seasons.ts`, `src/r3d/season.ts` | Calendar, leaf colors, snow | Later |
| C14 | Driving | `salvageroad`: `src/rules/driving.ts`, and `pfds`: `docs/BUILD_NOTES.md` | Driving rules with tests, plus tuned numbers for a pickup | Later |
| C15 | Truck bed | `salvageroad`: `src/rules/bedLoad.ts`, `bedCapacity.ts` | What fits in the bed, and how it stacks | Later |
| C16 | Room and furniture | `backintheday`: `src/scene/` | Record player, furniture, sitting down | Later |
| C17 | Cow | `supplyline`: `src/r3d/livestock.ts` | A dairy cow built in code. Made to be seen from far away. | Later |

### Models Chris already made

No new Meshy tokens. Each one needs its Meshy plan written down first. See the license rules at the bottom.

| ID | Model | Where | Triangles | Status |
|---|---|---|---|---|
| M1 | Deer, rabbit | `leastconcern`, `game/public/assets/models/animals/` | 6,809 and 3,386 | Deer DRAWN |
| M2 | Chicken | Same folder | 18,812, heavy for a chicken | DRAWN |
| M3 | Bluegill and northern pike | `game/public/assets/models/fish/` | about 2,000 each | FOUND |
| M4 | Carrot and potato plants, garden plot, chest, workbench | `game/public/assets/models/pieces/` | 1,100 to 1,900 each | FOUND |
| M5 | Gray cabin, green cabin, open cabana | `game/public/assets/models/landing/` | 3,300 to 5,700 each | DRAWN |
| M6 | Rusty pickup, with wheels that turn | `projectbaja`, `viewer/bug_viewer/public/models/VEH_M_BlueRustPickup_Drive.glb` | about 40,000 | Still version DRAWN |

**The pickup looks a lot like a real truck,** with a dark smudge where a badge would sit. Change the grille before using it.

### Leave these behind

| What | Why |
|---|---|
| Project Baja's ground textures | Mostly baked from Unity Asset Store packs. Not open. Use Least Concern's grass, dirt, rock and sand, which are Poly Haven, CC0. |
| Zombie Siege houses, props and characters | Nobody wrote down where they came from |
| Salvage Road's shipping container | Source unknown |
| Peace's texture pictures | Source not written down |
| Least Concern's whole `assets-library` folder | Too big, and mixed |

## 2. Free parts from other people

### World

| ID | Part | Where | For | Phase | Status |
|---|---|---|---|---|---|
| L1 | **The land** | Valley Landscape, `src` and `public/assets` | 1.6 km of hills, a lake, a winding river, forest, meadows, day and night. Low, medium and high settings. | 0 | FOUND |
| L3 | **Real mountains** | USGS 3D Elevation Program, `tools/mountains/bake.py` | Real land shapes for any place in the US. Google Maps and Google Earth may not be traced. | 2, 12 | In the game |
| L2 | Native trees and shrubs | Uplandin, `public/models/woody-kit` | Cottonwood, elm, hackberry, wild rose and more. Each has near, middle and far versions, under 500 triangles. | 2 | FOUND |
| B1 | **Farm buildings** | threejs-worldgen, `scripts/blender/assets/glb` | Farmhouse, red barn, machine shed, coop, two silos, hay bales, apple tree | 0 | DRAWN |
| B2 | **Town buildings** | Same folder | Diner, fire station, supermarket, and three kinds of house | 2 | Some DRAWN |
| B3 | Roads and roadside | threejs-worldgen, `threejs-props` and `threejs-city` | Highway, gravel, power lines, mailboxes, fences | 2 | FOUND |
| B4 | Highway traffic | threejs-worldgen, `threejs-vehicles` | Cars and semis. Turn off the six look-alike cars and the angular stainless pickup. | 2 | FOUND |
| B5 | **Bridges and garden structures** | KonstruktJS | Three wooden bridge styles, greenhouse with a door and vent that open, raised beds, rain barrels you can fill, trellises, water wheel, fences with gates | 2, 7 | FOUND |
| T1 | Track and train sounds | The Golden Line, `src/structures/trackway.js` and `src/audio` | Better looking rails and gravel, and the sounds our train does not have | 2, 6 | FOUND |
| T2 | Depot, engine, cars, crossing lights | vinish.dev, list below | The train stop | 2, 6 | LISTED |

### Growing, tools and hands

| ID | Part | Where | For | Phase | Status |
|---|---|---|---|---|---|
| G1 | **Crops** | WeedsJS | Plants that ripen, get picked one at a time, and regrow. Corn, tomatoes, beans, berries, potatoes, grapes, sunflowers. | 0 | FOUND |
| G2 | **How planting by hand should feel** | Project Flowerbed by Meta, `src/gardening` and `public/flowerbed/audio` | A whole game about planting by hand. Take the watering pour, the springy way plants grow, and the sounds: planting a seed, watering soil, footsteps on dirt. Skip its cartoon gloves. | 1 | Models DRAWN |
| G3 | **Worn hand tools** | Poly Haven, list below | Watering can, trowel, spade, baskets, crates, buckets, ladder, hose | 1 | LISTED |
| G4 | How the greenhouse works | Greenhouse game, `src/engine.ts` | How water, light and heat change growth. Rules only. | 7 | FOUND |
| G5 | Watering rule | Stone Age Hunt, `js/garten.js` | A bed dries in 11 game hours. Crops ripen in 12 to 18. Rain waters for you. | 1 | FOUND |
| G6 | Starting prices | Mistvale Farm, `src/data.js` | Carrot seed 8, sells for 22. Tomato 16 and 40. Pumpkin 26 and 64. | 1 | FOUND |
| G7 | Selling as pure rules | Wheat, `src/game/venta.js` | How to keep selling apart from drawing, so it can be tested | 1 | FOUND |

### Building, fishing, hunting

| ID | Part | Where | For | Phase | Status |
|---|---|---|---|---|---|
| K1 | Swap and take apart | Estrato: `src/shared/build/swap.ts`, `dismantle.ts`, `src/shared/blueprints/` | The two things Peace does not have, plus saved blueprints. Logic only. | 4 | FOUND |
| K2 | Barn shapes | Barn Builder 3D | Barn roof shapes, siding, doors and sizes for our pieces | 4 | FOUND |
| F1 | **The fish fight** | River Morning, `src/fishing` | Reeling, line snapping and landing | 8 | FOUND |
| F2 | Fish on ice | GTF: `src/fishing.ts`, `src/gear.ts` | The fish is a real thing you carry and lay on ice, with prices per kilo | 8 | FOUND |
| H1 | **Pheasant** | Uplandin: `src/three/assets/gamebird.ts`, `gamebirdCoats.ts`, `src/game/pheasantHabitat.ts` | A pheasant built in code, and how it hides and bursts out of tall grass | 9 | FOUND |
| H3 | **Bear** | Sketchfab, "Realistic Animated Bear 3D Model" by WildMesh_3D: https://sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1 | CC BY 4.0. Realistic, 7,508 faces, 81 movements. Its maker says the bones have some problems. In the game, cut to 8 movements and one skin by `tools/animals/bear.mjs`. If its source is not good enough: "American Black Bear" by UC Davis TERC on Sketchfab, CC BY, a clear maker, but only 1 movement. | 9 | IN USE |
| H4 | **Elk** | Sketchfab, "Realistic Animated Elk 3D Model" by WildMesh_3D: https://sketchfab.com/3d-models/realistic-animated-elk-3d-model-787834f9caa2474d9f1814b807c072d7 | CC BY 4.0. 7,886 faces, 53 movements. Same maker, same warning. | 9 | FOUND |

### Moves for people

Looked up Dec 27, 2026, for task 16.13. Eli has 28 bones with Mixamo names. None of these has been tried on him yet.

| ID | Part | Where | License and cost | For | Phase | Status |
|---|---|---|---|---|---|---|
| MO1 | Moves we already own | `assets-library/farmhand8.glb`, `10`, `11` (get up, step down, sit). `fisherman.glb` set (talk with hands, listen). Project Baja people (sit, work, talk) | Chris's own | Sitting, talking up close, bench work. Only the farmhand files share Eli's bones | 16 | OWNED |
| MO2 | Universal Animation Library 2: 130+ moves in the full set, with farming and fishing | quaternius.itch.io/universal-animation-library-2, "Standard", GLB inside | CC0. The Standard download is free and holds part of the set. The Source version is $14.99 or more | Farm and fishing work. The bones have other names, so the moves have to be fitted to Eli | 16 | FOUND |
| MO3 | Universal Animation Library (the first one) | quaternius.itch.io/universal-animation-library | Listed as CC0, check on the page | Walking, sitting and everyday moves | 16 | LISTED |
| MO4 | Meshy's own list of 500 to 600 ready moves | Meshy web app, Animate, on Eli's model | Their price page says 0 credits a clip in the web app, and that moves past a free set need a paid plan. Look at the cost shown before pressing. Only Chris presses it | The best fit: Eli's moves were made this way, so the bones should match | 16 | FOUND |
| MO5 | Free Character Animations by RancidMilk, made from Carnegie Mellon's motion capture | rancidmilk.itch.io/free-character-animations | The page says free to use, change and share, but not to sell as animations. Read it before use | Real human movement | 16 | LISTED |
| MO6 | Mixamo | mixamo.com | Free in a game, but the raw files may not be handed out. **This repo is public, so they stay out** | Nothing, unless Adobe says otherwise | none | NOT ALLOWED |

### Animals, snow and sound

Found by web search on Dec 26, 2026. Open the page and read its license before using any of them.

| ID | Part | Where | For | Phase | Status |
|---|---|---|---|---|---|
| A1 | Cow, horse, pig and llama that walk and run | Quaternius, `quaternius.itch.io/lowpoly-animated-animals`, CC0 | Cartoon-looking. Use the skeleton and the walking, not the skin. | 14 | LISTED |
| S1 | Skiing | SnowGlider, github.com/den-run-ai/snowglider, listed as MIT | How a skier turns and slides, in Three.js | 12 | LISTED |
| N1 | Single sounds | Freesound, only files marked CC0. BigSoundBank, CC0. | Cows, chickens, horses, chairlift, shop bell | 15 | LISTED |
| N2 | Music | FreePD, listed as CC0 | Extra radio songs and the trailer | 2, 3 | LISTED |
| X1 | More textures | ambientCG and Poly Haven, CC0 | Snow, brick, storefronts, asphalt | 12, 13 | LISTED |

### Poly Haven tools

All CC0, all real-looking and worn. Page address is `https://polyhaven.com/a/` plus the name. Download the 1K version and cut the triangles down before use.

| Use | Names |
|---|---|
| Garden | `watering_can_metal_01`, `trowel_01`, `rusted_spade_01`, `seeding_tray_01`, `garden_hose_wall_mounted_01`, `garden_sprinkler_01`, `compost_bags`, `planter_box_01` |
| Carrying | `wicker_basket_01`, `wicker_basket_02`, `wooden_bucket_01`, `wooden_crate_01`, `wooden_crate_02`, `plastic_crate_01` |
| Farmyard | `wooden_ladder`, `wooden_barrels_01`, `barrel_03`, `metal_trash_can`, `metal_jerrycan`, `propane_tank` |
| Shed and stand | `CashRegister_01`, `Lantern_01`, `metal_toolbox`, `wooden_axe`, `cardboard_box_01` |
| Textures for aging | `wood_peeling_paint_weathered`, `weathered_brown_planks`, `distressed_painted_planks`, `corrugated_iron`, `worn_corrugated_iron`, `rusty_corrugated_iron`, `rusty_metal_sheet` |

There is no hoe, scythe or wheelbarrow there. We build those.

### The railroad list

All from [vinish.dev](https://vinish.dev/free-3d-models/), all CC BY 4.0, **credit required**. Triangle counts are from its pages.

| Model | Page | Triangles | Note |
|---|---|---|---|
| Train Depot | [wild-west-town](https://vinish.dev/free-3d-models/wild-west-town) | 10,269 | Already has a platform, benches and a DEPOT sign |
| Freight Diesel Locomotive | [premium-trains](https://vinish.dev/free-3d-models/premium-trains) | 105,227 | Use one of its two lighter versions |
| Boxcar | [trains](https://vinish.dev/free-3d-models/trains) | 52,329 | Cut to about 5,000 before making a long train |
| Tank Wagon | [trains](https://vinish.dev/free-3d-models/trains) | 48,174 | Same |
| Passenger Coach | [trains](https://vinish.dev/free-3d-models/trains) | 136,880 | Same, and only one or two of them |
| Crossing Light Post | [railway-signals-and-crossings](https://vinish.dev/free-3d-models/railway-signals-and-crossings) | 2,568 | |
| Frontier Church | [wild-west-town](https://vinish.dev/free-3d-models/wild-west-town) | 5,734 | Maybe |

Up close, use these. Far away, use Project Baja's simple cars (C6).

### Building sizes, measured

| Model | Triangles | Model | Triangles |
|---|---|---|---|
| Farmhouse | 37,468 | Diner | 17,842 |
| Barn | 19,720 | Fire station | 29,599 |
| Chicken coop | 12,786 | Supermarket | 19,320 |
| Machine shed | 11,616 | Craftsman house | 15,326 |
| Blue silo | 8,372 | Colonial house | 19,627 |
| Apple tree | 44,213 | Ranch house | 12,132 |

One of each building is fine. An orchard of those apple trees is not. Cut the tree down a lot first.

Skip the bakery and cinema in that kit. They look like a big city.

## 3. Where they come from

| Name | Repo | Commit | License |
|---|---|---|---|
| Least Concern | github.com/Chrisocal21/leastconcern | `79c4529` or newer | Ours, on top of Island Survival (MIT) |
| Zombie Siege | github.com/Chrisocal21/zombiesiege | `49e0ecf` | Ours. Hands are MIT, Amazon. |
| Peace | github.com/Chrisocal21/peace | `ec149ae` | Ours |
| Salvage Road | github.com/Chrisocal21/salvageroad | `18193a4` | Ours |
| Project Baja | github.com/Chrisocal21/projectbaja | `2b138dd` | Ours |
| Supplyline | github.com/Chrisocal21/supplyline | `df65272` | Ours |
| Back in the Day | github.com/Chrisocal21/backintheday | `859d408` | Ours |
| Valley Landscape | https://github.com/mpsmith414/valley-landscape | `e29335f` | MIT, textures and sounds CC0 |
| threejs-worldgen | https://github.com/AskAlice/threejs-worldgen | `625146f` | Apache 2.0 |
| KonstruktJS | https://github.com/maxliebscher/KonstruktJS | `199ed99` | MIT |
| WeedsJS | https://github.com/maxliebscher/WeedsJS | `0fb4aa2` | MIT |
| Project Flowerbed | https://github.com/meta-quest/ProjectFlowerbed | `5d6e917` | Code MIT. Art and sounds CC BY 4.0, credit Meta. |
| The Golden Line | https://github.com/StarKnightt/golden-line | `927a767` | MIT |
| River Morning | https://github.com/StarKnightt/river-morning | `916a3e7` | MIT. Its assets are listed one by one in `public/CREDITS.md`. |
| Uplandin | https://github.com/BradyOnTech/uplandin | `11d8983` | MIT |
| Estrato | https://github.com/EijunnN/estrato | `5cd494a` | MIT |
| Barn Builder 3D | https://github.com/gregamano3/barn-builder-3d | `13e4679` | Apache 2.0 |
| GTF | https://github.com/joefaron/gtf | `88d1040` | Code MIT. Its fish models are CC BY. |
| Greenhouse game | https://github.com/Dimetrrius/greenhouse-game | `7682245` | MIT |
| Stone Age Hunt | https://github.com/MolNi1993/Stone-Age-Hunt | `96f9620` | Apache 2.0 |
| Mistvale Farm | https://github.com/NorwinYu/mistvale-farm | `01d86b0` | MIT |
| Wheat | https://github.com/bl4tcz/wheat | `e15167c` | MIT |
| Poly Haven | https://polyhaven.com | Write the download date | CC0 |
| vinish.dev | https://vinish.dev/free-3d-models/ | Write the download date | CC BY 4.0 |

## 4. Do not use

| Repo | Why |
|---|---|
| middleclicker/Farm-Hands | All rights reserved |
| daiyu3659/fish | AGPL. It would put its rules on our whole game. |
| Sonniss GDC sound packs | Free to use in a game, but under their own license. Our repo is public, so putting the files in it would be handing them out. |
| luminearisa/cozy-farming-3d, wolfxxx/farming, Nosafi/the-last-ear-of-wheat | No license found |

## 5. What we build ourselves

- **Hydroponics.** No free one was found. Channels, towers and tanks are ours.
- **Hoe, scythe, wheelbarrow, and the stand**
- **The creek and the marsh.** The land kit has one lake and one river.
- **Midwest snap pieces.** The free buildings are whole models. Use them as a guide.
- **The railroad bridge.** KonstruktJS has a wooden truss that may do. Check it at that size.
- **Grain elevator.** Start from the kit's concrete silo and a tall shed.
- **Seed store and lumber yard.** The machine shed with new signs.

## 6. License rules

The game is free forever, but the rules are still the rules.

| License | Use it? |
|---|---|
| CC0 | Yes. We credit anyway. |
| MIT, BSD | Yes. Keep the license text and the name. |
| Apache 2.0 | Yes. Same, and note which files we changed. |
| CC BY | Yes, with credit in the game |
| Meshy, paid plan | Yes. Chris owns it. |
| Meshy, free plan | Yes, as CC BY 4.0, with credit to Meshy |
| Non-commercial | Legal for a free game, but ask Chris first. Mark it FREE ONLY. |
| GPL, AGPL | No |
| "Royalty free" | No. That is not the same as open. |
| No license, or nobody knows | No |

Skip "free model" sites full of AI uploads, even when they say CC0. We cannot tell where those came from.

Plain-language guide, not legal advice.

## 7. Credit lines, ready to use

What is already in the game is in `CREDITS.md`.

**Rule:** add the line in the same commit that adds the part. Save the license text in `licenses/`.

### Models Chris made

Fill in the plan for each one. Paid plan means it is his. Free plan means it needs "Made with Meshy, CC BY 4.0" in the game.

| Model | File | Made with | Plan |
|---|---|---|---|

### Planned

Move a line up when the part goes in.

| Part | Made by | License |
|---|---|---|
| Three.js | three.js authors | MIT |
| Rapier physics | Dimforge | Apache 2.0 |
| Island Survival, the base under Least Concern | Alexander Angelov | MIT |
| Hands, `generic-hand` from WebXR Input Profiles | Amazon | MIT |
| Valley Landscape, the land | mpsmith414 | MIT |
| threejs-worldgen, farm and town buildings, roads, traffic | AskAlice | Apache 2.0 |
| KonstruktJS, bridges and garden structures | Max Liebscher | MIT |
| WeedsJS, crops | Max Liebscher | MIT |
| Project Flowerbed, planting sounds and ideas | Meta Platforms, Inc. | CC BY 4.0 for sounds, MIT for code |
| The Golden Line, track and train sounds | Prasenjit (StarKnightt) | MIT |
| River Morning, the fish fight | Prasenjit (StarKnightt) | MIT |
| Uplandin, pheasant and native plants | BradyOnTech | MIT |
| Estrato, swap and dismantle rules | EijunnN | MIT |
| Barn Builder 3D, barn shapes | gregamano3 | Apache 2.0 |
| GTF, fish on ice | joefaron | MIT |
| Greenhouse game, growing rules | Dimetrrius | MIT |
| Stone Age Hunt, watering rule | MolNi1993 | Apache 2.0 |
| Mistvale Farm, starting prices | NorwinYu | MIT |
| Wheat, selling rules | bl4tcz | MIT |
| Garden tools and worn textures | Poly Haven artists. Name each one. | CC0 |
| Depot, diesel, train cars, crossing lights | vinish.dev | CC BY 4.0 |

For each vinish.dev model, use a line like this:

```
"Train Depot" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0
```
