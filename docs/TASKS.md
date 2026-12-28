# The task list

Every task in every phase. For what is next and how far along we are, see [TRACKER.md](../TRACKER.md). Part of the plan. The front page is [MASTER.md](../MASTER.md).

| Mark | Means |
|---|---|
| `[ ]` | To do |
| `[~]` | Built or partly built, waiting for Chris to look |
| `[x]` | Done. It works in the game and Chris has seen it. |

- Claim a task by putting your tag on it. Do one, then stop.
- After changing a mark, run `node tools/tracker.mjs`. It counts them again for `TRACKER.md`.
- Phase 0 and 1 are written out in full. Later phases get written out when we reach them.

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
- **Done when:** three fps numbers are written in `docs/BUILD_NOTES.md`
- **If even low is under 60:** stop. Tell Chris. The backup plan is in `docs/BUILD_NOTES.md`.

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
- Rename every browser save key. See "Saves" in `docs/BUILD_NOTES.md`. Some still say `island-survival`.
- **Done when:** a save here does not show up in Least Concern, and the other way around

### [~] 0.7 Put the new land in [claude]
- **Moved ahead of 0.3 by Chris, Dec 26.** The land and walking are in `game/`. The rest of Least Concern joins it in 0.3.
- **Who:** Claude Code
- Swap the island for Valley Landscape. One renderer, one scene.
- Walking, building, animals, fishing and plants all ask the new land for height and water
- **Done when:** Chris can walk to the lake, and F9 has been run

### [~] 0.8 Worn textures [claude]
- **Moved ahead of 0.3 by Chris, Dec 26.** Built with `tools/buildings`. Waiting for his look.
- **Who:** Claude Code
- Follow the aging recipe in `docs/LOOK.md`
- Make worn copies of the shared textures for the farmhouse, barn, silo and coop, with a script that can be run again
- **Done when:** they match the aging test picture. If `docs/art-reference/aging-test.jpg` is not there, ask Chris for it.

### [~] 0.9 The farmyard [claude]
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
- **Done when:** the numbers are in `docs/BUILD_NOTES.md`

**Stop here.** Bring the numbers and a screenshot back to the planning chat.

## Phase 1: One crop, the whole loop

**Moved ahead of the rest of Phase 0 by Chris, Dec 26.**

### [~] 1.1 Hands and a hoe [claude]
- Built, waiting for his look
- **Who:** Claude Code
- Use Chris's hands from Zombie Siege (C2), with work gloves on them
- Build a hoe. Swing it at the ground and a bed appears, one square at a time.
- **Done when:** digging ten squares feels good

### [~] 1.2 Plant one seed at a time [claude]
- Built, waiting for his look
- **Who:** Claude Code
- Hold seeds. Aim at a square. Press once, one seed goes in.
- **Done when:** Chris can plant a neat row without thinking about it

### [~] 1.3 Water it [claude]
- Built, waiting for his look
- **Who:** Claude Code
- A watering can that pours where you aim. Soil goes dark, then dries over 11 game hours.
- Look at how Flowerbed (G2) does the pour before writing ours
- **Done when:** you can tell which squares are dry from standing height

### [~] 1.4 It grows [claude]
- Built, waiting for his look. The growth rule has tests.
- **Who:** Claude Code
- Clear stages from sprout to ripe, in 12 to 18 game hours. It only grows while damp. Dry means paused, never dead.
- **Done when:** the growth rule has tests, and Chris can see each stage

### [~] 1.5 Pick each tomato [claude]
- Built, waiting for his look. 15 on a plant, and each one grows back.
- **Who:** Claude Code
- Reach out and take one tomato. The plant stays and makes more.
- **Done when:** every tomato picked is one less on the vine

### [~] 1.6 The basket [claude]
- Built, waiting for his look. It holds 40, and the garden and basket are saved in the browser.
- **Who:** Claude Code
- Carry a basket. You can see it fill up.
- **Done when:** a full basket looks full

### [~] 1.7 The stand [claude]
- Built, waiting for his look. By Home's drive at the highway. Holds 60, sells one every 6 seconds, $1 each.
- **Who:** Claude Code
- Put tomatoes on a shelf by hand. They sell one at a time. Cash waits in the box.
- **Done when:** Chris stocks it, walks away, comes back, and there is money

### [~] 1.8 It sells while you are gone [claude]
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

- [~] 2.1 Shape the land: lake, river, creek, flat ground at Home. [claude] Built early at Chris's request, waiting for his look.
- [~] 2.2 The highway with light traffic, gravel driveway, power lines, mailbox, fences. [claude] All in but the traffic.
- [~] 2.3 The railroad beside it, with one freight train rolling through. Run F9 while it passes. [claude] The track and its bridge are in, the train is not.
- [ ] 2.4 Split the land into 16 forties, each with an owner
- [~] 2.5 The Crossroads: diner, seed store, lumber yard, a few houses. [claude] Built, waiting for his look.
- [~] 2.6 Bridge 1, the one you build. [claude] Built with 18.20: a timber bridge on North Road, wide enough for a car
- [ ] 2.7 Bridges 2 and 3, closed until you repair them
- [~] 2.8 The map: M opens a 3D model of the square mile with pins, a you-are-here arrow and Go there. [claude] Built, waiting for his look. The phone around it comes later.
- [ ] 2.9 "Road Closed" signs where the roads leave
- [ ] 2.10 **Seam test:** join an empty second square mile, walk across, and load an old save
- [~] 2.11 Red Utah mountains to the north, traced from real USGS elevation maps. [claude] Built, waiting for his look.
- [~] 2.12 F9 plays a 60-second film: camera flight, movie bars, logo, sunrise to night. It measures the computer while it plays, then saves one report file to send back, farm save included. Shift+F9 keeps the plain test for walking. The game picks its own graphics quality. [claude] Built, waiting for his look.

**Stop and look:** is it worth walking around with nothing to do? Can you see the seam?

## Phase 3: A real garden

- [~] 3.1 Sweet corn, beans, strawberries and potatoes. [claude] Corn built: six ears a bed, one harvest, $2 each. Carrots (six a bed) and potatoes (ten a bed) built, $1 each, open ground only. Onions (six a bed, $1, open ground), lettuce (four heads, $2) and strawberries (fifteen, $1, they keep coming) built. Beans still to do.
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
- [~] 7.7 Planters hook together, so a row shares water, plant food and power, picks itself and looks after itself. [claude] Basic version built: planters that touch share one water barrel and pick themselves into its crate. Tomatoes, lettuce and strawberries. No plant food or power yet, the barrel never runs dry, and planters cost nothing.
- [ ] 7.8 Plant houses: hook up the water, and the house does the growing and picking
- [ ] 7.9 Supply drops: call one in, and a crate lands with seeds, plant food and parts

## Phase 8: Fishing

- [~] 8.1 Get Least Concern's fishing working on the new water, then add the reeling fight. [claude] Built: the rod comes out near deep water. Cast, wait, strike, then hold to reel and let go when it runs. Our own reeling, nothing taken from River Morning.
- [ ] 8.2 Trout in the creek, bluegill and bass in the lake, catfish deep down. Take out the sea fish. For now, bluegill and pike everywhere.
- [~] 8.3 Carry the fish and lay it on ice at the stand. [claude] Built: carry up to 20. Bluegill $4, pike $12. Earl Finch fishes for you: $350 once in Contacts, with the bunkhouse up. He fishes the river west of the market, brings in 12 at a time on foot, and starts right away. With the fishing shed he can clean the catch, and what you put on ice, and sell the fillets. He only works while the game is open, like the hunters. Micah Torres is still a stand-in.
- [ ] 8.4 Rod, line and bait upgrades
- [ ] 8.5 A dock you can build

## Phase 9: Hunting

- [~] 9.1 Check that seeing, hearing and sneaking still work on the new land. [claude] Built, for deer, rabbits and boar.
- [~] 9.2 Check the drawn bow, and tune it for longer open-field shots. [claude] Built: hold to draw, let go to shoot. Less than half drawn bounces off.
- [ ] 9.3 A pheasant that bursts out of the tall grass
- [ ] 9.4 Deer raid the crops
- [~] 9.5 Meat and hides at the stand, and animals always come back. [claude] Built: eight cuts from $4 to $12, and hides, raw or dried, in their own sections at the market. A new animal comes in after 8 game hours.
- [ ] 9.6 Hunting areas with trails, signs and a gate
- [ ] 9.7 Hunting blinds and tree stands you can climb into
- [ ] 9.8 Gravel spots to park by each hunting area, with trucks in them
- [~] 9.9 Skin and butcher what you hunt, for meat and hides to sell. [claude] Built: hold to dress it, carry it to the butcher shop, hold at the table to skin and cut it.
- [~] 9.10 A hunter who does it for you. [claude] Built: he camps behind the garden, takes his jobs from the phone, brings whole animals to the butcher shop.
- [~] 9.11 Clothes from furs and hides. [claude] Built: buckskin coat, boar-hide gloves, rabbit-fur hat. Each one helps you hunt.
- [~] 9.12 Bears, and a bear suit. [claude] Built: one bear in each half of the Big Woods. You hear it first. It stands and growls, and charges if you stay. A hit wakes you at home with half the animals and cuts you carried. Chris chose to keep that on Dec 27, over a bear that only bluffs. Three good arrows. The suit takes two hides. Chris chose to keep this model on Dec 27, knowing that its page gives a clear license (CC BY 4.0) but never says who made it, and a clip called CanonBall and gore textures hint it may come from another game. It is easy to swap.
- [~] 9.13 A butcher shop with cuts at different prices, meals made from them, hides to dry, a butcher to hire, and a page that shows the whole line. [claude] Built. Bones and fat are saved for later businesses.
- [~] 9.14 A smokehouse, with a smoker to hire. [claude] Built: hang cuts or fish, split wood, keep the fire in, and take them down after 3 minutes for more than twice the money. Gus does all of it once hired.
- [~] 9.15 Drive a pickup: get in, drive, park, get out. [claude] Built: your El Cajon from Salvage Road, cut from 143,706 triangles to under 15,000, beside the drive at Home from day one (in the garage on farms that have one). Click the driver's door to get in, W/S and A/D to drive, Space to brake, E to get out. The hood, both doors and the tailgate open with a click. Walls, trees, deep water and steep ground stop it. It stays where you park it and has a pin on the M map. The bed is empty until 9.16. No engine sound and no working headlights yet.
- [~] 9.16 Load it by hand: animals on the front rack or in the bed, crates and fish in the bed, and you can see them there. [claude] Built for the El Cajon: open the tailgate, click to set down your basket or an animal, R to pick something else or to shut it. You see it all in the bed. Parked at the market, Hal unloads the baskets for you. Still to come: fish and crates in the bed, and a front rack on your own car
- [ ] 9.17 Unload at the butcher shop, the hunting shed, the smokehouse or the market
- [ ] 9.18 Quick skinning where it fell, for less meat
- [ ] 9.19 Camping and road trips: the camper rack on the El Cajon, pitch a tent at a scenic spot, cook, fish, go home whenever. Asked for by Chris, Dec 27. Needs 9.15 first. Parts are in `HOBBIES_AND_REUSE.md`, number 5.
- [ ] 9.20 Photography and a wildlife journal: photograph animals and views, keep the pictures, fill in the journal. Asked for by Chris, Dec 27. Can be done on foot, before the El Cajon. Parts are in `HOBBIES_AND_REUSE.md`, number 2.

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
- [~] 13.4 Shopkeepers. [claude] The first one is built, at Home's market. The town shops still need theirs.
- [ ] 13.5 Opening hours, lit signs and parked cars

## Phase 14: Animals

- [ ] 14.1 Write down where the deer, rabbit and chicken came from. Make a lighter chicken. Deer: Chris made it with Meshy.
- [ ] 14.3 Cow fields
- [ ] 14.4 Horse fields
- [~] 14.5 Wild deer and rabbits in the woods. [claude] Deer built, 27 in eight herds, waiting for his look. Rabbits not yet.
- [ ] 14.6 Feed the cows and horses, and collect milk for the stand
- [ ] 14.7 Buy your own

**Stop and look:** do the farms feel alive, and is it still 60 fps?

## Phase 15: The look and the sound

- [ ] 15.1 The logo, on a see-through background
- [ ] 15.2 The title screen
- [ ] 15.3 Town signs, price cards and seed packets
- [ ] 15.4 Animal, town and ski hill sounds. Real recordings only (`RULES.md`). Silent since Dec 27, waiting for one: footsteps, the hoe, the bear, the bow, fishing, chopping, cooking, the cash box, car doors, engines and the hens
- [ ] 15.5 Photo mode. To be built with the photography task (9.20). Plan: `GRAPHICS.md`
- [~] 15.6 A funny trailer that plays before the title while the game loads, and is a video file anybody can share. The hunter rides a deer, the fisherman swims after his boat, and a bear gets a neighbor while the farmer goes on selling and the store worker films it. Asked for by Chris, Dec 27. [claude]
- [ ] 15.7 The game fits itself to the browser and computer it is opened on. Already there: it tests the graphics chip, picks Low, Medium or High, and corrects itself while you play. First: a clear message with what to do when a browser cannot run it (it needs WebGPU), and a check in Edge, Firefox and Safari. Then: see if older browsers can run a lighter version. Last: touch controls for phones and tablets, which is a job of its own
- [~] 15.8 First steps for a new player. [claude] Built: one line at the top of the screen says what to do next, from digging the first bed to the first cash, then it goes away.
- [~] 15.9 Sun glows through the crop leaves, like it does through the trees and grass. Plan: `GRAPHICS.md`. [claude] Built: the garden, the home field and the neighbors' corn, beans, wheat and sunflowers. Speed not timed yet
- [ ] 15.10 Dust behind the tractor and the harvester. Plan: `GRAPHICS.md`. To be done with 19.9
- [ ] 15.11 Bumps on the people you stand next to, on Medium and High. Plan: `GRAPHICS.md`. Last of the three
- [~] 15.12 Fewer and quieter sounds. Asked for by Chris, Dec 28. [claude] Built: only birds by day, crickets at night and an owl in the early morning, all real recordings and well under half as loud. Wind, water, forest, planting, picking and watering are silent. Each comes back only when Chris wants it.
- [~] 15.13 Looking into the sun is too much. Asked for by Chris, Dec 28. [claude] Built: a small bright disc with a soft glow, in place of a white hole that washed out half the ground on Medium and High.

## Phase 16: The farmhand and the fields

Like the hired workers in farming sims. Added by Chris, Dec 26. Comes right after Phase 1.

- [ ] 16.1 Field rules, with tests: plow, sow, grow, harvest, and what each crop earns
- [~] 16.2 The tractor, with a plow, a seeder and a trailer. [claude] Tractor, plow and seeder built. The trailer came with 16.10.
- [~] 16.3 The tractor drives a field row by row, and the field changes behind it. [claude] Built: it plows and seeds the whole home field.
- [~] 16.4 The farmhand: a person who walks out, climbs in and drives. [claude] Built. He digs, plants, waters, picks, carries and drives.
- [~] 16.5 The job menu: pick a field, a crop and a buyer, then start the job. [claude] Basic menu, now in the phone on J: what the farm needs, and a switch for each job. No choice of field, crop or buyer yet.
- [~] 16.6 The farmhand hauls the harvest to that buyer, and the money arrives. [claude] Built for the stand, on foot.
- [ ] 16.7 Review by Codex: money and crops always add up, even after a reload in the middle of a job
- [~] 16.8 Slower crops, and time you can stop, slow down or speed up without changing how fast anyone works. [claude] Built: `[` and `]`, or the buttons on the phone. Crops and drying take three times as long.
- [~] 16.9 The whole home field: the tractor plows and seeds all of it, and sprinklers water it. [claude] Built: 1,019 beds in eight strips, up from 60. The corner by the barn stays yours. The harvester (16.10) brings it in.
- [~] 16.10 A harvester, a grain trailer and a grain truck, made in code from the free kit (Apache 2.0). No Meshy. [claude] Built: one job, Harvest the field. He cuts every ripe strip, pours it into the truck and then the trailer, and drives both to the market.
- [~] 16.11 Two more farmhands to hire, who split the jobs between them. [claude] Owen ($300) and Tess ($400), on the crew page once the bunkhouse is up
- [ ] 16.12 Walk up to anyone and talk, like in Dune: the view moves in on their face and you pick what to say
- [~] 16.13 More moves for the people: carrying, sitting, kneeling, chopping, casting a rod, waving, leaning and more. Asked for by Chris, Dec 27. Where to get them: MO1 to MO6 in `PARTS_LIST.md`. First try one free move on Eli's body and look at it up close. [claude] Built first: people wave or nod when they meet, turn to each other and talk with their hands when they have nothing to do, and wave at you. Hal, Walt and Gus only nod: their hands are part of their clothes, so a raised arm pulls the jacket out. Then, asked for by Chris, Dec 28: Eli, Dale and everybody you hire sit down when they have nothing to do, on a crate in the yard or a stump at the camp, and look about or at their phone. Those waiting to be hired look at theirs standing up. They talk to each other less often. Hal, Walt and Gus still stand.

**Stop and look:** does the farm earn on its own while you garden?

## Phase 17: Buying equipment and vehicles

Start by hand, then work up to owning machines. Added by Chris, Dec 27. The idea is in `docs/GAME_DESIGN.md`.

- [ ] 17.1 A plan Chris says yes to: prices, what workers earn, and what a new farm starts with. Suggested prices came in on Dec 27, see `DECISIONS.md`. What you earn from selling has to go up to match.
- [ ] 17.2 A farm supply store where you buy the tractor, tools and field equipment
- [ ] 17.3 A used car and truck lot where you buy a vehicle
- [ ] 17.4 Get in and drive anything you own, the way the first pickup works (9.15 to 9.17)
- [ ] 17.5 Workers earn money, save up and buy their own vehicle on their own
- [ ] 17.6 Farms saved before this keep what they already have, with tests

**Stop and look:** does buying the first truck feel earned?

## Phase 18: The home base

A place at Home for each part of the business. Added by Chris, Dec 27. The plan, the spots and the free parts are in `docs/HOME_BASE.md`. The chicken pens (once 14.2) are 18.8.

- [~] 18.1 The machinery cover, and the signs you walk up to and build from. [claude] Built: $500, held at the sign to build. It stands beside the farm lane, lined up with it, and the machines park and turn there. The harvester and grain truck run 15% faster once it is up. A Home base page on the phone lists every building.
- [~] 18.2 Grain silos: keep the corn or sell it. [claude] Built: $1,500, two silos and a lift beside the machinery cover. The truck and trailer empty the corn into pits. On the phone's Home base page you keep the field's corn or send it to the market, and sell what is kept to a grain buyer whose price changes each game day. A hatch lets you put corn in or take it out by hand.
- [~] 18.3 Farm storage and a packing bench. [claude] Built: $1,000, across the lane from the red barn. It holds 12,000 vegetables and berries. The truck and trailer bring the field's, and the farmhand brings what he picks and keeps the market stocked from it. Hold at the bench to pack 20 in a crate, or let the farmhand pack. A store in town takes the crates every 6 game hours and pays a quarter more than loose. The store's truck is not shown yet.
- [~] 18.4 A garage and workbench. [claude] Built: $750, off the drive behind the house, with your old pickup parked inside. Hold at the workbench to sharpen the hoe ($60), fit a bigger head on the watering can ($90) and sharpen the knife ($150). Each is done once and makes that job much quicker by hand. You cannot drive the pickup yet, that is 9.15.
- [~] 18.5 A hunting shed: hang, skin and cut at home. [claude] Built: $600, behind the red barn by the hay lane. Hang animals on the rail, skin and cut at the table, keep the cuts in the cooler and dry six more hides on its two racks. Click the rail with empty hands to carry the animals again. If you hired the butcher, he comes by every 2 game hours for the cuts and dry hides, but the cutting is yours.
- [~] 18.6 A fishing shed: clean fish into fillets, and keep them on ice. [claude] Built: $450, beside the drive in front of the house. Hold at the table to clean a fish into a tray of fillets: bluegill $6 (whole $4), pike $18 (whole $12). The ice chest keeps 60 fish and trays, and nothing spoils. You carry up to 20 trays to the Fish fridge at the market. The rods on the wall are only for show. Earl cleans there if you turn it on (8.3).
- [~] 18.7 A hydroponic house. [claude] Built: $1,200, in the empty pasture east of the farmhouse. Lettuce, strawberries and tomatoes grow in water channels, a little faster than in soil. It plants, waters and picks itself into crates by the door (240 in all). The store in town picks them up every 6 hours and pays the market price, even while the game is closed. Or turn that off on the phone and take them yourself. You can also pick by hand. No power or plant food to look after yet (7.5).
- [~] 18.8 The chicken coop: hens, feeding and eggs. [claude] Built: $400, at the coop that was already standing by the garden. A fenced yard with an open gate, a feeder, water and three nest boxes. Five hens with names walk, peck, step out of your way and go in at night. One ear of corn makes 4 eggs, about 3 eggs an hour in all, and they sell for $2 each from a new Eggs fridge at the market. Do it by hand, or turn on "Look after the hens" and the farmhand brings corn and sells the eggs. With no corn they stop laying and nothing worse. The hens are drawn in code, so no Meshy. No sound yet, and no egg meals.
- [~] 18.9 Pick which field each farmhand works. [claude] You pick which of the eight strips each one works
- [~] 18.10 The whole home field worked, by you and by the farmhands. Asked for by Chris, Dec 27. [claude] Built: the eight strips are longer and five rows wide (1,994 beds, 1,019 before). "Dig beds" covers the corner by the barn (100 beds, 12 before). You can dig, plant and pick on every square yourself. The machines still need bare ground at the ends to turn. An older farm keeps its beds, and the farmhand plows the rest. Dec 28: the corner that was left out is field now, and bare strips are seeded before the harvest is driven off. The garden you work by hand is a second plot, south of the farm lane. An older save's corner moves there with everything in it.
- [ ] 18.11 Make your own fields somewhere else. Asked for by Chris, Dec 27, for later.
- [~] 18.12 [claude] Step 1 of 4 built: you place the fishing shed yourself and it builds itself in 5 game hours. Lay Home out again so it reads as one planned farm: buildings in groups that make sense, vehicles parked in proper places, less empty grass, more than one field. Animals keep a place. Asked for by Chris, Dec 28. Changed by Chris, Dec 28: the player places the buildings from blueprints, and they build themselves over time. The plan is in HOME_BASE.md. Old saves must keep everything.
- [~] 18.13 Property lines and buying land. [claude] Built: posts along the lines of Home and three pieces of land, For Sale signs, lines and prices on the M map, and a Land list on the phone. River Landing $2,500 (your fishing shed can stand there, and Earl fishes there then), Lake Cabin $6,000, Hunting Camp $8,000. The two cabins do not open yet (18.20). Asked for by Chris, Dec 28. Covers 5.1.
- [~] 18.19 Doors that open on the bunkhouse, with a room behind each. Asked for by Chris, Dec 28. [claude] All eight built, with a stair you can climb: Eli, Dale, Owen and Tess downstairs, Reed, Mae, Earl and Micah upstairs. Each door opens and shuts, each light has a switch, and each room has its owner's colours and things. Things and names appear when you hire somebody; Micah cannot be hired yet. The rooms no longer slow the picture: all eight are drawn together. Left: a real door sound, and people using their rooms.
- [~] 18.20 A base of operations on land you buy: living quarters, work buildings, and crews of fishers or hunters who take trips to it. Asked for by Chris, Dec 28. Plan in HOME_BASE.md. [claude] Step 1 of 5 built: the bridge over the creek. $1,200 at the barricade up North Road, and it builds itself in 8 game hours. Then you can walk and drive to Lake Cabin and Hunting Camp. Next: living quarters with doors that open (18.19).
- [ ] 18.18 Dropped by Chris, Dec 28: a branch of the river at Home. He would rather buy land on the river (18.13).
- [ ] 18.14 A second bunkhouse, and a rec house with a BBQ patio between the two: fridge, games, and a poker and blackjack table played for chips. Asked for by Chris, Dec 28, for later. Places are in HOME_BASE.md.
- [ ] 18.15 An all-in-one livestock barn with paddocks for cows, horses, sheep and pigs. Asked for by Chris, Dec 28, for later.
- [ ] 18.16 Cold store, water tower and fuel tank, and the red barn as the hay and feed barn. Chris said yes, Dec 28, for later.
- [ ] 18.17 A shopping street of brick buildings, wall to wall, in town: dairy, packing house, tannery and more shops. Asked for by Chris, Dec 28, for later.

**Stop and look:** does every part of the business have its place, and does it all sell?

## Phase 19: Growing the business

From one farm to a business with people all over the map. Asked for by Chris, Dec 27. The two farmhands (16.11), a field for each (18.9) and someone to fish for you (8.3) belong with this.

- [~] 19.1 Your hunter uses your hunting shed once you have built it, and the work there runs itself. [claude] Built: he carries what he shoots there, skins and cuts it at the table and hangs the spare hides to dry. If a hunt is on he cuts what you hung there too. Walt still comes by for the cuts and dry hides if you hired him. If not, they wait there for you.
- [~] 19.2 A crew page on the phone: pick any farmhand, hunter or fishing worker by name, and set what that one does. [claude] Built: Crew takes the place of Jobs. Eli the farmhand, Dale the hunter, Walt, Gus and Hal each have a page with what they are doing, their jobs, and hiring for those who cost money, paid once. New people join it as they are built. Earl, who fishes, has one too (8.3).
- [~] 19.3 A bunkhouse at Home, built from a sign, with a bed for each person you hire. [claude] Built, $1,500: eight apartments, Eli and Dale in the first two. The six people to come wait outside it. They cannot be hired yet, so a bed does nothing yet.
- [~] 19.4 More hunters to hire, each with their own jobs. [claude] Built: Reed ($450, tracks animals faster) and Mae ($500, carries them home faster), in Contacts once the bunkhouse is up. They hunt the same woods as Dale, never the same animal, and take turns at the table in the hunting shed. They have the same body as Dale for now, in coats of another colour.
- [ ] 19.5 The Millers' markets: one in town and one by their farm, where you can sell too. [claude] Both buildings are there as stand-ins, marked Opening soon. No selling yet.
- [ ] 19.6 Hunters who work for themselves, seen in the woods, and bring what they shoot to the Millers' markets. [claude] Two stand-ins are at the markets. No hunting yet.
- [~] 19.7 Contacts on the phone: tap a name, they pick up, and their job menu opens. Asked for by Chris, Dec 27. [claude] Built: Contacts takes the place of Crew. Those who work for you come first, then who is for hire, then who is coming. The Hunter and Smokehouse apps are still there too.
- [~] 19.8 Buy buildings on the phone, not by walking up. Asked for by Chris, Dec 27. [claude] Built: the Property app takes the place of Home base. Each building has a page with what it does, its price and a button to buy it. Once it is yours, its settings are on that page, and the garage's tool upgrades can be bought there too. The signs at Home only mark the spots now.
- [~] 19.9 More equipment for the workers to use, not only for farming: for hunting, fishing, the market and deliveries too. Asked for by Chris, Dec 27. Which ones is not picked yet. The fifteen models in `vehicles/improved/` are ready and come first. [claude] Built, the first two: a pickup for the farmhands, who fill it with six full baskets before anybody drives to the market, and a pickup for the hunters, with animals in the bed and on the front rack, who drive them to the butcher.
- [~] 19.10 Move the butcher shop to a proper building of its own, away from the market. Asked for by Chris, Dec 27. [claude] Built: a red shop with a porch, a doorway and a window, on the highway about 80 m east of the market. Claude picked the place; moving it is one line (`SHOP` in `stand.ts`). Walt, his table, the hide racks and everything stored there move with it, and old saves lose nothing. The hunters, the hunting shed and the map must know the new place.
- [~] 19.11 Move the smokehouse to a proper building of its own, away from the market. Asked for by Chris, Dec 27. [claude] Built: next along the highway from the butcher shop, with a store room and a roofed yard for the fire and the wood. Both have a pin on the M map. Gus, the fire, the wood and everything hanging there move with it, and old saves lose nothing.
- [~] 19.12 Move the farmers market to its own large site, apart from the butcher and the smokehouse, with room to add more sections over time. Asked for by Chris, Dec 27. Claude picks the place (Chris, Dec 28). Hal, the stock and the cash box move with it, and the farmhands, the grain truck and the trailer need a way to drive there. [claude] Built: a gravel lot by the highway at the south-west corner of Home, 86 m by 37 m, with free lots on it for new sections. Moving it is one line (`STAND` in `spots.ts`). Everything came with it, and old saves load.
- [~] 19.14 The crew keeps the market stocked, and everybody can do every farmhand job. Asked for by Chris, Dec 27. [claude] Built: once the farm storage is up, whoever has the stand job fills the market by the truckload (up to 400 of each crop, when one is under 100). A harvest stops at a market that is short before the silos and the storage. With two or more farmhands, one stays in the field and the others do the small jobs first: the market, cash, hens, cooking and packing. One can plow while another drives the truck. The storage and the coop have a switch for each farmhand, not only Eli.
- [ ] 19.13 New trades to sell at the bigger market, furniture making first. Asked for by Chris, Dec 27. Needs 19.12 and a plan he says yes to. The other trades are not picked. Woodworking is already in `HOBBIES_AND_REUSE.md`.
- [~] 19.15 Hal cooks: the grill, the stew and the salads, not a farmhand. Asked for by Chris, Dec 28. [claude] Built: he walks to the grill when there is something to cook, and back to his counter. One switch on his page turns it off. The farmhands lost the cooking job.
- [ ] 19.16 Nobody stands around: with nothing to do in their own trade, people help, organize, clean or take a break, and talk to each other. Walt the butcher first. Asked for by Chris, Dec 28. Plan: `PEOPLE_PLAN.md`
- [ ] 19.17 Stats and seniority for everybody. Asked for by Chris, Dec 28. Plan: `PEOPLE_PLAN.md`
- [ ] 19.18 One person you pick runs the day, and tells you what they did. Suggested name: Foreman. You are the Owner. Asked for by Chris, Dec 28. Plan: `PEOPLE_PLAN.md`
- [ ] 19.19 One button that runs the whole farm, so easy a child could make money with it. Asked for by Chris, Dec 28. Plan: `PEOPLE_PLAN.md`

**Stop and look:** does it feel like a business that you run?

[codex] Vehicle art review requested by Chris. The Farmhand is approved. The other fourteen exports are ready for review in `vehicles/improved/`.
