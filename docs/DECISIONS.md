# What is decided, and what is not

Part of the plan. The front page is [MASTER.md](../MASTER.md).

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
- Meshy only for the must-haves, on the short list in [CHATGPT_GUIDE.md](CHATGPT_GUIDE.md) (Dec 27). Before that, no new Meshy at all.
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
- The bear can knock you down, and it costs you half of what you carried (Dec 27)
- Each worker gets a vehicle, to go out, load up and bring things in (Dec 27)
- Use as many good free parts as we can, as long as they fit the look, the license and the 60 fps rule

- Dec 27, 2026: Crops grow slower, and you can pause, slow down or speed up time like in farming sims. It never makes workers or machines faster.
- Dec 27, 2026: Order after that: the whole field, a harvester with a grain trailer and truck, two more farmhands, then talking to people up close. The fishing worker comes after these.
- Dec 27, 2026: A funny trailer plays before the title screen. It is a finished video, not the game playing live, so it can start while the game loads and can be shared.
- Dec 27, 2026: You start farming and hunting by hand and work up to owning machines. A farm supply store and a car dealer sell them. Workers buy their own vehicles with the money they earn, without you doing anything.
- Dec 27, 2026: The home base comes first: a place at Home for each part of the business, the chicken coop included. Then crew fields, then hunting with a truck, then fishing and other activities. For now, just being able to do it and sell it. Buying land and deeper mechanics come later. This replaces the order above.
- Dec 27, 2026: Hiring somebody is paid once. What workers earn never comes out of your cash.
- Dec 27, 2026: Free parts whenever possible: free repos, free models, free everything.
- Dec 27, 2026: Get the whole game working first. Finer detail and more features come after that.

- Dec 27, 2026: Player pickup visual and Stage 1 driving/reuse approved: adapt Salvage Road first, use Project Baja for measured cargo and later physics if needed, and keep Least Concern collision optional. No paid vehicle model; free paint, separable interactive parts, relaxing handling. Cargo and accessories are later stages. See [PLAYER_PICKUP.md](PLAYER_PICKUP.md) and [CURRENT_HANDOFF.md](CURRENT_HANDOFF.md).
- Dec 27, 2026: Visual approvals are not Meshy spending approvals. Check the [asset registry](ASSET_TRACKER.md) for exact status; Tess/Mae and production assets remain held, fish are low priority, and the existing raw bunkhouse must be fixed rather than regenerated.

- Dec 27, 2026: Chris selected his original Salvage Road **El Cajon** as the player vehicle instead of the generic pickup body. Preserve the modular doors/hood/tailgate, visible cargo, trailer hookup and purchasable hood/front/bed/camping/fishing/mobile-processing attachments. Source code is existing, but original geometry is 143,706 triangles; optimize and verify performance before integration. No new Meshy. [PLAYER_PICKUP.md](PLAYER_PICKUP.md) is canonical.

- Dec 27, 2026: Chris asked to plan the full rural-life hobby expansion in GitHub: optional old-car collecting/customization, exploration/photography, foraging, woodworking/camping, production hobbies, collecting and deliveries. Canonical roadmap [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md); expand the already-named Still Runs Auto rather than duplicate shops, use owned/free assets first. Player can relax while the farm works. Planning scope approved, each new implementation/price/asset still requires review; current TRACKER order unchanged.

- Dec 27, 2026: Buildings and other things for the property are bought in an app on your phone, not by walking up to them.
- Dec 27, 2026: You give people jobs by opening Contacts on your phone and tapping their name, the way you call somebody in GTA.
- Dec 27, 2026: The people need more moves. Where to get them is in [PARTS_LIST.md](PARTS_LIST.md), MO1 to MO6. It does not change the build order.
- Dec 27, 2026: Graphics, on Claude's advice: sun through the crop leaves first, then the El Cajon, then photography built together with photo mode. Machine dust goes with the worker equipment. Bumps on people come last. Plan: [GRAPHICS.md](GRAPHICS.md).
- Dec 27, 2026: Chris wants the butcher shop and the smokehouse out of the market yard, each in a proper building somewhere else, and the farmers market moved separately to a large site, because the business will grow into furniture making and more. Tasks 19.10 to 19.13. The places, and when to build them, are not picked yet.
- Dec 27, 2026: Chris said yes to the El Cajon standing on the drive from day one, without buying the garage first. It stands just beside the gravel, because the grain truck uses the drive.
- Dec 28, 2026: A farmhand takes full loads to the market, not one basket at a time. Baskets and animals are loaded at an open tailgate, and you see them in the bed or on a rack.
- Dec 28, 2026: The ground under buildings is gravel. It must not look like a plot to plant in.
- Dec 28, 2026: Hal cooks. A farmhand does not work at the market's kitchen.
- Dec 28, 2026: Very few sounds, only real ones, low in the background: crickets at night, owls in the morning, birds most of the day.
- Dec 28, 2026: People should never stand around with nothing to do, everybody gets stats, and one person can be put in charge. The automation must be so easy a child could make money with it. How is in [PEOPLE_PLAN.md](PEOPLE_PLAN.md), waiting for a yes.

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
- [ ] Prices for machines and vehicles. Suggested, Dec 27, none of it in the game: farm cart $200, plow $250, seeder $450, grain trailer $1,250, tractor $1,400, harvester $6,500, older sedan $550, old pickup $750, motorboat $850, better pickup $1,450, work van $1,600, grain truck $2,800. Workers earn $70 to $110 a game day toward their own vehicle, about 8 to 10 days for the first. Chris wants selling to pay more to match, and all of it can still change.
- [ ] Final names for the farmhand (Eli Mercer?) and the hunter (Dale Rusk?), both on the crew page as Eli and Dale for now, and who the fishing worker is
- [x] Where did `chicken.glb` come from? No longer needed: the hens are our own shapes, made in code. The file stays out of the repo.

## Tests that decide things

- [ ] 0.2 Is the new land smooth on the laptop? If not, use Least Concern's ground.
- [ ] 0.9 Do the tomatoes look real enough? If not, look for other crops before Phase 1.
- [ ] 1.9 Is it relaxing?
- [ ] 2.10 Can you see the seam? If yes, the train does the joining.
