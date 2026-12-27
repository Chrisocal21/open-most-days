# The home base, and what comes after it

Asked for by Chris, Dec 27, 2026. Part of the plan. The front page is [MASTER.md](../MASTER.md). Tasks are in [TASKS.md](TASKS.md), Phases 18 and 9.

**The goal for now:** you can do each thing, and you can sell what comes out of it. Deeper mechanics come later.

**Free parts only.** Free repos, free models, free textures, or shapes made in our own code. The one Meshy exception is a hen, if we need one (see [the ChatGPT guide](CHATGPT_GUIDE.md)). Each one needs a written source and a license that allows a public project.

## How a base building works

The same way every time, so the next one is quick to add:

1. A small wooden sign stands on an empty, marked spot at Home, with the name and the price.
2. Walk up and hold to build it. The money comes out of your cash and the building appears, finished.
3. It has a bench or a door to use by hand, and a spot to park or load beside it.
4. It has a page on the phone. A worker can run it later.

Nothing you can do today gets locked behind a building. Each one adds something. Buildings never break, and old saves load with the spots empty.

Prices are small to start and get set when each one is built. Placing pieces yourself is Phase 4, later.

## The buildings, in order

| Task | Building | Where | What you can do there | Free part |
|---|---|---|---|---|
| 18.1 | **Machinery cover:** a tall open-sided roof | Over the harvester, truck and trailer, along the south side of the farm lane and lined up with it | Park the big machines out of the rain. This one also builds the signs and the buying. | Our own code, with the metal and wood textures we have |
| 18.2 | **Grain silos** | Beside the cover | Store corn. Pick on the phone: sell it now, or keep it and sell when you like | The silo already in the game (Apache 2.0) |
| 18.3 | **Farm storage** and a packing bench | By the red barn | Store potatoes, carrots, onions and the rest. Crate them to sell | The machine shed already in the game (Apache 2.0) |
| 18.4 | **Garage** and a workbench | By the driveway | Park your pickup. It comes with an old one you can drive (9.15) | Our own code, or the machine shed again |
| 18.5 | **Hunting shed:** hanging rail, skinning table, hide rack | Near the hunter's camp, where a truck can reach | Skin and cut up animals at home, using the butcher shop's rules | Our own code, and the rack and table we have |
| 18.6 | **Fishing shed:** cleaning table, ice chest, rod rack | By the driveway | Clean fish into fillets, which sell for more than whole fish, and keep them on ice | Our own code, and the fish we have |
| 18.7 | **Hydroponic house** | The empty pasture east of the farmhouse | Lettuce, strawberries and tomatoes in water channels. It waters and picks itself | Greenhouse from KonstruktJS (B5 in the parts list) once its license is checked, or our own code |
| 18.8 | **Chicken coop:** yard, feeder, water, nest boxes, five hens | The coop already standing there | Feed them, collect eggs, sell eggs | The coop we have. Hens: the old chicken file if Chris can say where it came from, else a new one from the short Meshy list. |

Exact spots get checked against the roads, the workers' paths and the machines' turning room when each one is built.

## Fields and crew

| Task | What |
|---|---|
| 16.11 | Hire two more farmhands on the phone |
| 18.9 | Pick which field each farmhand works, on the phone |

You start with three places to send someone: the **South Field** and the **North Field** (the big field, four strips each) and the **Barn Garden**. Each field has a name and an owner in one list, so land you buy later just joins it. The hay meadow north of the woods is already yours. It can become the next field once this works.

Two farmhands never do the same bed, and they take turns with the one tractor and the one harvester.

## Hunting, trucks and loading

Already in the game: skinning, eight cuts of meat at different prices, hides, drying, the butcher shop and selling it all.

| Task | What |
|---|---|
| 9.15 | Drive a pickup: get in, drive, park, get out |
| 9.16 | Load it: carry an animal to the truck and hold to put it on the front rack or in the bed. You see it there. Crates and fish go in the bed. |
| 9.17 | Unload at the butcher shop, the hunting shed, the smokehouse or the market |
| 9.18 | Quick skinning where it fell: less meat, easier to carry. Take it whole for all of it. |

Room on the truck, from [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md): the front rack holds one deer or boar. The bed holds a bear and a deer, or five deer. The hunter's pickup in `vehicles/improved` already has the rack and marks for both spots.

An animal is only ever in one place: on the ground, on your back, on the truck or at a table. That gets tests, so nothing is lost or doubled by a reload.

## Fishing and other activities

**Fishing first, in this order:**

1. A small motor boat on the lake. The model is made.
2. More fish: trout in the creek, bass in the lake, catfish deep down (8.2)
3. A worker who fishes for you (8.3)
4. Better rods, line and bait (8.4)
5. Fish traps you set and check later
6. Your own dock (8.5)

**Then, best fun for the least work first:**

| | Activity | What you get |
|---|---|---|
| 1 | Pick mushrooms and wild berries in the Big Woods | Food to sell and cook |
| 2 | Cut and split firewood | Fuel for the smokehouse, and bundles to sell |
| 3 | Find shed antlers and arrowheads | A shelf at home to show them off |
| 4 | Tree stands and blinds you climb into (9.7) | Better hunting |
| 5 | Pheasants, then ducks at the Marsh (9.3) | New hunting |
| 6 | Beehives | Honey |
| 7 | Tap maple trees | Syrup |
| 8 | Horseshoes and cornhole in the yard | Just for fun |
| 9 | County fair: biggest fish, best vegetable | Ribbons for the wall |
| 10 | Photo mode (15.5) | Pictures to share |

Only the ones with a number in brackets have a task so far. The rest are ideas until Chris picks them.

## Later

Buying land and other fields, more detailed mechanics for each building, building piece by piece, and power and plant food for the hydroponic house.
