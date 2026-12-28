# The home base, and what comes after it

Asked for by Chris, Dec 27, 2026. Part of the plan. The front page is [MASTER.md](../MASTER.md). Tasks are in [TASKS.md](TASKS.md), Phases 18 and 9.

**The goal for now:** you can do each thing, and you can sell what comes out of it. Deeper mechanics come later.

**Free parts only.** Free repos, free models, free textures, or shapes made in our own code. No Meshy was needed for these. Each one needs a written source and a license that allows a public project.

## How a base building works

The same way every time, so the next one is quick to add:

1. A small wooden sign stands on an empty, marked spot at Home, with the name and the price. It only marks the spot.
2. Buy it in the Property app on your phone (changed by Chris, Dec 27: no walk-up buying). The money comes out of your cash and the building appears, finished.
3. It has a bench or a door to use by hand, and a spot to park or load beside it.
4. It has its own page in the Property app. A worker can run it later.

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
| 18.7 | **Hydroponic house** | The empty pasture east of the farmhouse | Lettuce, strawberries and tomatoes in water channels. It waters and picks itself | Our own code, and the plants we have |
| 18.8 | **Chicken coop:** yard, feeder, water, nest boxes, five hens | The coop already standing there | Feed them, collect eggs, sell eggs | The coop we have. The hens and the yard are our own code. |

Exact spots get checked against the roads, the workers' paths and the machines' turning room when each one is built.

## Laying Home out again: you place the buildings (18.12)

**Chris said yes, Dec 28. Step 1 is built and waits for a look. Steps 2 to 4 are not started.** The map: [home-layout.png](home-layout.png). It shows areas, not fixed spots. This replaces the earlier plan that moved each building to a set place.

**What Chris asked for, Dec 28:**

- A new farm starts with only the farmhouse and the original silo. The player chooses where every other building goes.
- You put down a blueprint, and the building goes up by itself over time, with moving parts you can watch while you work.
- The big field fills the whole block inside its roads, following their angles. No sheds, trucks or gardens in that block.
- The farmhouse moves to a quiet place of its own, away from the work.
- Vehicles park by the bunkhouse, across the dirt road from the field.
- Businesses do not crowd one corner by Home. They go on a shopping street of brick buildings, wall to wall.
- Yes to a cold store, a water tower, a fuel tank, and the red barn as the hay and feed barn.

**The areas** (metres, x east, z south; checked when built):

| Area | Where |
|---|---|
| Big field | The block west of the drive, north of the farm lane: about 2.5 times today's field |
| Building yard | x -176 to -128, z -198 to -84. Sheds, barn, storage, cold store and the rest |
| Vehicles and bunkhouses, with the rec house and patio | x -176 to -128, z -80 to -55 |
| Animals: the all-in-one livestock barn and paddocks | x -122 to -34, z -196 to -126 |
| Your home | x -120 to -34, z -118 to -56 |
| Second field | The hay field that is already yours, x -282 to -62, z -366 to -256 |
| Brick shopping street | In town, along Elm Street, x -328 to -312, z 104 to 192 |

**The order, stopping for a look after each:**

1. **Built.** Placing, tried on one building, the fishing shed: pick a spot, turn it, see green or red, and it lines up with the nearest road. It then builds itself: posts, walls, roof. Earl finds his own way to it.
2. The other Home buildings. The workers use the way-finding Earl already has. The trucks' routes are drawn by hand today, so they need a new way to reach a building wherever it stands.
3. The farmhouse moves and the big field fills its block, a part at a time, with the speed measured at each part. A full field already runs under 60 fps on the laptop.
4. The brick shopping street (18.17), then the new buildings (18.14 to 18.16).

**Land you buy (18.13), instead of a branch of the river.** Chris, Dec 28: no river branch. Property lines and buying land come next, before the other Home buildings, because people will want land with fishing or hunting on it. The hunting shed stays at Home. A hunting cabin and a fishing house are out on the land you buy.

**Built, Dec 28.** Chris said yes to these three. Prices are first guesses:

| Land | What is there today | Price |
|---|---|---|
| River Landing | Bare river bank at the end of the River landing lane, about x -408, z -250. A place for the fishing shed | $2,500 |
| Lake Cabin | The cabin by the boat ramp, x -392, z -470. Becomes the fishing house | $6,000 |
| Hunting Camp | The cabin at the end of Lake Road, x 334, z -492, with deer, rabbits and boar close by | $8,000 |

You can still fish and hunt everywhere without buying anything. Lake Cabin and Hunting Camp are north of the creek. The bridge on North Road is out until you mend it: hold the mouse on the barricade and pay $1,200 once. It builds itself in 8 game hours, and then you can walk and drive to both.

**A base of operations on land you buy (18.20).** Asked for by Chris, Dec 28: "a full blown base of operations", where you hire fishermen or hunters who take trips to it and live there. Suggested, not built:

| Building | Fishing base | Hunting base |
|---|---|---|
| Living quarters | Fishing house: beds for four, a stove, a porch | Hunting cabin: beds for four, a stove, a porch |
| Work | Fishing shed: clean and ice | Skinning shed: skin, cut, hang hides |
| Keep it cold | Ice house, holds the catch until the truck comes | Meat locker, the same |
| Place of its own | Dock with a small boat | Tree stands and blinds |
| For both | Smokehouse, wood shed, a parking spot for the pickup, a fire pit where they eat and talk | |

How a trip goes: you pick who goes and to which place. They drive there, live there, and work from there. When the ice house is full, one of them drives a full load home or to market. Nothing is lost if you forget about them.

The order: (1) mend the bridge, so people and trucks can get there: built, Dec 28; (2) the living quarters, with doors that open; (3) sending a crew, first Earl to the water; (4) hunters to the camp; (5) the other buildings, each placed from a blueprint like the fishing shed.

**Doors on the bunkhouse (18.19).** The four downstairs open, since Dec 28, each onto a room with a bed, a light and its owner's things: Eli, Dale, Owen and Tess. Owen's and Tess's have bare hooks and only a number on the door until you hire them. The four upstairs are still drawn on a solid block, and nobody can climb the stair yet. They are for Reed, Mae, Earl and Micah. The same doors and rooms are used for the cabins, so this is done once.

**Old saves:** everything bought, stored or growing is kept, and is never paid for twice. A building that stands where the big field grows moves to the building yard, and you can move it from there for free.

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
