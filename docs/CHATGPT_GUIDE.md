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

## The top 5, in order

Asked for by Chris, Dec 27. Your farm is growing into a business: more farmhands, hunters and a fishing worker to hire, a place for them to live, and markets around the map owned by a neighbor family.

| | What | Who | Hands over |
|---|---|---|---|
| 1 | **The people you can hire** | ChatGPT, words | `docs/NEW_WORKERS.md` |
| 2 | **The Millers and their markets** | ChatGPT, words and two signs | `docs/MILLER_MARKETS.md` and two PNG pictures |
| 3 | **The bunkhouse** | ChatGPT, one picture | One PNG picture |
| 4 | **One new worker, a woman** | Meshy | GLB files |
| 5 | **Three fish** | Meshy | Three GLB files |

Claude Code does not have to wait for any of these to start building.

**Where these stand (Dec 27):** jobs 1 and 2 are written. The bunkhouse picture is approved, and one raw Meshy model of it exists, so do not make another. The woman worker (Tess and Mae) and the three fish have approved pictures only. Both are on hold: no Meshy until Chris picks them and the budget. If anything below disagrees with the latest approved handoff above, the handoff wins.

**Already in the game as stand-ins (Dec 27):** the bunkhouse, the Millers' two markets, and all the new people, with made-up names. Your work replaces them. The placeholders are: farmhands Cody and Russ, hunters Ray and Wes, fishing workers Otis and Lyle, Tom Miller in town, Marlene Miller at the farm, and Boyd and Len, who hunt for themselves. The signs say MILLER'S MARKET and MILLER FARM STAND. You may keep any of these or write better ones. Hand over the files below as planned. Claude Code puts them in.

### 1. The people you can hire

**File:** `docs/NEW_WORKERS.md`

Six people. Eli (farmhand) and Dale (hunter) are already in the game.

| Who | Body we will use |
|---|---|
| Farmhand 2, a man | The farmhand in the game, with other clothes colours and maybe another hat |
| Farmhand 3, a woman | The new worker from job 4 |
| Hunter 2, a man | The hunter in the game, with other colours |
| Hunter 3, a woman | The new worker from job 4, with other colours |
| Fishing worker 1 | `fisherman` in Chris's library |
| Fishing worker 2 | The same `fisherman`, with other colours |

For each one, write:

- Full name, age, and two sentences on who they are
- Clothes colours: hat, shirt or coat, trousers, boots
- One thing they are good at, in plain words, such as "walks faster" or "carries more". Small and useful, never a penalty.
- What it costs to hire them, once. Hiring the butcher is $300 and the smoker is $400, so stay between $200 and $900. These are suggestions until Chris says yes.
- 8 short lines they say while working: 3 plain, 3 about the job, 2 funny

They should sound different from each other, and from Eli, Hal, Dale, Walt and Gus in [NPC_ROSTER.md](NPC_ROSTER.md).

### 2. The Millers and their markets

**File:** `docs/MILLER_MARKETS.md`, and two PNG signs.

The Millers already own the East Field and the Back Forty, with a big house, a barn and silos beside the highway. They now own two markets as well: one in town at the Crossroads, and one by their farm. The player's own market at Home stays the player's.

Write:

- The family: 4 people, with full names, ages and one sentence each. Marlene Miller in [NPC_ROSTER.md](NPC_ROSTER.md) is one of them. Say who runs which market.
- 3 names for each market. Local, dry, believable. No real companies.
- What each market buys, and which few things it pays a bit more for, so that there is a reason to go to one and not the other. Use only what the game has now: the seven crops, eggs, fish and fillets, fresh cuts, smoked meat and dried hides.
- 6 short lines for whoever stands at each counter
- Two hunters who work for themselves and sell to the Millers: full name, one sentence and 4 lines each. They are not for hire.

The Millers are friendly rivals, not villains. When Chris has picked the names, draw each sign flat and straight on, 2048 x 512, hand-painted on worn boards, words spelled right, nothing around it.

### 3. The bunkhouse

**One picture**, so that Claude Code can build it in code. Not a Meshy model. Paste this:

> A realistic concept picture of a farm workers' bunkhouse in the modern-day rural Midwest: a long, simple two-storey building with eight small apartments, four up and four down. Weathered cream boards, dull red metal roof, an outside wooden stair at one end, a covered porch along both floors, one door and one window for each apartment, numbers on the doors. Boots by a door, a few folding chairs, a gravel yard in front. Worn but cared for. Calm overcast daylight. Seen from a front corner at eye level, whole building in view. No people, no cars, no brands.

Then list under the picture, in a text message to Chris: how wide, deep and tall it should be in metres, and the main colours.

### 4. Meshy: one new worker, a woman

**Why it is worth the credits:** every farmhand and hunter in the game now shares one man's body. The spare people in the library can only stand, walk and talk, so they cannot do field work. One more body, in different colours, covers several new hires.

**Prompt for the picture:**

> A realistic woman farm worker, about 35, whole body, front view, standing straight, arms held slightly out from the body, hands open and empty. Hair tied back low, plain worn canvas work jacket over a cream shirt, faded work jeans, brown leather boots. Practical and friendly. Plain light gray background, soft even light. No hat, no gloves, no tools, no bag, no logos, no text.

No hat, so that the game can put different hats on her.

- Make the picture first, and let Chris approve it. Then turn it into the model, at about **10,000 triangles**.
- Give her bones **the same way the farmhand was made**, so that she may be able to use the moves he already has.
- Export only **walking, running and idle**. Do not pay for digging, planting, watering or picking until Claude Code has tried the farmhand's moves on her.

### 5. Meshy: three fish (parked)

**Why:** the lake and creek only have two kinds, and people who fish for a living need more to catch.

| | Model | Needed for | When |
|---|---|---|---|
| M2 | **Trout** | More fish (8.2) | After the new worker |
| M3 | **Largemouth bass** | More fish (8.2) | After the new worker |
| M4 | **Channel catfish** | More fish (8.2) | After the new worker |

#### Settings for all three

- Realistic, and a single animal on its own. No base, no ground, no text.
- Export **GLB** with textures, 1K if there is a choice.
- About **2,000 triangles** for each fish.
- No bones or movements. The game moves them in code.
- Make one picture first, let Chris approve it, then turn that picture into the model. That saves credits.
- Write down the date, the prompt, and whether the Meshy plan was free or paid. The credits page needs it.

#### Prompts to paste

**M2, trout**

> A realistic brown trout, whole body, straight and level, side view, mouth closed, fins slightly open. Olive-gold back, pale belly, dark and red spots. Plain light gray background, soft even light, no hook, no water, no text.

**M3, bass**

> A realistic largemouth bass, whole body, straight and level, side view, mouth closed, fins slightly open. Green back, dark uneven stripe along the side, pale belly. Plain light gray background, soft even light, no hook, no water, no text.

**M4, catfish**

> A realistic channel catfish, whole body, straight and level, side view, mouth closed, whiskers visible and fairly thick, forked tail. Slate gray back, pale belly, a few dark spots. Plain light gray background, soft even light, no hook, no water, no text.

### The rules for Meshy

It costs credits, so it is only for things the game must have that we do not own, cannot find free, and cannot build well from simple shapes. Chris presses the button. Jobs 4 and 5 are the whole list. The hen (M1) is crossed off: Claude made the hens in code.

## After the top 5: words only, no Meshy

Each one is a single text file saved in `docs/`, unless it says otherwise.

### 6. Things to say when you walk up to someone

**For:** talking up close (16.12).
**File:** `docs/TALK_LINES.md`

Eleven people: Eli (farmhand), Hal (market), Dale (hunter), Walt (butcher), Gus (smokehouse), and the six new workers from job 1. For each person:

- 3 hellos, 1 for evening, and 2 goodbyes
- 4 things the player can pick to say, up to 6 words each: one about the job, one about them, one asking for a tip, one just for fun
- 2 different answers to each, up to 25 words

A tip has to be true in the game. Safe ones: dry crops pause and never die, dried hides sell for more than raw ones, fillets sell for more than whole fish, smoked meat sells for more than twice as much, and a bear growls before it charges. No quests, no promises of features, no real brands.

### 7. Prices for the two stores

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

### 8. Names and signs for the two stores

**For:** the same two stores (17.2, 17.3).
**Files:** the names go at the top of `docs/STORE_PRICES.md`. The signs are two PNG pictures.

Suggest 5 names for each store: local, dry, believable. No real companies. When Chris picks one of each, draw each sign flat and straight on, 2048 x 512, hand-painted on worn boards, with the words spelled right and nothing around it.

### 9. Three more fish, on paper

**For:** trout, bass and catfish (8.2).
**File:** `docs/MORE_FISH.md`

One table: where each is found (trout in the creek, bass in the lake, catfish deep down), how hard it pulls, how often it bites, best time of day, usual length, and a price for whole, fillet, grilled and smoked. Fit them around bluegill ($4, $6, $8, $10) and pike ($12, $18, $24, $30).

## Good to have: simple models made in code, no Meshy

Only after the jobs above. Claude Code can build all of these itself, so nothing waits for them.

| Set | Pieces | Needed for |
|---|---|---|
| Plant house | Water channel 2 m long, channel stand, water tank, small pump, grow light | Already built in code (18.7). Skip it unless Chris asks. |

Rules for any model made in code:

- GLB, 1 unit is 1 metre, y is up, front faces +z, bottom at y = 0
- Under 1,500 triangles a piece, one shared 1K texture or plain colours
- Each piece is its own named object
- Our own shapes, or a free part with a written source and a license that allows a public project

## Do not make these. We have them.

- **People:** the farmhand, Hal, Walt, Gus, the hunter, a fisherman, and spare men and one woman for the town and the markets
- **Animals:** deer, rabbit, boar, bear, bluegill, pike
- **Crops:** tomato, corn, carrot, potato, onion, lettuce, strawberry
- **Vehicles:** all fifteen, in `vehicles/improved/`. The farmhand's pickup is approved. The rest need Chris's look, not new models.
- **Buildings:** farmhouse, barns, silo, coop, town buildings, and everything at Home
- **Things:** the supply crate, tools, rod, bow, pots, stew, jerky, the logo and the title picture

## Not now

Walk-in buildings, Vern and his garage, the diner, townspeople who are not in the top 5, the delivery business, the ski hill, trains, more crops, bread and pie. They are good ideas and they are written down already.

## Handing things over

1. **Text files** go in `docs/` on GitHub, with exactly the names above. New files only. Do not edit files that are already there.
2. **Models and pictures** do not go on GitHub. Chris saves them in `assets-library/incoming/` on the computer. Claude Code checks them, makes them lighter and adds the credits.
3. With every model or picture, write three lines: what it is, how it was made (tool, plan and date), and the prompt.
4. Tell Chris it is ready. Chris says yes before it goes in the game.

## Ideas for later

One line each. Nothing here gets built until Chris asks.
