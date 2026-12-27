# Build notes

Speed limits, traps and exact file names. Part of the plan. The front page is [MASTER.md](../MASTER.md).

**Read this before touching the land, buildings, saving or the train.** It will save you days.

## What is proven and what is not

| Question | Answer |
|---|---|
| Do the free buildings look right once aged? | Yes, in a still picture |
| Is the new land smooth on Chris's laptop? | **On low, yes on average:** 92 fps on our own map, with dips to 43 and once to 29. Medium, high and the 125% setting are not tested. |
| Do all the parts work together? | **Not known.** They have been read and some have been drawn, but never run as one game. |
| Do the crops look real enough? | **Not known.** In their own pictures they are a bit softer than the look Chris wants. |
| Can two square miles join with no seam? | **Not known.** That is task 2.10. |

## Speed

**The rule:** at least 60 fps on the laptop, in the worst spot, with F9's harder setting (125% resolution).

**The laptop:** integrated AMD Radeon graphics, WebGPU, 1536 x 776, pixel ratio 1.25. The gaming PC runs almost anything, so it cannot be the judge.

### What Least Concern learned the hard way

Start with these. Do not relearn them.

| Lesson | Number |
|---|---|
| More triangles and draw calls hurt fast | About 300,000 triangles ran at about 100 fps. 1.3 million ran at 16. |
| Cut plants into big tiles | 240 m tiles halved the draw calls, from 536 to 275 |
| Use plain Lambert lighting on plants, ground and rocks | Looks the same. From about 47 fps to 67 on the test machine. |
| Skip the shadow map at night | Free speed |
| Work done for every pixel is now the limit | So bake effects into textures. Do not compute them live. |

**Aim for under 800,000 triangles and 200 draw calls on screen.** That is a guess from those tests. F9 decides.

### Laptop results

Fill these in.

| Test | Average fps | Slowest 1% |
|---|---|---|
| 0.2 Valley Landscape, low | | |
| 0.2 Valley Landscape, medium | | |
| 0.2 Valley Landscape, high | | |
| Our own map with the farmyard, low. Lowest 28.7. Sharpness 100%, drawn at 1152 x 582. Flying over Home at night, before the town and forests. | 92.3 | 43.2 |
| F9 film, low, all eight places. Lowest 21. Sharpness 98%, drawn at 1142 x 533. Slowest places: Home after dark 60, Big Woods 61 at 88% sharp. | 67 | 27 |
| 0.11 Farmyard, 1 bed | | |
| 0.11 Farmyard, 40 beds | | |

### How many people can there be

Timed Dec 27 on the laptop, low, copies of the farmhand walking close by: none 56 fps, 10 more 42, 20 more 35, 40 more 26, 80 more 18. Another copy of the game was open, so read them as a comparison. Plan for 6 to 8 close to you at once and 20 to 30 on the map. Beyond 200 m or so they are not drawn.

### If the new land is too slow

Do not force it. Use Least Concern's own ground, trees and water, which are already tuned for this laptop. Reshape them into the map in `docs/GAME_DESIGN.md`: flat, one lake, one river, no sea. It is more work and a plainer picture, but the speed is known.

## Shaders

**This one will bite you.** Our renderer is `WebGPURenderer`. It does not run the old way of patching materials, `onBeforeCompile`, or `ShaderMaterial`.

| Uses the old way | So |
|---|---|
| Salvage Road `rust.ts`, Peace `textures.js`, Project Baja's ground, Supplyline `surfaces.ts` | Take the numbers. Bake them, or rewrite them in TSL. |
| Estrato, Stone Age Hunt, greenhouse game | Take the logic, never the visuals |
| Some KonstruktJS finishes | Its author tests them on both renderers. Still look at each one in our game. |

WeedsJS says it is written for `WebGPURenderer`.

## The land

- Needs Node 22.9 or newer, a browser with WebGPU, and the `idb` package
- `src/valley/layout.ts` describes the whole valley in numbers: ridges, lake shore, river course, meadows. Copy `VALLEY` and shape ours there.
- The world is a fixed 1,600 m square. Its readme says `size` must stay 1600. Do not change it.
- It answers `heightAt`, `normalAt`, `isWater`, `waterLevelAt` and `biomeAt`. Walking, building, plants and animals all ask it, in place of the island's `terrain.ts`.
- **It makes its own renderer and scene.** So does the base. Pick one in task 0.7 and tell Chris in plain words.
- Its author only checked their own layout closely. After every change, look at the lake and the river.
- **Done, Dec 26:** our copy also has several rivers, a marsh, ploughed soil, dry prairie grass, level ground for roads and buildings, and a flat farm horizon. The first square mile is `game/src/world/square_0_0.ts`. Change `GENERATOR_VERSION` whenever the land code changes, or browsers keep showing the old land.
- One layout file per square mile, with an ID such as `0,0` for the first and `1,0` for the one to the east

## Saves

Browser saves are shared by every game on the same address. That is why this game uses port 3001.

Keys to rename in task 0.6:

| File | Key today |
|---|---|
| `src/save/persistence.ts` | `island-survival:save:` and `island-survival:active-slot` |
| `src/core/settings.ts` | `island-survival:settings` |
| `src/core/hardware.ts` | `least-concern:hardware-tier` |
| `src/core/quality.ts` | `least-concern:auto-quality` |

- Save positions as square mile ID plus local position, **from the very first save**
- Save the calendar date from the very first save, even though seasons come later
- Save what each plant is and when it was planted. Never save the plant's shape.
- Raise the save version whenever the format changes, and write the step that upgrades an old save

## The base game's code

Checked in Least Concern at commit `090b2d0`. It changes daily. If the code disagrees with this file, the code wins. Tell Chris.

| File | What to know |
|---|---|
| `src/core/GameState.ts` | Add a `farm` section: beds, forties, bridges, stand. Saved data only, never meshes. |
| `src/core/actions.ts` | Every change goes through `ActionBus`. Add till, plant, water, pick, stock shelf, collect cash, buy forty, repair bridge. |
| `containers` in the game state | Chest storage. The pattern for the stand's shelves. |
| `removedAtDay` in the game state | Bushes growing back. The pattern for crop regrowth. |
| `world.plots` | One crop per garden plot. Replace it with beds that hold many plants. |
| `src/building/pieces.ts` | Sizes, costs and collision sit next to the meshes. Split them: rules in one file, looks in another. |
| `src/building/placement.ts` | Does the snapping, on a 3 m grid with 2.6 m walls. Add to it. Do not replace it. |
| `src/player/viewmodel.ts` | Shows the held item with no hands. The hands (C2) go here. |
| `src/enemies/hollows.ts` and `raiders.ts` | Wired into `main.ts`, `interaction.ts` and `archery.ts`. Take them out of all three. |
| `src/ui/resortMap.ts` | A good start for the phone map |

**Peace's builder** uses 4 unit tiles and 3 unit walls. Ours are 3 m and 2.6 m. Convert the numbers.

**Estrato's builder** uses 8 m tiles, and some of it is in Spanish. Same.

## The highway and the train

- Shape the land for both at once: one flat strip wide enough for a 14 m highway, a ditch and one track
- The track is one smooth line from edge to edge. Put it in the square mile's layout file, so the next one can line up with it.
- `train.js` and `railLine.js` draw nothing, so they copy straight over with their tests. The stops and waits are set for Project Baja. Change them to ours.
- Save only whether the depot is fixed. Work out the train's place from the game clock.
- Full detail near the player only. Cap the train at about 8 cars until F9 says more is fine.
- Never make a train or car appear or vanish where the player can see it
- The passenger rush is a pure function with tests: which shelves sell faster, and for how long

## Other traps

- **Git LFS.** The farm and town models are stored that way. A normal download gives you tiny text files instead of models. Install Git LFS first. Their textures sit in a `textures` folder next door, so copy those too.
- **Install WeedsJS and KonstruktJS from the commits in the parts list,** not from `main`. Both change fast. Both say they work with Three.js 0.185.1 up to 0.189.
- WeedsJS and KonstruktJS are plain JavaScript and this game is TypeScript. They will need small type files.
- **Flowerbed is a headset game.** Its code is built on Meta's own kit, so read it for the ideas and numbers and write ours. The sounds copy straight over, with credit.
- River Morning and GTF mix licenses. Read the credit row before taking any model or sound.
- Poly Haven models come very detailed. Cut them down, and shrink textures to 1024 px or less.
- Never use a detailed model for physics. Use simple boxes.
