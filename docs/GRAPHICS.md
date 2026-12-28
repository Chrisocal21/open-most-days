# Graphics plan

What would make the game look better, in what order, and what to leave alone. Part of the plan. The front page is [MASTER.md](../MASTER.md).

**Written:** Dec 27, 2026, by the Forge, from Chris's list of twelve graphics techniques
**Checked against:** the code at commit `b36059c`. The code was read, not run.
**Status:** Chris said yes to the order on Dec 27. 15.9 is built and waits for his look. 15.5 goes with photography (9.20), 15.10 with the worker equipment (19.9), and 15.11 comes last. The part about Least Concern at the end is ideas only.
**File names:** anything starting with `land/`, `farm/` or `world/` is inside `game/src/`

## The short version

- The game already has most of what makes a game look good. This is polish, not repair.
- Four things are worth doing: **glowing crop leaves, machine dust, bumps on people, and a photo mode that gets all the expensive effects**
- **Do not jump the line.** 27 built things are waiting for Chris to look, and making the game work from start to finish comes first. The leaves are small enough to fit in anytime. The rest waits.

## What it already has

| Technique | Where |
|---|---|
| Color grade that changes with the sun | `land/render/grade.ts`, `land/world/lighting.ts` |
| Sky that lights the world and shows in the water | `land/world/sky.ts` |
| Soft shadows, sharp up close and still there far away | `land/world/sky.ts` |
| Bumps and shine on the ground and bark | `land/world/ground.ts`, `land/plants/material.ts` |
| Sun glowing through trees and grass | `land/plants/material.ts`, `land/plants/grass.ts` |
| Haze that glows toward the sun, and morning mist | `land/world/sky.ts` |
| A true mirror on the lake, on High only | `land/world/lake.ts` |
| Smoke and sprinkler water | `farm/smokeView.ts`, `farm/sprinklerView.ts` |

## How much room there is

Almost none on Low, which is what the laptop runs.

| F9 film, laptop, Low, Dec 27 | |
|---|---|
| Average | 66 fps |
| Slowest place, Big Woods | 57 fps |
| Slowest 1% | 26 fps |

**Since then the home field got twice as big (18.10).** Full of grown crops it runs at 41 to 53 fps on Low, so the field is now the place to test anything new.

That was a new farm, without the bunkhouse, Owen and Tess, or every home base building. So on Low, anything new has to be close to free.

---

## The tasks

Numbers continue from Phase 15 in [TASKS.md](TASKS.md).

### 15.9 Sun through the crop leaves

**Built Dec 27, waiting for Chris to look.** The garden glows at 0.22 and the neighbors' fields at 0.18, less than the grass at 0.3: at full strength the whole home field went yellow. Checked in pictures at sunset, in the morning by the barn, and in the hydroponic house. It ignores shadows, so a neighbor's corn in the shade of a mountain still glows a little. **Its speed is not timed:** another program was using the graphics chip.

Late in the day, look toward the sun. The trees and grass light up. The corn next to them does not.

- **Who:** Claude Code
- **Copy the idea from:** `shine` in `land/plants/grass.ts`
- **Put it on:** `leafMat` in `farm/gardenView.ts`. The tomato, corn, root and salad plants in the garden share it. Then the field rows and the close-up corn and sunflowers in `world/crops.ts`.
- **Get the sun from:** `plants.light` in `land/index.ts`. It is not handed out of the land code yet, so pass it along. Do not make a second copy.
- **Keep it cheap:** work it out per corner of each leaf, not per pixel
- **Keep it quiet:** no stronger than the grass. `LOOK.md` says no heavy glow.
- **Keep:** the highlight a garden plant gets when you aim at it. It uses the same slot, so add to it. Do not replace it.
- **Trap:** this glow ignores shadows. Check a plant in the shade of the barn, and the hydroponic house, whose plants share the same leaf.
- **Quality:** all three
- **Done when:** at 7 in the evening, looking toward the sun, the corn looks like it belongs with the grass, and Chris says yes

### 15.10 Dust behind the machines

- **Who:** Claude Code
- **Reuse:** the soft puffs in `farm/smokeView.ts`
- **When:** the tractor is moving with the plow or seeder down, and the harvester is cutting. The speeds are already in `farm/farmhand.ts`.
- **Color:** soil brown for the tractor, pale straw for the harvester
- **Not on wet ground.** No dust where the sprinklers just ran.
- **It is only a picture.** Nothing in the rules or the save changes.
- **Quality:** all three, with fewer puffs on Low
- **Done when:** you can tell from the farmhouse that somebody is working the field

### 15.11 Bumps on the people you stand next to

Workers have a color picture and nothing else, so cloth, skin and leather all catch light the same way.

- **Who:** Claude Code, on the laptop. The full-size originals are only there, in `assets-library`.
- **Start with one:** the farmhand. Owen, Tess and the hunter are made from the same body, so one file improves four people.
- **Trap:** the bumps get thrown away in **two** places. Fix both, or nothing will change.
  1. The build scripts: `tools/farmhand/farmhand.mjs`, and `butcher.mjs`, `clerk.mjs` and `smoker.mjs` in `tools/market`
  2. The loading code: `farm/crewView.ts` and `farm/clerkView.ts` make a new material and keep only the color
- **Check first** that the original download has a bump picture. If it does not, stop and tell Chris.
- **Size:** 512 pixels is plenty
- **Quality:** Medium and High only. On Low, do not even load it. That means it will not show on the laptop at its usual setting, so judge it on the gaming PC.
- **Done when:** Chris stands next to Eli, old and new, and can see the difference. If he cannot, take it out.

**Good right now, for free:** keep the bump and shine pictures when the El Cajon, the bunkhouse and the new woman worker come in. Keeping them is easy. Going back for them is not.

### 15.5 Photo mode (already on the list)

**This is where the expensive effects belong.** The picture is standing still, so it can take a whole second to draw and nobody loses a frame.

- Soft dark corners where things touch: `GTAONode.js`
- Sunbeams: `GodraysNode.js`
- Blurry background, like a real lens: `DepthOfFieldNode.js`
- The lake mirror, even on Low
- **Chris's own looks.** He is a photographer. He grades one screenshot, saves the look as a `.cube` file, and the game loads it with `LUTCubeLoader.js` and `Lut3DNode.js`.

All of these come with the Three.js version we already have. Nothing to install.

---

## Leave these out

| Idea | Why not |
|---|---|
| Motion blur | It costs every pixel, and this is a calm game |
| Live soft corners or sunbeams while playing | Too heavy for the laptop. Photo mode only. |
| Bumps on the buildings | The 19 building pictures would need 19 more. That is about 25 MB of graphics memory on Low and 100 MB on the others. |
| Soft corners painted into the building models | 83% of the barn is made of triangles over 1.5 m long, so the dark would smear across whole walls |
| A sky photo | Our sky moves with the clock. A photo would not. |
| The lake mirror on Low or Medium while playing | It draws the world a second time |
| Full light-through-skin | The cheap leaf trick is enough. Nobody will notice on a face. |

## If we need speed back

`world/buildings.ts` works out the dirt on the walls with live noise, for every pixel of every building. A small noise picture would do the same job. It may only help a little, so time it at Home, and put it back if nothing changes.

---

## Rules for this work

These are already in [RULES.md](RULES.md). They matter most here.

- One task, then stop
- Two or three small pictures. Chris judges the look.
- Run the F9 film **once, before the push.** Not before and after every task.
- If it fails 60 fps, make it lighter or take it out

---

## What Least Concern has that we could use

Checked Dec 27 at its commit `f1d23b3`, by reading the code. Nothing was run. Our land, sky, water and shadows are already better than what is there, and it has no code for 15.5, 15.9, 15.10 or 15.11. Its own last logged run was 44 to 52 fps on the laptop, so nothing in it is proven at 60. File names are inside `leastconcern/game/src/`.

**Ideas only. Chris has not said yes to any of these.**

| | What | Where | Cost | Watch out for |
|---|---|---|---|---|
| 1 | **Rain,** with a gray sky and closer fog. Goes with 3.4, rain waters the beds | `world/weather.ts`, `core/daynight.ts` | Its log says no change in rain. Not measured here | Its roof check needs a physics library. The sky part has to be rewritten for ours |
| 2 | **Cheaper light on the grass,** for more speed | `world/groundCover.ts`, line 99 | There, plants went from about 30 to 38 fps | Our sky lights the grass in a way the cheap light may ignore, so the grass could go dark. Compare pictures, and time it |
| 3 | **The fisherman:** he fishes, walks, and turns to talk to you. Goes with 8.3 | `world/fisherman.ts` | Not known | Take out the physics |
| 4 | **A heron and circling birds** | `world/birds.ts` | Not known, probably small | The shapes are placeholders |
| 5 | **Flickering firelight.** Goes with camping, 9.19 | `building/structures.ts`, line 337 | Not known | Adding or removing a light makes every material rebuild. Keep it, and turn it down to 0 |

**Leave there:** the sea, the island, the raiders, and its trees and ground, which would be a step back. **Before copying any model or picture,** check that its source is written down. Several in its credits are not.

---

## To paste

Parts 1 and 2 are done. They stay here as a record.

**1. Into `docs/TASKS.md`, at the end of Phase 15, once Chris says yes.** Then run `node tools/tracker.mjs`.

```
- [ ] 15.9 Sun glows through the crop leaves, like it does through the trees and grass. Plan: `GRAPHICS.md`
- [ ] 15.10 Dust behind the tractor and the harvester. Plan: `GRAPHICS.md`
- [ ] 15.11 Bumps on the people you stand next to, on Medium and High. Plan: `GRAPHICS.md`
```

**2. To start the first one, in a new Claude Code chat:**

```
Read START_HERE.md, docs/RULES.md and docs/GRAPHICS.md.
Do task 15.9 only: sun through the crop leaves.
Tell me your plan in five lines or fewer and wait for my yes.
Keep the testing light. Stop when it is ready for me to look.
```

**3. The commit message:**

```
[claude] Sun glows through the crop leaves
```
