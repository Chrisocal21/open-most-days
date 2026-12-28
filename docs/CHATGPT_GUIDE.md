# What ChatGPT makes next

**Updated:** Dec 27, 2026. For ChatGPT, working with Chris. Part of the plan. The front page is [MASTER.md](../MASTER.md). This page replaces the older "what to make" notes wherever they disagree.

## Read this first

Open Most Days is a calm first-person farming game in the browser: modern-day small-town Midwest, realistic, worn but cared for, a little funny. It is a free project made for fun and learning, in a public repo.

**The goal right now is a game that works from start to finish.** You can do each job, and sell what comes out of it. Finer detail and more features come later. So:

- Make only what is on this page, from the top down. One job at a time.
- Good enough and finished beats perfect.
- If an idea is not on this page, write it in one line under "Ideas for later" at the bottom. Do not build it.
- Do not change code, tick tasks or change the build order. Claude Code puts things in the game.
- Chris's modular asset standard applies to every new asset: separate named movable/removable/customizable parts, usable openings and interiors, correct pivots and attachment points, independent cargo/props. Inspect the actual GLB, not just the preview, before marking it game-ready. Follow [ASSET_TRACKER.md](ASSET_TRACKER.md) and [vehicles/README.md](../vehicles/README.md). No new model or paid generation is authorized by a visual approval alone.

## Latest approved handoff

Read [CURRENT_HANDOFF.md](CURRENT_HANDOFF.md) and [PRODUCT_BLOCKERS.md](PRODUCT_BLOCKERS.md) before choosing a new reference. Chris approved the pickup reuse plan, not a new paid pickup model. Tess/Mae (one shared female body) is the highest-priority complex model candidate; its visual is already approved but official generation remains on hold. Cow, wheat, processing stations and packaging are also visually approved and held. The eight-unit bunkhouse has one raw Meshy export; do not generate it again. Fish are explicitly parked. The registry controls asset status; Chris chooses each official paid job and budget. Continue mockups one at a time without duplicating approved images.

## Meshy: parked fish reference list

Meshy costs credits, so it is only for things the game must have that we do not own, cannot find free, and cannot build well from simple shapes. Chris presses the button. The three fish references below have been approved visually but are parked until Chris explicitly selects them. No spending is authorized by this list. The hen (M1) is crossed off: Claude made the hens in code.

| | Model | Needed for | When |
|---|---|---|---|
| M2 | **Trout** | More fish (8.2) | Wait until the fishing step |
| M3 | **Largemouth bass** | More fish (8.2) | Wait until the fishing step |
| M4 | **Channel catfish** | More fish (8.2) | Wait until the fishing step |

### Settings for all three

- Realistic, and a single animal on its own. No base, no ground, no text.
- Export **GLB** with textures, 1K if there is a choice.
- About **2,000 triangles** for each fish.
- No bones or movements. The game moves them in code.
- Make one picture first, let Chris approve it, then turn that picture into the model. That saves credits.
- Write down the date, the prompt, and whether the Meshy plan was free or paid. The credits page needs it.

### Prompts to paste

**M2, trout**

> A realistic brown trout, whole body, straight and level, side view, mouth closed, fins slightly open. Olive-gold back, pale belly, dark and red spots. Plain light gray background, soft even light, no hook, no water, no text.

**M3, bass**

> A realistic largemouth bass, whole body, straight and level, side view, mouth closed, fins slightly open. Green back, dark uneven stripe along the side, pale belly. Plain light gray background, soft even light, no hook, no water, no text.

**M4, catfish**

> A realistic channel catfish, whole body, straight and level, side view, mouth closed, whiskers visible and fairly thick, forked tail. Slate gray back, pale belly, a few dark spots. Plain light gray background, soft even light, no hook, no water, no text.

## Without Meshy: do these in order

Each one is a single text file saved in `docs/`, unless it says otherwise.

### 1. Three new workers

**For:** two more farmhands (16.11) and somebody to fish for you (8.3).
**File:** `docs/NEW_WORKERS.md`

They use models we already own, so nobody needs a new body:

| Worker | Model we will use |
|---|---|
| Farmhand 2 and farmhand 3 | The farmhand in the game now, with other colours for the clothes and maybe another hat |
| The fishing worker | `fisherman` in Chris's library. It can walk, stand, talk and listen. |

For each, write: full name, age, two sentences on who they are, clothing colours, and 12 short lines they say while working (4 plain, 4 about the job, 2 about weather, 2 funny). They should sound different from Eli, Hal, Dale, Walt and Gus in [NPC_ROSTER.md](NPC_ROSTER.md).

### 2. Things to say when you walk up to someone

**For:** talking up close (16.12).
**File:** `docs/TALK_LINES.md`

Eight people: Eli (farmhand), Hal (market), Dale (hunter), Walt (butcher), Gus (smokehouse), and the three new workers. For each person:

- 3 hellos, 1 for evening, and 2 goodbyes
- 4 things the player can pick to say, up to 6 words each: one about the job, one about them, one asking for a tip, one just for fun
- 2 different answers to each, up to 25 words

A tip has to be true in the game. Safe ones: dry crops pause and never die, dried hides sell for more than raw ones, fillets sell for more than whole fish, smoked meat sells for more than twice as much, and a bear growls before it charges. No quests, no promises of features, no real brands.

### 3. Prices for the two stores

**For:** the farm supply store and the car and truck lot (17.1).
**File:** `docs/STORE_PRICES.md`

You start by hand and work up to machines. Suggest a price for each: tractor, plow, seeder, harvester, grain truck, grain trailer, flat trailer, farm cart, old pickup, better pickup, sedan, van, small motor boat and boat trailer. Add what each worker earns per game day, so that they can save up for their own vehicle.

What things cost now, to compare with:

| In the game now | Money |
|---|---|
| Vegetables | $1 to $2 each |
| Whole fish | Bluegill $4, pike $12 |
| Fresh cuts of meat | $4 to $12 |
| Smoked meat and fish | $10 to $30 |
| Dried hides | Rabbit $10, boar $24, deer $30, bear $120 |
| Hire the butcher / the smoker | $300 / $400, paid once |
| Buildings at Home | $450 to $1,500 |

Keep it to one table: thing, price, and one line on why. The first machine should feel close, and the harvester should feel like a big day. These are suggestions until Chris says yes.

### 4. Names and signs for the two stores

**For:** the same two stores (17.2, 17.3).
**Files:** the names go at the top of `docs/STORE_PRICES.md`. The signs are two PNG pictures.

Suggest 5 names for each store: local, dry, believable. No real companies. When Chris picks one of each, draw each sign flat and straight on, 2048 x 512, hand-painted on worn boards, with the words spelled right and nothing around it.

### 5. Three more fish, on paper

**For:** trout, bass and catfish (8.2).
**File:** `docs/MORE_FISH.md`

One table: where each is found (trout in the creek, bass in the lake, catfish deep down), how hard it pulls, how often it bites, best time of day, usual length, and a price for whole, fillet, grilled and smoked. Fit them around bluegill ($4, $6, $8, $10) and pike ($12, $18, $24, $30).

## Good to have: simple models made in code, no Meshy

Only after the five jobs above. Claude Code can build all of these itself, so nothing waits for them.

| Set | Pieces | Needed for |
|---|---|---|
| Plant house | Water channel 2 m long, channel stand, water tank, small pump, grow light | 18.7. This is being built next, so ask Chris before starting it. |

Rules for any model made in code:

- GLB, 1 unit is 1 metre, y is up, front faces +z, bottom at y = 0
- Under 1,500 triangles a piece, one shared 1K texture or plain colours
- Each piece is its own named object
- Our own shapes, or a free part with a written source and a license that allows a public project

## Do not make these. We have them.

- **People:** the farmhand, Hal, Walt, Gus, the hunter, a fisherman, and spare men and one woman for the town
- **Animals:** deer, rabbit, boar, bear, bluegill, pike
- **Crops:** tomato, corn, carrot, potato, onion, lettuce, strawberry
- **Vehicles:** all fifteen, in `vehicles/improved/`. The farmhand's pickup is approved. The rest need Chris's look, not new models.
- **Buildings:** farmhouse, barns, silo, coop, town buildings, and everything at Home
- **Things:** the supply crate, tools, rod, bow, pots, stew, jerky, the logo and the title picture

## Not now

Walk-in buildings, Vern and his garage, the diner, new townspeople, the delivery business, the ski hill, trains, more crops, bread and pie. They are good ideas and they are written down already.

## Handing things over

1. **Text files** go in `docs/` on GitHub, with exactly the names above. New files only. Do not edit files that are already there.
2. **Models and pictures** do not go on GitHub. Chris saves them in `assets-library/incoming/` on the computer. Claude Code checks them, makes them lighter and adds the credits.
3. With every model or picture, write three lines: what it is, how it was made (tool, plan and date), and the prompt.
4. Tell Chris it is ready. Chris says yes before it goes in the game.

## Ideas for later

One line each. Nothing here gets built until Chris asks.
