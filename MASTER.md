# Open Most Days: Master File

**By:** Chris O'Connell, Probably Fine Studios
**Date:** Dec 26, 2026
**This one file is the whole plan.** Rules, to-do list, design, look, parts and history.

> OPEN MOST DAYS
> If nobody's here, leave money in the box.

Modern day, small-town Midwest. You grow it, catch it, hunt it and build it by hand, while your farmhand works the big fields. You carry it to a roadside stand, and it sells on its own. One world, one save, and it keeps getting bigger. Free forever.

---

## Claude Code: do this first

If this text was pasted into the chat, save all of it, word for word, as `MASTER.md` in this folder. If `MASTER.md` is already here, skip that.

Then make these four small files and stop:

1. `AGENTS.md`: "Read MASTER.md, Part 1, before doing anything. It holds all the rules. Then find your task in Part 2."
2. `CLAUDE.md`: "@AGENTS.md"
3. `.github/copilot-instructions.md`: "Follow AGENTS.md. Explain code to Chris in plain words, three sentences or fewer. Make small edits only when he asks. No emojis."
4. `CREDITS.md`: a title, the rule from Part 8, and an empty "In the game now" table

Run `git init` if this is not a repo yet. Ask Chris before making anything on GitHub. Then tell him you are ready for task 0.2.

---

## What is in here

| Part | What it is |
|---|---|
| 1 | The rules every AI tool follows |
| 2 | The to-do list and percent done |
| 3 | What the game is, and the map |
| 4 | The look |
| 5 | Speed limits, traps and exact file names |
| 6 | Every part we can borrow, and the license rules |
| 7 | What is decided and what is not |
| 8 | Who to credit |
| 9 | History and loose ideas |

**The three moments that matter**

1. **End of 0.2:** is the new land smooth on the laptop?
2. **End of Phase 0:** does the farm look like it belongs next to the rusty truck?
3. **End of Phase 1:** is 20 minutes of growing tomatoes relaxing, or is it work?

If any answer is bad, stop and bring it back to the planning chat.

---

# Part 1: The Rules

## The game

**Open Most Days.** A free first-person farming game in the browser, by Probably Fine Studios. Modern day Midwest. The garden is planted and picked by hand, one at a time. A farmhand works the big fields. A roadside stand sells it while you do something else. One map that expands. Calm, warm, a little worn out. No monsters.

It is built from Chris's own games and from free, openly licensed parts, joined by our own code.

## Read before you start

1. **Part 2:** find your task. Do only that one.
2. **Part 5:** speed limits and traps. Read it before touching the land, the buildings, saving or the train.
3. **Part 6:** only when your task borrows something.
4. **Part 4:** only when your task changes how something looks.
5. **Part 3:** when you need to know how a feature is meant to feel.

If two things disagree: Chris wins, then the live code, then Part 1, then Part 2, then the rest.

## Lanes

| Tool | Does | Does not |
|---|---|---|
| Claude Code | Builds features and structure | Start the next task without a yes |
| Codex | Reviews, tests, fixes bugs it can show | Add features or restyle code |
| Copilot | Explains code, small edits Chris asks for | Change how the game works |

- Claim a task in Part 2 before you start: `[claude]`, `[codex]` or `[copilot]`
- Never edit a file another tool is working on
- Start commit messages with your tag, for example `[claude] Add the hoe`
- If you disagree with another tool, write it in the handoff notes and ask Chris

## Working with Chris

- He is new to coding. Short, plain answers. Lead with the answer.
- One step at a time, one question at a time
- Put commit messages and commands in a copy-paste box
- No emojis
- Say so before you remove or change anything that already works
- End every task with: what changed, what to look at, what is next. Under 10 lines.

## Technical choices (settled)

| Thing | Choice |
|---|---|
| Starting point | A copy of the `game` folder from Least Concern |
| Language | TypeScript, strict |
| Build tool | Vite with pnpm, **port 3001** |
| 3D | Three.js, **pinned to 0.186.1** |
| Renderer | `WebGPURenderer` from `three/webgpu`. One renderer only. |
| Physics | Rapier, the version Least Concern uses |
| Tests | Vitest |
| Saves | The player's own browser |
| Hosting | Vercel, project `open-most-days`. Every push to `main` on github.com/Chrisocal21/open-most-days goes live. |
| React, accounts, servers, databases | None |

Do not upgrade, add or swap a library without asking Chris.

## Hard rules

1. **Build only the current phase.** No parked code for later phases.
2. **The hands rule.** Every job in the game can run itself. Doing it by hand is the fun choice, never a chore you are stuck with. The garden starts out by hand, and your farmhand works the big fields. Changed by Chris, Dec 26.
3. **Nothing is lost for good.** Dry crops pause. Rabbits nibble. No wipeouts.
4. **Old saves always load.** Land that exists never moves, changes shape or gets a new seed.
5. **The laptop is the judge.** At least 60 fps there. Run F9 before and after anything visual. If it fails, make it lighter or take it out.
6. **Growth, selling and refunds are pure functions with tests.** Losing a harvest or doubling cash is the worst bug this game can have.
7. **Rules and looks stay in separate files.** Sizes, costs and prices in one, meshes and textures in another.
8. **Never say something works unless you ran it.** If you could not see it on screen, say that.

## Borrowing rules

1. Look in this order: Chris's own games, then the free parts already in Part 6, then something new. For anything done by hand, prefer a free repo that has already tested the feel and the physics.
2. Take the smallest useful piece and rewrite it to fit. That is how it becomes ours.
3. **Making it ours does not remove the credit.** Put a comment at the top saying where it came from, who made it and the license. Save the license text in `licenses/`. Add a line to `CREDITS.md` in the same commit.
4. **This repo is public. Only clean files go in.** A model or texture with no written source stays out, even if it came from another game of ours.
5. **No license means no.** A public repo is not permission.
6. No real brands, logos, railroads or car makes
7. **Do not spend Meshy tokens on this game.** Models Chris already made are fine.

## A task is done when

- [ ] Type check, tests and build pass
- [ ] It runs on port 3001 with no errors in the browser console
- [ ] Chris has seen it and said yes
- [ ] The task is ticked in Part 2, the numbers at the top of Part 2 are updated, and there is a handoff note

## End of a session

Give Chris a short summary he can paste into his planning chat: done, broken, fps on the laptop, next task, one question if there is one.

## Claude Code only

- You are the builder.
- Before writing code, tell Chris your plan in five lines or fewer and wait for a yes.
- When a task borrows a part, open the real file at the commit in Part 6 first. Do not write it from memory.
- Chris's other games are usually in folders next to this one. Read from them. Never change them.

---

# Part 2: The Tasks

**Updated:** Dec 26, 2026
**Game build:** 1% (1/121). Another 26 are built or partly built and waiting for Chris to look.
**Now:** Farming comes first. The world building is on hold.

**The early game (Chris, Dec 26):** plant, grow, farm and sell, with the money coming in on its own. All of it can run itself. You step in and do it by hand when you feel like it.

**Next up, in Chris's order.** One at a time, stop after each so he can look.

1. The first tomatoes: dig, plant, water, grow, pick (1.1 to 1.6). Built, waiting for his look.
2. Sell them at the stand (1.7 and 1.8). Built, waiting for his look.
3. The farmhand, the tractor and the job menu (Phase 16). Basic version built, with corn, carrots, potatoes and onions in the field and tomatoes, lettuce and strawberries in the garden, waiting for his look.
4. Planters and hydroponics that hook together, plant houses and supply drops (Phase 7). Basic planters built, waiting for his look.
5. Cooking beside the stand, and fishing off the docks (Food map, 8.1 and 8.3). Basic versions built, waiting for his look.
6. Hunting, skinning and clothes made from furs, with a hunter who does it for you (Phase 9). Basic version built, waiting for his look.
7. A store worker at the market (13.4). Built, waiting for his look: Hal, by the cash box. Other people from Project Baja are ready too: they stand and talk well, but their walk has bad bone weights.
8. A butcher shop past the kitchen and a Supply line page on J (9.13). Asked for by Chris, Dec 26. Built, waiting for his look. Other businesses that use up the bones, fat and hides come after: tannery, fertilizer.
9. A phone on J, in place of the farm menu: Jobs, Supply line, Hunter, Clothes, Money, Map and Weather. Built, waiting for his look. A bigger screen on a computer in the farmhouse comes later.
10. A smokehouse past the hide racks (9.14): jerky, bacon, and smoked roasts, chops, ribs and fish. Built, waiting for his look.
11. On hold, Chris said skip it for now: a working chicken coop: hens, feeding and eggs to sell (14.2 and 14.6). Asked for by Chris, Dec 26. The coop stands at Home. The chicken model is 41 MB with no bones, so it needs a lighter copy and movement made in code. Chris must say where it came from first.
12. The bear and bear suit (9.12). Built, waiting for his look. He knows the model's source is unsure and chose to keep it (Dec 27).
13. The farmhand fishing, then plant houses.

**Done ahead of the stand:** the F9 film and report (2.12), and automatic graphics. Chris asked for them on Dec 26 so he can send the game to people.

**On hold until the farm is fun:** ski hill (Phase 12), strip malls (Phase 13), the rest of the farm animals (Phase 14).

| Phase | Done | Built, waiting for a look | Percent |
|---|---|---|---|
| Phase 0: Prove it | 1/11 | 3 | 9% |
| Phase 1: One crop, the whole loop | 0/9 | 6 | 0% |
| Phase 2: The first square mile | 0/12 | 7 | 0% |
| Phase 3: A real garden | 0/7 |  | 0% |
| Phase 4: Building | 0/7 |  | 0% |
| Phase 5: More land | 0/7 |  | 0% |
| Phase 6: The train stop | 0/5 |  | 0% |
| Phase 7: Better ways to grow | 0/9 |  | 0% |
| Phase 8: Fishing | 0/5 | 2 | 0% |
| Phase 9: Hunting | 0/12 | 7 | 0% |
| Phase 10: The second square mile | 0/4 |  | 0% |
| Phase 11: Give it away | 0/5 |  | 0% |
| Phase 12: The ski hill | 0/7 |  | 0% |
| Phase 13: Town shops | 0/5 |  | 0% |
| Phase 14: Animals | 0/7 | 1 | 0% |
| Phase 15: The look and the sound | 0/5 |  | 0% |
| Phase 16: The farmhand and the fields | 0/7 |  | 0% |

**Tick a box only when it works in the game and Chris has seen it.**

Claim a task by putting your tag on it. Do one, then stop. Phase 0 and 1 are written out in full. Later phases get written out when we reach them.

## Phase 0: Prove it

### [x] 0.1 The Least Concern speed number (done)
- **Who:** Chris
- Dec 26, 2026, on the laptop: 55 to 64 fps at normal size, 44 to 52 at the harder setting

### [ ] 0.2 Try the new land on the laptop [claude]
- **Set up, waiting for Chris's three fps results**
- **Who:** Claude Code sets it up, Chris looks
- Get Valley Landscape (part L1) into a folder **next to** this repo, not inside it, at the commit in the parts list
- Add a small fps number to its demo page. Change nothing else.
- Chris walks it on the laptop at `?tier=low`, `?tier=medium` and `?tier=high`. Press G for walking height.
- **Done when:** three fps numbers are written in Part 5
- **If even low is under 60:** stop. Tell Chris. The backup plan is in Part 5.

### [ ] 0.3 Copy the base
- **Who:** Claude Code
- **Wait for:** Least Concern's speed work to be finished
- Copy only the `game` folder from Least Concern into this repo. Leave the original alone.
- **Do not copy `assets-library`.** It is about 1 GB, and some of it has no written source.
- Keep `game/LICENSE` and everything in `game/licenses`. Bring over the matching lines from its `CREDITS.md`.
- **Done when:** the copy runs on port 3001 and plays the same as the original

### [ ] 0.4 Make a clean list
- **Who:** Claude Code
- List every model in the copy whose credit line has no source, or says "source still to note"
- Chris writes in which Meshy plan made each one. Anything nobody can explain comes out.
- **Done when:** every model left has a source in `CREDITS.md`

### [ ] 0.5 Take out the survival game
- **Who:** Claude Code
- Out: hollows, raiders, night guard, fisherman, resort, landing, caves, surf, beach finds, loot crates, story, wolves, boars
- Turn off hunger, thirst and dying
- Keep: walking, building, bow, fishing, rain, day and night, footsteps, backpack, chest, saving, F9, deer, rabbits, chickens
- One commit per thing removed, so any of them can be undone
- **Done when:** Chris can walk around for ten minutes and nothing bothers him

### [ ] 0.6 Its own name and its own saves
- **Who:** Claude Code
- Change the title to Open Most Days
- Rename every browser save key. See "Saves" in Part 5. Some still say `island-survival`.
- **Done when:** a save here does not show up in Least Concern, and the other way around

### [ ] 0.7 Put the new land in [claude]
- **Moved ahead of 0.3 by Chris, Dec 26.** The land and walking are in `game/`. The rest of Least Concern joins it in 0.3.
- **Who:** Claude Code
- Swap the island for Valley Landscape. One renderer, one scene.
- Walking, building, animals, fishing and plants all ask the new land for height and water
- **Done when:** Chris can walk to the lake, and F9 has been run

### [ ] 0.8 Worn textures [claude]
- **Moved ahead of 0.3 by Chris, Dec 26.** Built with `tools/buildings`. Waiting for his look.
- **Who:** Claude Code
- Follow the aging recipe in Part 4
- Make worn copies of the shared textures for the farmhouse, barn, silo and coop, with a script that can be run again
- **Done when:** they match the aging test picture. If `docs/art-reference/aging-test.jpg` is not there, ask Chris for it.

### [ ] 0.9 The farmyard [claude]
- **Moved ahead of 0.3 by Chris, Dec 26.** The four buildings stand at Home. The tomato bed waits for planting.
- **Who:** Claude Code
- Farmhouse, barn, silo and coop in a field, in evening light, with one bed of tomatoes from WeedsJS in front
- **Done when:** Chris says it belongs next to his rusty truck

### [ ] 0.10 Review
- **Who:** Codex
- Check saving, the land swap and what was taken out. Write a test that an old save still loads.
- **Done when:** problems are listed and real bugs are fixed

### [ ] 0.11 The laptop check
- **Who:** Chris
- Run F9 on the laptop with 1 bed, then with 40
- **Done when:** the numbers are in Part 5

**Stop here.** Bring the numbers and a screenshot back to the planning chat.

## Phase 1: One crop, the whole loop

**Moved ahead of the rest of Phase 0 by Chris, Dec 26.**

### [ ] 1.1 Hands and a hoe [claude]
- Built, waiting for his look
- **Who:** Claude Code
- Use Chris's hands from Zombie Siege (C2), with work gloves on them
- Build a hoe. Swing it at the ground and a bed appears, one square at a time.
- **Done when:** digging ten squares feels good

### [ ] 1.2 Plant one seed at a time [claude]
- Built, waiting for his look
- **Who:** Claude Code
- Hold seeds. Aim at a square. Press once, one seed goes in.
- **Done when:** Chris can plant a neat row without thinking about it

### [ ] 1.3 Water it [claude]
- Built, waiting for his look
- **Who:** Claude Code
- A watering can that pours where you aim. Soil goes dark, then dries over 11 game hours.
- Look at how Flowerbed (G2) does the pour before writing ours
- **Done when:** you can tell which squares are dry from standing height

### [ ] 1.4 It grows [claude]
- Built, waiting for his look. The growth rule has tests.
- **Who:** Claude Code
- Clear stages from sprout to ripe, in 12 to 18 game hours. It only grows while damp. Dry means paused, never dead.
- **Done when:** the growth rule has tests, and Chris can see each stage

### [ ] 1.5 Pick each tomato [claude]
- Built, waiting for his look. 15 on a plant, and each one grows back.
- **Who:** Claude Code
- Reach out and take one tomato. The plant stays and makes more.
- **Done when:** every tomato picked is one less on the vine

### [ ] 1.6 The basket [claude]
- Built, waiting for his look. It holds 40, and the garden and basket are saved in the browser.
- **Who:** Claude Code
- Carry a basket. You can see it fill up.
- **Done when:** a full basket looks full

### [ ] 1.7 The stand [claude]
- Built, waiting for his look. By Home's drive at the highway. Holds 60, sells one every 6 seconds, $1 each.
- **Who:** Claude Code
- Put tomatoes on a shelf by hand. They sell one at a time. Cash waits in the box.
- **Done when:** Chris stocks it, walks away, comes back, and there is money

### [ ] 1.8 It sells while you are gone [claude]
- Built and tested, waiting for his look.
- **Who:** Claude Code
- When the game loads, work out how long you were away and sell that much. Never more than was on the shelf. If the clock went backwards, count it as zero.
- **Done when:** tests cover an hour, a week, an empty shelf and a clock that went backwards

### [ ] 1.9 Review
- **Who:** Codex
- Try to break the money: reload in the middle of a sale, change the computer clock, fill the basket past full
- **Done when:** cash and stock always add up

**Stop here.** Play for 20 minutes. Relaxing, or work?

## Phase 2: The first square mile

- [ ] 2.1 Shape the land: lake, river, creek, flat ground at Home. [claude] Built early at Chris's request, waiting for his look.
- [ ] 2.2 The highway with light traffic, gravel driveway, power lines, mailbox, fences. [claude] All in but the traffic.
- [ ] 2.3 The railroad beside it, with one freight train rolling through. Run F9 while it passes. [claude] The track and its bridge are in, the train is not.
- [ ] 2.4 Split the land into 16 forties, each with an owner
- [ ] 2.5 The Crossroads: diner, seed store, lumber yard, a few houses. [claude] Built, waiting for his look.
- [ ] 2.6 Bridge 1, the footbridge you build
- [ ] 2.7 Bridges 2 and 3, closed until you repair them
- [ ] 2.8 The map: M opens a 3D model of the square mile with pins, a you-are-here arrow and Go there. [claude] Built, waiting for his look. The phone around it comes later.
- [ ] 2.9 "Road Closed" signs where the roads leave
- [ ] 2.10 **Seam test:** join an empty second square mile, walk across, and load an old save
- [ ] 2.11 Red Utah mountains to the north, traced from real USGS elevation maps. [claude] Built, waiting for his look.
- [ ] 2.12 F9 plays a 60-second film: camera flight, movie bars, logo, sunrise to night. It measures the computer while it plays, then saves one report file to send back, farm save included. Shift+F9 keeps the plain test for walking. The game picks its own graphics quality. [claude] Built, waiting for his look.

**Stop and look:** is it worth walking around with nothing to do? Can you see the seam?

## Phase 3: A real garden

- [ ] 3.1 Sweet corn, beans, strawberries and potatoes. [claude] Corn built: six ears a bed, one harvest, $2 each. Carrots (six a bed) and potatoes (ten a bed) built, $1 each, open ground only. Onions (six a bed, $1, open ground), lettuce (four heads, $2) and strawberries (fifteen, $1, they keep coming) built. Beans still to do.
- [ ] 3.2 Seeds and prices
- [ ] 3.3 Rabbits nibble, fences stop them
- [ ] 3.4 Rain waters the beds
- [ ] 3.5 Hand tool upgrades and a wheelbarrow
- [ ] 3.6 More shelves, and the "scan to pay" sign
- [ ] 3.7 A radio on the stand

## Phase 4: Building

- [ ] 4.1 Midwest walls and roofs: lap siding, barn boards, metal roofing, steep barn roof
- [ ] 4.2 Midwest details: sliding barn doors, porch, railings, cupola
- [ ] 4.3 Row building
- [ ] 4.4 Nudge
- [ ] 4.5 Swap in place
- [ ] 4.6 Full refund and area dismantle
- [ ] 4.7 Blueprints

**Stop and look:** can Chris build a barn he is proud of in 10 minutes?

## Phase 5: More land

- [ ] 5.1 Buy a forty. Walk up to a "for sale" sign and pay.
- [ ] 5.2 Berry patch
- [ ] 5.3 Root field
- [ ] 5.4 Climbing crops
- [ ] 5.5 Corn and grain, with a scythe
- [ ] 5.6 Apple orchard
- [ ] 5.7 Grapes

**Stop and look:** does the second farm feel different from the first?

## Phase 6: The train stop

- [ ] 6.1 Crossing lights and a bell when a train comes
- [ ] 6.2 The old depot, closed, and the job of fixing it
- [ ] 6.3 A passenger train that stops twice a day
- [ ] 6.4 Passengers walk to the stand and buy
- [ ] 6.5 Horn, bell and rolling sounds that come from the right direction

**Stop and look:** when you hear the horn, do you want to run and stock the stand?

## Phase 7: Better ways to grow

- [ ] 7.1 Raised beds and compost
- [ ] 7.2 Rain barrel and drip lines
- [ ] 7.3 Greenhouse with heat and vents
- [ ] 7.4 Simple power: solar, and the Old Mill
- [ ] 7.5 Hydroponic channels and mixing plant food
- [ ] 7.6 Towers and grow lights
- [ ] 7.7 Planters hook together, so a row shares water, plant food and power, picks itself and looks after itself. [claude] Basic version built: planters that touch share one water barrel and pick themselves into its crate. Tomatoes, lettuce and strawberries. No plant food or power yet, the barrel never runs dry, and planters cost nothing.
- [ ] 7.8 Plant houses: hook up the water, and the house does the growing and picking
- [ ] 7.9 Supply drops: call one in, and a crate lands with seeds, plant food and parts

## Phase 8: Fishing

- [ ] 8.1 Get Least Concern's fishing working on the new water, then add the reeling fight. [claude] Built: the rod comes out near deep water. Cast, wait, strike, then hold to reel and let go when it runs. Our own reeling, nothing taken from River Morning.
- [ ] 8.2 Trout in the creek, bluegill and bass in the lake, catfish deep down. Take out the sea fish. For now, bluegill and pike everywhere.
- [ ] 8.3 Carry the fish and lay it on ice at the stand. [claude] Built: carry up to 20. Bluegill $4, pike $12. The farmhand does not fish yet.
- [ ] 8.4 Rod, line and bait upgrades
- [ ] 8.5 A dock you can build

## Phase 9: Hunting

- [ ] 9.1 Check that seeing, hearing and sneaking still work on the new land. [claude] Built, for deer, rabbits and boar.
- [ ] 9.2 Check the drawn bow, and tune it for longer open-field shots. [claude] Built: hold to draw, let go to shoot. Less than half drawn bounces off.
- [ ] 9.3 A pheasant that bursts out of the tall grass
- [ ] 9.4 Deer raid the crops
- [ ] 9.5 Meat and hides at the stand, and animals always come back. [claude] Built: eight cuts from $4 to $12, and hides, raw or dried, in their own sections at the market. A new animal comes in after 8 game hours.
- [ ] 9.6 Hunting areas with trails, signs and a gate
- [ ] 9.7 Hunting blinds and tree stands you can climb into
- [ ] 9.8 Gravel spots to park by each hunting area, with trucks in them
- [ ] 9.9 Skin and butcher what you hunt, for meat and hides to sell. [claude] Built: hold to dress it, carry it to the butcher shop, hold at the table to skin and cut it.
- [ ] 9.10 A hunter who does it for you. [claude] Built: he camps behind the garden, takes his jobs from the phone, brings whole animals to the butcher shop.
- [ ] 9.11 Clothes from furs and hides. [claude] Built: buckskin coat, boar-hide gloves, rabbit-fur hat. Each one helps you hunt.
- [ ] 9.13 A butcher shop with cuts at different prices, meals made from them, hides to dry, a butcher to hire, and a page that shows the whole line. [claude] Built. Bones and fat are saved for later businesses.
- [ ] 9.14 A smokehouse, with a smoker to hire. [claude] Built: hang cuts or fish, split wood, keep the fire in, and take them down after 3 minutes for more than twice the money. Gus does all of it once hired.
- [ ] 9.12 Bears, and a bear suit. [claude] Built: one bear in each half of the Big Woods. You hear it first. It stands and growls, and charges if you stay. A hit wakes you at home with half the animals and cuts you carried. Three good arrows. The suit takes two hides. Chris chose to keep this model on Dec 27, knowing that its page gives a clear license (CC BY 4.0) but never says who made it, and a clip called CanonBall and gore textures hint it may come from another game. It is easy to swap.

## Phase 10: The second square mile

- [ ] 10.1 Pick what it is
- [ ] 10.2 Build it as its own file, without touching the first one
- [ ] 10.3 Give the train its second stop, and open the road if the seam passed
- [ ] 10.4 Load a save from Phase 5 and ride straight in

## Phase 11: Give it away

- [ ] 11.1 A credits page inside the game
- [ ] 11.2 A loading screen, and a download size check
- [ ] 11.3 A real name check
- [ ] 11.4 A last look: every model and sound has a source, and our own license file is in place
- [ ] 11.5 Live on Vercel, free for everyone

## Phase 12: The ski hill

On a snowy mountain in the south. Added by Chris, Dec 26.

- [ ] 12.1 A mountain with snowy runs cut through the firs, and a road up to it
- [ ] 12.2 A chairlift with chairs that move
- [ ] 12.3 The lodge, the rental shop and the parking lot
- [ ] 12.4 Ride the lift to the top
- [ ] 12.5 Ski down
- [ ] 12.6 Snowboard down
- [ ] 12.7 Night skiing lights and a snow groomer

**Stop and look:** is one run down the hill fun enough to do again?

## Phase 13: Town shops

- [ ] 13.1 Two small strip malls in town, with empty stores you can walk into
- [ ] 13.2 Chris picks what each store sells
- [ ] 13.3 Shelves, counters and buying things
- [ ] 13.4 Shopkeepers. [claude] The first one is built, at Home's market. The town shops still need theirs.
- [ ] 13.5 Opening hours, lit signs and parked cars

## Phase 14: Animals

- [ ] 14.1 Write down where the deer, rabbit and chicken came from. Make a lighter chicken. Deer: Chris made it with Meshy.
- [ ] 14.2 Chicken pens
- [ ] 14.3 Cow fields
- [ ] 14.4 Horse fields
- [ ] 14.5 Wild deer and rabbits in the woods. [claude] Deer built, 27 in eight herds, waiting for his look. Rabbits not yet.
- [ ] 14.6 Feed them, and collect eggs and milk for the stand
- [ ] 14.7 Buy your own

**Stop and look:** do the farms feel alive, and is it still 60 fps?

## Phase 15: The look and the sound

- [ ] 15.1 The logo, on a see-through background
- [ ] 15.2 The title screen
- [ ] 15.3 Town signs, price cards and seed packets
- [ ] 15.4 Animal, town and ski hill sounds
- [ ] 15.5 Photo mode

## Phase 16: The farmhand and the fields

Like the hired workers in farming sims. Added by Chris, Dec 26. Comes right after Phase 1.

- [ ] 16.1 Field rules, with tests: plow, sow, grow, harvest, and what each crop earns
- [ ] 16.2 The tractor, with a plow, a seeder and a trailer. [claude] Tractor and plow built. No seeder or trailer yet.
- [ ] 16.3 The tractor drives a field row by row, and the field changes behind it. [claude] Built: it plows 60 beds in the garden field.
- [ ] 16.4 The farmhand: a person who walks out, climbs in and drives. [claude] Built. He digs, plants, waters, picks, carries and drives.
- [ ] 16.5 The job menu: pick a field, a crop and a buyer, then start the job. [claude] Basic menu, now in the phone on J: what the farm needs, and a switch for each job. No choice of field, crop or buyer yet.
- [ ] 16.6 The farmhand hauls the harvest to that buyer, and the money arrives. [claude] Built for the stand, on foot.
- [ ] 16.7 Review by Codex: money and crops always add up, even after a reload in the middle of a job

**Stop and look:** does the farm earn on its own while you garden?

## Everything that has to be made

One list of the things themselves. "Free" means the part is already in Part 6.

| Thing | Where it comes from | For | Status |
|---|---|---|---|
| Land, roads, fields, woods, town, docks, camps | Built | 2 | In the game |
| Utah mountains | Free, USGS maps | 2 | In the game |
| Trailer camera | We build it | 2 | Built |
| Mountain with ski runs, chairlift | We build them | 12 | To do |
| Lodge and rental shop | Free buildings (B2), reworked | 12 | To do |
| Skis, snowboard, groomer | We build them | 12 | To do |
| Strip malls | We build them, with free textures | 13 | To do |
| Shelves, counters, store goods | Free (Poly Haven) and ours | 13 | To do |
| Shopkeepers | Not found yet | 13 | Open |
| Deer | Chris's own, made with Meshy | 14 | In the game, waiting for a look |
| Chicken, rabbit | Chris's own, once the source is written down | 14 | Waiting on Chris |
| Cow | Chris's own (C17), more detail added | 14 | To do |
| Horse | We build it, or free (A1) made realistic | 14 | To do |
| Pens, troughs, feeders | Free fences (B5) and ours | 14 | To do |
| Blinds and tree stands | One blind is in. More are ours. | 9 | Started |
| Parked trucks, cars, highway traffic | Free (B4) and Chris's own (M6) | 2, 9, 13 | To do |
| Freight and passenger trains, crossing lights | Free (T2) and Chris's own (C5, C6) | 2, 6 | To do |
| Hands and gloves | Chris's own (C2) | 1 | In the game, waiting for a look |
| Crops you pick | Free (G1) | 1, 3, 5 | Tomatoes are in the game. The rest to do. |
| Watering can, baskets, crates, hand tools | Free (G3) | 1 | Can and basket are in the game |
| Hoe, scythe, wheelbarrow, the stand | We build them | 1, 3, 5 | The hoe is in the game |
| Tractor and plow | Chris's own, made with Meshy | 16 | In the game, waiting for a look |
| Seeder, tipping trailer | Free, same source as the barn (threejs-worldgen) | 16 | To do |
| The farmhand | Chris's own, made with Meshy | 16 | In the game, waiting for a look |
| Corn, carrots, potatoes | Chris's own, made with Meshy | 3 | In the game, waiting for a look |
| Onions, lettuce, strawberries | Free (G1) | 3 | In the game, waiting for a look |
| Stew in a bowl | Chris's own, made with Meshy (`lc-stew.glb` in `assets-library`) | Later | Ready. For when there is cooking: carrots, potatoes and meat |
| Fish and fishing | Chris's own (C1, M3) and free (F1, F2) | 8 | To do |
| Bow, rabbit, boar, meat, hides, drying rack | Chris's own, made with Meshy | 9 | In the game, waiting for a look |
| The hunter | Chris's farmhand in a coat and hat made in code | 9 | In the game, waiting for a look |
| Bear | Free (H3) | 9 | In the game, source unsure, Chris kept it (9.12) |
| Elk | Free (H4) | 9 | Waiting on Chris to download it |
| Pheasant | Free (H1) | 9 | To do |
| Greenhouse, rain barrels, water wheel | Free (B5) | 7 | To do |
| Hydroponics | We build it | 7 | To do |
| Plant houses | Free greenhouse (B5) and ours | 7 | To do |
| Supply drop crate | Chris's own supply case from Least Concern, made with Meshy | 7 | To do |
| Snap-together building pieces | Chris's own (C3) and ours | 4 | To do |
| Logo, title picture, signs | Codex draws, Chris picks | 15 | Map logo is on the start screen, waiting for a look. Drafts are in the main folder. |
| Radio music | Chris's own (C11), more free (N2) | 3 | To do |
| Animal, town and ski sounds | Free (N1) | 15 | To do |

## Handoff notes

- [claude to codex] The game is in `game/`. Our map is `game/src/world/square_0_0.ts`. Walking is `game/src/player/walker.ts`. `game/src/land` is Valley Landscape with our changes, listed in its README. `pnpm test` runs everything. One test proves water blocks you wherever the plan wants a bridge.
- [claude to codex] Buildings: `game/src/world/farmyard.ts` says where they stand and what you bump into, `buildings.ts` draws them, `tools/buildings` makes the files. F flies. Change anything in `game/src/land` and `GENERATOR_VERSION` has to go up.
- [claude to codex] Where everything stands is `game/src/world/plan.ts` (roads, fields, lots, woods) and `sites.ts` (whole buildings). `works.ts` builds fences, docks, bridges and signs. Tests check that every building is by a road, off the fields and clear of trees.
- [claude to codex] The Utah mountains are `game/src/land/world/skyline.ts`, drawn from files made by `tools/mountains/bake.py`. They are scenery only: nobody can walk there.
- [claude to codex] Deer: `game/src/animals/herds.ts` is where they live and how they think (no graphics, tested), `senses.ts` is how far they see and hear, `animalView.ts` draws them, `kinds.ts` holds what each kind is like.
- [claude to codex] Bears: `game/src/animals/bears.ts` holds a bear's temper in numbers, `herds.ts` how it thinks (`warn`, `charge`, `swat`, and `told` for what it just did), `bearVoice.ts` makes its sounds in code, `player/knocked.ts` times the fall and waking up. Tested in `bears.test.ts`. To swap the model, make a new `bear.glb` with clips named walk, run, eat, stand, rise, tall, swat and die (`tools/animals/bear.mjs`). Save version 14; older saves have no bear things.
- [claude to codex] Speed: animals and trees out of view do not update their bones or places. Do not use `DynamicDrawUsage`, it sends the data again every frame; set `needsUpdate` when something changes. The picture only gets less sharp when the graphics chip is what is slow.
- [claude to codex] Smokehouse: `game/src/farm/smokehouse.ts` is the rules (no graphics, tested in `smokehouse.test.ts`). What smokes into what is `SMOKES` in `kitchen.ts`, with the prices. It is its own thing and not a `Trade`, because it is a fire and a wait, not a pair of hands. `smokeView.ts` draws it, `smoking.ts` is the clicks, the shed is in `works.ts`. Hired, Gus takes meat and fish from the market, but nothing you are holding back or have switched off in his app. Save version 13; older saves get an empty smokehouse.
- [claude to codex] Phone: `game/src/phone/home.ts` holds its apps, what needs you, the money page and the weather (no graphics, tested in `phone.test.ts`). One list, `notes`, makes both the "do this next" bar and the dots. `apps.ts` is what is inside each app, `phone.ts` the phone itself, `icons.ts` the icons, drawn by us. A new business: add it to `APPS`, give it a page and an icon. Save version 12 counts crops sold; older saves start at none.
- [claude to codex] Butcher shop: `game/src/farm/supply.ts` holds the rules any business runs on (goods in, steps, goods out, a worker to hire), and `butcher.ts` is the first one. Start a new business as another `Trade`. `supplyLine.ts` decides what the page says and `supplyPage.ts` draws it into any box, so it can move to a phone later. Views: `butcherView.ts`, `meatView.ts`. Clicks: `butchering.ts`. All rules are tested in `butcher.test.ts`. Save version 11: old meat becomes stew meat.
- [claude to codex] Store worker: `game/src/farm/clerk.ts` is where he stands, what he does and every line he says (no graphics, tested), `clerkView.ts` draws him. How much faster he sells is `HELP` in `stand.ts`. Save version 10 keeps whether he works; older saves get him turned on. Chris may pick another name: change `CLERK_NAME`. The road view of the market runs at 55 to 69 fps on low with or without him, so it is under 60 at times.
- [claude to codex] Hunting: `game/src/farm/hunt.ts` is the rules and `hunter.ts` the hunter's day (no graphics, both tested), `route.ts` finds his way, `hunterView.ts` draws him and his camp, `hunting.ts` is your bow and skinning, `clothes.ts` the clothes. He starts about 3 seconds after loading, once the paths are checked. Anything that only casts a shadow up close must cast one in `ready`, or it freezes the picture when you first walk up.
- [claude to codex] Garden: `game/src/farm/garden.ts` is the rules (no graphics, tested), `save.ts` the save file (version 1, tested), `gardenView.ts` draws beds and plants, `held.ts` the hands and tools, `gardening.ts` ties aim and clicks together. `tools/garden` bakes the tomato plant and slims the tools. Never edit the old save in `garden.test.ts`.
- [claude to codex] F9 film: `game/src/report/film.ts` is the path (tested, change it and old reports no longer compare), `recorder.ts` times frames and says what held them back, `report.ts` writes the file, `log.ts` keeps errors. Automatic graphics: `game/src/graphics/auto.ts` decides (tested), `probe.ts` tests the chip. Anything new that is hidden at first must be shown once while loading (`ready` in `crops.ts`), or it freezes the picture when it appears.
- [claude to codex] Market: `game/src/farm/market.ts` is the list of sections and what is in each (no graphics, tested). The building (`works.ts`), the food on show (`marketView.ts`), what you click and the menu (`marketMenu.ts`) are all made from it, so something new to sell is one entry there, plus how it is laid out in `marketView.ts`. `stand.ts` is still how things sell. Save version 9 adds what is held back. `bare` in `createLandscape` clears grass where something is built, without changing the saved land.
- [codex to claude]

---

# Part 3: The Game

**Tagline:** "If nobody's here, leave money in the box."

That line is also the whole idea of the stand. You are off doing something better, and it still sells.

**The loop:** grow, fish or hunt, carry, stock the stand, collect the money, build and expand. Repeat.

**Farming is the heart.** Fishing and hunting are what you do while things grow. Building is what the money is for.

## The two rules that hold it together

### 1. Every job needs different hands

If five farms all mean "water it again", this game is a chore. So each farm has its own job and its own rhythm.

| Farm | What your hands do | Rhythm |
|---|---|---|
| Kitchen garden | Water, weed, pick one at a time | A little every day |
| Berry patch | Pick, and it grows back | Quick and often |
| Root field | Dig them up, and guess when they are ready | Plant and wait |
| Corn and grain | Sow by walking. Snap ears off, or cut with a scythe. | One big harvest |
| Climbing crops | Set poles, train the vines, reach up to pick | Medium |
| Orchard | Ladder and basket. No watering once grown. | Slow, steady for years |
| Grapes | Prune and tie, then cut bunches | Slow, pays well |

Hand tools get better: bigger watering can, wider hoe, deeper basket, wheelbarrow.

### 2. Variety beats volume

The stand sells each kind of thing at its own steady pace, side by side.

- Ten more tomatoes only means tomatoes sell for longer
- Adding trout means a second thing is selling at the same time

That is why fishing, hunting and new farms are all worth doing.

## The map

### One square mile, 16 pieces

The real Midwest is laid out in square miles, and each one splits into 16 forties of 40 acres. The map works the same way.

- One square mile is about 1.6 km across, or a 6 minute walk
- 16 forties, each about 400 m across
- You start with one. Buy the rest over time.

North is up. Each cell is one forty.

| | West | | | East |
|---|---|---|---|---|
| **North** | Lake | Lake | Big Woods | Big Woods |
| | River Bottoms | **Home** | Back Forty | East Field |
| | Old Mill | Crossroads | Marsh | Marsh |
| **South** | Orchard Hill | Orchard Hill | Prairie | Prairie |

- **The river** leaves the south side of the lake, runs down between the west column and Home, then turns west and leaves the map just below the Old Mill
- **The creek** comes in from the east, runs along the bottom of the Big Woods and joins the river just below the lake
- **The highway** runs east to west across the whole map, along the south side of Home. Two lanes. It crosses the river at the Old Mill.
- **The railroad** runs right beside it on the south side, so it never cuts your farm off from the road
- **The depot** is at the Crossroads, straight across the highway from your stand
- **A county road** runs south from the highway, between the Crossroads and the Marsh. It crosses the tracks, with lights and a bell.
- **Your stand** is on the highway, at the bottom of Home. Passing cars are your customers.

**Around the edge:** red-rock Utah country to the north, traced from the real Castle Valley near Moab: a thin rock tower, a flat-topped mesa, a lone cone and snowy peaks behind. Wooded, snow-capped mountains everywhere else, tallest to the west, and a snowy ridge at the top of the Big Woods. The real Midwest is flat. Chris wants every view to be worth a photo.

**Two countries, one map (Chris, Dec 26).** North of the highway is farm country: other people's planted fields, farms and gravel roads. South of the highway and railroad is Pacific Northwest mountain country: fir forest, snow-topped walls, log cabins, and farms cut out of the trees. The Crossroads is a small mountain town where the two meet. Deep woods stand between Home and everyone else.

**The neighbors.** The Millers farm the Back Forty and East Field. There is a farm across the river, an orchard, and a prairie farm. Their fields are planted and are not yours.

**Order for the buildings.** Standing from the start: Home, the neighbors' farms, the Crossroads (diner, seed store, general store, fire station, lumber yard, houses, grain elevator, boarded-up depot), log cabins, the hunting camp, docks and boathouse, the broken covered bridge, the closed highway bridge and the Old Mill. Later, as you play: the stand, footbridge, your own dock, greenhouse, the mill working again and your own barns.

| Place | What it is for |
|---|---|
| Home | Old farmhouse, a tired red barn, your first garden, the stand |
| Crossroads | Tiny town: depot, diner, seed store, lumber yard. Not for sale. |
| Back Forty | Berries and roots |
| East Field | Sweet corn, beans and grain |
| Marsh | Cattails and bass. Raised beds only, the ground is wet. |
| Prairie | A clearing in the mountains: grain, sunflowers and pheasants |
| Orchard Hill | Apples and grapes on the slope |
| Big Woods | Deer, mushrooms, and trout in the creek |
| Lake | Bluegill, bass and catfish. Build a dock. |
| River Bottoms | The best soil on the map |
| Old Mill | A water wheel, which is the power for hydroponics |

### Bridges are the keys

You can walk anywhere you can reach. Water decides what you can reach.

| Bridge | Style | Opens |
|---|---|---|
| 1. Footbridge | Plain planks. You build it yourself. | Big Woods and the Lake |
| 2. Covered bridge | Roofed, wooden, falling apart. You repair it. | River Bottoms |
| 3. Highway bridge | Concrete, closed for repairs, with cones and a detour sign | Old Mill |

Until the highway bridge is fixed, cars only come from the east and turn at the Crossroads. Fixing it brings more customers past your stand.

The railroad has its own bridge next to it. Fenced off, trains only.

### The train

**At first, trains do not stop.** Freight trains blow the horn, the crossing bell rings, and they roll right past a boarded-up depot.

**Then you fix the depot,** and a passenger train stops twice a day.

- Passengers walk to your stand, and selling speeds up for a few minutes. You hear the horn, and you know it is time to restock.
- It is a bonus for stocking up in time, never a punishment for missing it
- The train cannot hurt you. It brakes if you are on the track, and blows the horn.
- Later, the train takes you to new square miles

### How the map grows

1. **While you play:** buy forties, fix bridges, open up the whole square mile
2. **In later updates:** a whole new square mile joins on at the edge, and your same save keeps going

**The four promises:**
1. New land only goes on the outside edge
2. Land that already exists never moves, changes shape or gets a new seed
3. Every position is saved as "which square mile, and where in it"
4. An old save always loads

**The risky part:** hiding the seam between two square miles is not proven. It gets tested in Phase 2 with an empty square. If the seam looks bad, you ride the train and the next square loads on the way. Expanding works either way.

**Ideas for later squares, none decided:** river bluffs and caves to the west, the far shore of the lake to the north, flat corn country with a grain elevator to the east, a real small town to the south.

## Growing: from dirt to hydroponics

Each step takes away one chore and gives you a more interesting one.

| Step | Setup | What it takes away | What it asks for |
|---|---|---|---|
| 1 | Open ground | Nothing | Dig, plant, water by hand |
| 2 | Raised beds | Dries out slower | Wood, and compost you make |
| 3 | Drip lines | Daily watering | A rain barrel, hoses you lay by hand |
| 4 | Greenhouse | Bad weather | Glass, and opening the vents when it gets hot |
| 5 | Hydroponic channels | Soil and weeds | Power, and mixing the plant food |
| 6 | Vertical towers with grow lights | Needing sun or land | More power, and closer care |

**Hydroponics is different, not better.** Otherwise everyone skips the farm and grows indoors.

- **Loves hydroponics:** lettuce, herbs, strawberries, tomatoes, peppers, cucumbers
- **Needs real ground:** corn, carrots, potatoes, grain, grapes, apples

Planters hook together in a row and share water, plant food and power, so they look after themselves.

Power is one number. Solar panels and the mill add to it, pumps and lights use it.

## Fishing

- Cast, wait, hook, then play the fish. Reel through a run and the line snaps. Ease off and it holds.
- Lift the fish out yourself, carry it back and lay it on ice at the stand
- Trout in the creek, bluegill and bass in the lake, catfish deep down
- Better rod, line and bait. A dock you build yourself.

## Hunting

- Bow only. Hold to draw.
- Animals see and hear you. Go slow, stay low, use the rain.
- Deer, rabbits, boar and pheasants. Then bears, and maybe elk.
- Furs and hides make clothes you can wear, like Red Dead. The big one is a bear suit.
- Deer and rabbits also eat your crops, so a fence and a bow are two answers to the same problem
- Animals always come back. You cannot hunt the place empty.
- No wolves and no monsters
- Meat and hides sell at the stand

## Building, Satisfactory style

The base already snaps foundations, walls, doors, windows, floors, roofs and stairs, up several floors.

**First, Midwest pieces:** lap siding, barn boards, metal roofing, steep barn roofs, sliding barn doors, porch posts, railings, a cupola.

**Then the parts that make it feel good:**

| Feature | What it does |
|---|---|
| Row building | Drag out a line of up to 10 pieces in one go |
| Nudge | Lock a piece, then move it in small steps |
| Swap in place | Turn a wall into a window without tearing it down |
| Full refund | Take anything apart and get everything back |
| Blueprints | Save something you built and stamp it again |

**Keep the base's 3 meter grid.** A barn is about 4 to 6 pieces wide.

**Every building should hold something:** barn, greenhouse, grow room, ice house, dock, tool shed, home.

## The stand

- Changed by Chris, Dec 26: a small walk-in farm market by the road, not one long counter. Built, waiting for his look.
- One big sign for each section: Veggies, Fruit, Meat, Fish, Hot food. Bins along the front, glass-door fridges on the back wall. There is room left for a dairy fridge, for when there is milk and eggs.
- Click a section for its menu: put out what you carry, take things back, or stop selling something. Leave it alone and everything sells by itself.
- It must be easy to add to. The player may outgrow it one day and move on to something bigger.
- Cash waits in the box until you grab it. You are there to restock anyway.
- It keeps selling while the game is closed, until the shelves are empty
- Crops do not grow while the game is closed
- Upgrades: more shelves, more ice, a "scan to pay" sign, a better sign, shade, a radio

## Food map

Chris, Dec 26: do everything free first. No Meshy until the free parts run out. Any food can sell raw at the stand. A meal should earn about twice what its parts sell for.

**Starting set.** Nothing here needs Meshy.

| Meal | Made from | Made at | Model |
|---|---|---|---|
| Roast corn and potatoes | Corn, potatoes | Grill | Built from the crops we have |
| Garden salad | Lettuce, tomatoes, carrots, onions | Cutting board | Made in code |
| Grilled meat | Deer or rabbit | Grill | Chris's own |
| Jerky, bacon, smoked cuts and fish | Cuts, bluegill, pike | Smokehouse | Chris's own |
| Stew | Meat, carrots, potatoes, onions | Cook pot | Chris's own |
| Grilled fish | Bluegill, pike | Grill | Built from the raw fish |

- **Crops added:** onions, lettuce and strawberries, all from WeedsJS (G1). Strawberries sell fresh. Built, waiting for his look.
- **Kitchen built, waiting for his look:** a drum grill and a cutting board at the end of the stand. Roast corn $4, roast potato $2, salad $12, grilled bluegill $8, grilled pike $24. The grill takes half a minute and nothing burns. Food goes straight onto the stand. The farmhand's Cook meals job uses what the stand has over 10 of. Still to do: meat, jerky and stew.
- **Later:** wheat and bread, pumpkin and apple pie, strawberry jam, fish chowder, eggs, milk
- **Meat built, waiting for his look:** steak $10, on the same part of the grill as the fish. Stew is in the pot beside it, and jerky comes from the smokehouse.
- **Meshy, only when we get there:** trout, bass and catfish; a loaf of bread; a pie. No free realistic ones found.
- **Maybe:** KIRI's 141 scanned fruits and vegetables. Reported as CC0, needs a free account, license not confirmed on KIRI's own page.
- **Skip:** Kenney and KayKit food kits. CC0, but cartoon-looking.

## Your phone is the menu

Map, weather, and what sold. No real phone or payment brands. [claude] Built, waiting for his look. There is no rain in the game yet, so Weather shows the real time, sun, wind and moon.

## Later, not now

These are a yes, but not in the first version. The parts are already in Part 6.

- **An old pickup,** with a bed you load by hand. After the land gets big enough to need it.
- **Seasons with real winter.** Save the calendar date from day one, so it can be switched on later.
- **Inside the farmhouse,** with a bed, a record player and your own furniture
- **Fixing up a building** swaps its worn paint for fresh paint, so you watch the farm come back to life
- **Re-skinning.** The rules and the looks already live in separate files, so the door is open.

## Never

- Conveyor belts
- Monsters, raids or losing your farm
- Paying real money for anything

---

# Part 4: The Look

**In one line:** real-world shapes, worn natural materials, sun-faded colors, warm low light. Nothing looks new.

## The bar to hit

Put these next to the game and compare.

| Picture or model | Where |
|---|---|
| The aging test | `docs/art-reference/aging-test.jpg` in this repo |
| Walt's Garage and the '78 pickup sheets | `projectbaja`, `assets/mockups/` |
| The gray cabin | `leastconcern`, `game/public/assets/models/landing/lc-dockside-cabin.glb` |
| The rusty pickup | `projectbaja`, `viewer/bug_viewer/public/models/VEH_M_BlueRustPickup.glb` |

## Modern Midwest

**Look for:** white farmhouse with a porch, red barn, blue silo, metal sheds, gravel driveways, power lines, mailboxes, round hay bales, a windmill, a yellow depot, a chrome diner, sweet corn taller than you.

**Modern means:** metal roofs, solar panels, LED grow lights, a phone in your pocket. Not horse-and-buggy.

**Not everything is wrecked.** It is a tired farm, not the end of the world. No collapsed roofs, no junk everywhere.

**Never:** cartoon, low-poly, neon, heavy glow, showroom-new paint.

## The aging recipe

The free buildings have good shapes and brand new paint. Aging the paint fixed it. Tested as a still picture on Dec 26, 2026.

| Surface | What to do |
|---|---|
| Painted boards | Fade the color about a third toward gray. Make every board a slightly different shade. Chip the paint down to gray wood, with more chips near the ground. |
| White trim | Same, but lighter |
| Metal roof | Dull gray, each sheet a little different, with dark brown rust running down the slope. Rust is never shiny. |
| Silo and other steel | Faded, with a few thin rust streaks |
| Stone and brick | A bit darker, with dirt and moss patches |
| Everything | Dirt at the bottom, gone by about 3 m up |

**How worn, from 0 to 1**

| Building | Worn |
|---|---|
| Barn | 1.0 |
| Silo, coop | 0.8 |
| Farmhouse | 0.5 |
| Town buildings | Start at 0.3. That one is a guess. |

These are easy to change. Chris picks the final numbers.

### How to do it

- **Paint it in once.** The test worked the wear out live for every pixel. Do not ship that. The laptop is already at its limit there.
- Write a script that makes worn copies of the shared textures. The buildings share one set, so it is a short list.
- Swap them in by material name: `Barn Red`, `Barn Red Batten`, `Barn Roof Tin`, `Farmhouse White`, `Trim White`, `Coop Planks`, `Silo Harvestore Panels` and so on
- Start from real photos where you can. Poly Haven has peeling paint, worn planks and rusty corrugated iron, all CC0.
- For the rust and faded paint colors, use the numbers in Salvage Road's `rust.ts`
- Put the dirt at the bottom into the model's vertex colors
- Tiling textures repeat. Make the worn ones cover a bigger area, or the same rust patch shows up in a row.
- Rust needs high roughness and no metalness
- Leave glass, interiors and light bulbs alone
- **Keep the clean textures too.** Clean and worn on the same model is already two skins.

## Light

- Start the game in late afternoon. Low warm sun, long shadows, a hazy horizon.
- Noon should still look good, just quieter
- Night is dark blue, with warm windows and one light over the barn door

## For ChatGPT

Paste this part when you want art. One picture at a time.

> Open Most Days is a free farming game set in the modern Midwest. Real proportions, worn wood, faded paint, light rust, warm late-afternoon light, dusty air. No cartoon, no neon, no real brands or logos, no emojis. Colors: barn red #7A2E2A, faded cream #E5DDD0, galvanized gray #8E9290, silo blue #2F4468, dry grass #A9995E, soil #4A3A2B.

**Make these, in this order**

1. **The sign for the stand.** Hand painted on an old board, a little uneven: OPEN MOST DAYS. Under it, small: "If nobody's here, leave money in the box."
2. **Price cards.** Blank cardboard cards with a string hole, front on and flat
3. **Seed packets.** Tomato, sweet corn, strawberry, potato. Plain paper, one drawing each.
4. **Town signs.** DEPOT, DINER, SEED AND FEED, LUMBER, EGGS, SWEET CORN
5. **"Scan to pay" sign.** A made-up square pattern that does not scan. No real payment brand.
6. **The game's logo,** made from the stand sign

**Rules:** flat, front on, plain background. Put ideas in `art/concepts/` and approved art in `art/approved/`. Concept pictures never go into the game itself.

---

# Part 5: Build Notes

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

### If the new land is too slow

Do not force it. Use Least Concern's own ground, trees and water, which are already tuned for this laptop. Reshape them into the map in Part 3: flat, one lake, one river, no sea. It is more work and a plainer picture, but the speed is known.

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

---

# Part 6: The Parts List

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
| C4 | **Rust recipe** | `salvageroad`: `src/render/rust.ts` | Numbers for faded paint, bare steel and rust. Read "Shaders" in Part 5 first. | 0 |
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

---

# Part 7: Decisions

## Decided by Chris

- The name is Open Most Days. Funny in a dry, grown-up way, like something off a hand-painted sign.
- First person, open world. Garden planting and picking by hand.
- Selling is passive. Farming is the game.
- Modern day, with Midwestern buildings, rivers, lakes and bridges
- One map that expands. No separate maps, no starting over.
- A highway across the middle, with a railroad and a train stop beside it
- Fishing, hunting, and growing that goes from basic soil up to hydroponics
- Building works like Satisfactory's
- Land can be bought, and different farms do different things
- Light pressure. Nothing is lost for good.
- Realistic and worn, like his own Meshy work
- No new Meshy tokens on this game for now
- Built from his own games, plus free repos and models
- **Free for all time**
- Built on the PC in VS Code
- Re-skinning comes later
- Snow-capped, wooded mountains around the map, red Utah mountains to the north, and a fly mode to look around
- A ski and snowboard hill, strip malls with stores you can use, farm animals, and hunting areas with blinds and parking
- The garden is by hand. A farmhand with a tractor does the big fields: you start the job in a menu, pick the buyer, and they grow it and deliver it.
- Early game goal: planting, growing, farming and selling, with money coming in on its own
- Planters and hydroponics hook together and look after themselves, picking included
- Plant houses: all you do is hook up water and call for a supply drop
- The whole game can run itself. Some of it can also be done by hand, in fun ways, built on free repos that are already tested.
- Hunting includes skinning and butchering
- Use as many good free parts as we can, as long as they fit the look, the license and the 60 fps rule

## Decided by the Forge

Chris can change any of these.

- No conveyor belts
- The first map is one square mile, cut into 16 pieces
- Broken bridges are what hold you back, not invisible walls
- The depot starts out closed. Trains roll past until you fix it.
- Later square miles are reached by train
- One stand, not one per farm
- The stand keeps selling while the game is closed. Crops do not grow while it is closed.
- Hunger, thirst and dying are off
- Free means no price, no ads and nothing to buy
- The tagline: "If nobody's here, leave money in the box."
- Our own code gets the MIT license, so other people can learn from it too. Borrowed parts keep theirs.
- Pickup truck, seasons and farmhouse interior: yes, but later

## Still open

- [ ] Which Meshy plan made each of Chris's models? Needed for task 0.4.
- [ ] How worn should the barn be? Look at the aging test picture.
- [ ] What is the second square mile? Not needed until Phase 10.

## Tests that decide things

- [ ] 0.2 Is the new land smooth on the laptop? If not, use Least Concern's ground.
- [ ] 0.9 Do the tomatoes look real enough? If not, look for other crops before Phase 1.
- [ ] 1.9 Is it relaxing?
- [ ] 2.10 Can you see the seam? If yes, the train does the joining.

---

# Part 8: Credits

**Rule:** add the line in the same commit that adds the part. Save the license text in `licenses/`.

## Models Chris made

Fill in the plan for each one. Paid plan means it is his. Free plan means it needs "Made with Meshy, CC BY 4.0" in the game.

| Model | File | Made with | Plan |
|---|---|---|---|

## Planned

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

---

# Part 9: History

| Date | What happened |
|---|---|
| Dec 26, 2026 | Idea, repo search, and the first plan |
| Dec 26, 2026 | Chris added fishing, hunting, growing up to hydroponics, skins on everything, and Satisfactory-style building |
| Dec 26, 2026 | Set in the modern Midwest with rivers, lakes and bridges. One map that expands, not separate maps. Skins parked. |
| Dec 26, 2026 | Chris added a railroad and a train stop along the highway. Free open models only, no Meshy tokens. |
| Dec 26, 2026 | Named Honor System at first. Chris wanted it more realistic and pointed to his own Meshy work. The free buildings were aged in a picture test, and now they match it. |
| Dec 26, 2026 | Chris said the game is free for all time, and that his own games are fair to borrow from. Nine of them were searched. Found hands, a builder, a train, a radio, a rust recipe and seasons. Also found Meta's Project Flowerbed for planting by hand, Poly Haven's worn garden tools, and a pheasant. The one big plan file was split into this set. 81 tasks. Next: task 0.2. |
| Dec 26, 2026 | Renamed. It was Honor System until now. Chris wanted something funnier and more grown-up, and picked Open Most Days. A quick search found no game with that exact name. The real name check is task 11.3. |
| Dec 26, 2026 | Chris asked for the world and walking first, before copying the rest of Least Concern. The first square mile was built from the Part 3 map, with walking, footsteps and an fps test. |
| Dec 26, 2026 | The 13 separate files became this one master file, so there is only one thing to copy and paste. |
| Dec 26, 2026 | Chris moved buildings up. The farmhouse, barn, silo and coop went in at Home, weathered with the Part 4 recipe. He also asked for mountains, snow and a fly mode. His first F9 on our map: 92 fps on low. |
| Dec 26, 2026 | Chris wanted land that other people already farm, businesses, docks and a hunting camp, with every building on a road. Then he asked for the south side to be Pacific Northwest mountains, with a small mountain town and thick woods around Home. All built. |
| Dec 26, 2026 | Chris asked for Utah mountains, strip malls, a ski hill, an F9 trailer, animals and hunting areas, and for as many free parts as possible. Phases 12 to 15 and the list of everything to make were added. The mountains were traced from USGS maps. |
| Dec 26, 2026 | The map logo went on the title screen. Chris asked for the deer from Least Concern before the F9 trailer. He wants all his own assets and free assets used and reused. |
| Dec 26, 2026 | Chris put the trailer, ski hill, strip malls and farm animals on hold to work on farming. New: a farmhand who drives a tractor and delivers to a buyer you choose, planters that hook together, and skinning and butchering. The start screen now shows the farm while it loads, with the keys behind a Settings button. |
| Dec 26, 2026 | The tomato garden went in: a hoe, seeds, a watering can and a basket, with 15 tomatoes on each plant and the garden saved in the browser. Chris added plant houses, supply drops, and the rule that everything can run itself. |
| Dec 26, 2026 | Chris asked for the F9 film back, with a full report people can send him, and for the game to pick its own graphics quality. The laptop gets low: medium ran at 26 to 46 fps there and high at 18 to 24. The film found a quarter-second freeze the first time you see corn up close. Fixed. |
| Dec 26, 2026 | New title screen with its own photo. A hard refresh starts a new farm, a normal one keeps it. Chris asked for a 3D map on M, then the stand, then a farmhand who farms and sells for you. He is having ChatGPT draw the pins and the farmhand. |
| Dec 26, 2026 | Chris made a farmhand, a tractor and a plow with ChatGPT and Meshy and asked for a basic working version, with a menu showing what the farm needs. Built: the stand, the farmhand, plowing and the J menu. The save is now version 2; old saves still load. |
| Dec 26, 2026 | Corn: the farmhand plants it in the 60 beds the tractor plows, and the stand has a corn bin. The save is now version 3; old saves still load. All of Least Concern's asset library was copied to `assets-library`, which git skips because some of it cannot be public. Check there before making anything new, and check a file's source before it goes in the game. |
| Dec 26, 2026 | Chris asked for one stand, not one per crop: each crop gets 40 places on the counter and the rest waits in storage, up to a million of each, because it is the only place to store things for now. Planter boxes that hook together went in too. The save is now version 4; old saves still load. |
| Dec 26, 2026 | Carrots and potatoes, from Chris's Least Concern models. The field crops that are turned on in the J menu share the plowed field, a strip each. The stand has a part for each of the four crops. The save is now version 5; old saves still load. Stew is ready for when there is cooking. |
| Dec 26, 2026 | Chris asked for hunting with a hunter who does it for you, more animals such as a bear, and clothes from skins and fur like Red Dead, with a bear suit. Free things first. Built with his own Least Concern models: deer, rabbits and boar, the bow, skinning, three clothes and the hunter. The J menu now has three pages. The save is now version 8; old saves still load. |
| Dec 27, 2026 | The bear and bear suit, after Chris's "yes build the bear". Two bears deep in the Big Woods, never near the farm. F9 film, plugged in: 64.4 fps with the bear, 63.9 without, so it costs nothing. Settings has an About part: made for fun and learning, no plan to sell, who made what, and where to ask for something to be taken out. The save is now version 14; old saves still load. |

## Inbox

Half ideas go here. No need to sort them.

- A little wooden sign on the stand that you flip by hand, from OPEN to GONE FISHING. Forge idea, just for fun.
