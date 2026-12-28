# Placeholder vehicles

Fifteen simple vehicles for the workers and the farm, built in code. No Meshy. The seeder, harvester, grain truck and grain trailer are in the game, from `improved/`. The rest are not yet.

![All fifteen](placeholders/all-vehicles.jpg)

Each has a `.glb` model in `placeholders/` and four views in `placeholders/pictures/`.

| File | For | Notes |
|---|---|---|
| `farmhand-pickup` | Eli | Faded blue, one odd fender, toolbox |
| `hunter-pickup` | Dale | Olive, front cargo rack, bed rails, cooler, box |
| `smoker-pickup` | Gus | Cream and barn red, wood rack and logs |
| `fisher-pickup` | The fishing worker (no name yet) | Rod rack, cooler, tackle box |
| `butcher-van` | Walt | Off-white, blank sides |
| `clerk-sedan` | Hal | Beige, older compact |
| `delivery-truck` | The delivery business, later | Roll-up back door |
| `farm-cart` | Any farm worker | Small cart with a dump bed and two crates |
| `harvester` | The field | Reel, auger, cab, grain tank, unloading pipe |
| `grain-truck` | The field | The bed tips from the back |
| `grain-trailer` | The tractor | Hopper with a side chute |
| `seeder` | The tractor | Ten discs |
| `flat-trailer` | The tractor or a pickup | Hay bales can be hidden |
| `fishing-boat` | The lake | Small flat boat with a motor |
| `boat-trailer` | A pickup | The boat sits on `spot_boat` |

The four pickups share one shape, so improving one can improve them all. The game already has its own tractor and plow.

## Player vehicle V01-P — El Cajon (existing model selected, not implemented)

Chris selected the original **El Cajon** from Salvage Road (`18193a4`, `src/render/elCajon.ts`, `createElCajon`). This is the canonical player vehicle; the previously mocked generic pickup silhouette is superseded. Keep original coupe-utility shape, four independent wheels and existing 14 part groups/hinge functions. The current source contains 143,706 triangles; optimize for OMD's 15k target and test before import. Reuse existing NPC pickup accessories as appropriate, measuring fit on El Cajon. Keep all NPC pickup base models and their variants unchanged. See [Asset Tracker](../docs/ASSET_TRACKER.md) and [player vehicle plan](../docs/PLAYER_PICKUP.md). No new base for each hobby; no Meshy.

- All actual cab doors (including any rear access doors) open independently with hinge pivots; usable cab, seat, steering wheel, dashboard; front wheels steer and all four roll. Hood independently opens with simple visible engine bay; tailgate independently opens. Paint and glass remain separately editable. Use first-person entry/exit and accessible cargo attachment zones (future gameplay, Claude Code).
- Never fuse tools, cooler, crates, toolbox, rod rack, bed accessories, roof/hood racks, animal cargo, hay, boxes, supplies or trailers to the truck. Make them reusable independent meshes/GLBs with appropriate attachment sockets. Keep the default bed empty. Use a working shared hitch socket for the existing flat trailer and boat trailer; trailers attach/detach while parked, with saved connection state. Optional front game rack, separate shallow hood rack, flat removable bed-top camper platform, mobile butcher bench and separate tannery bench, bed utility rails/rack, fishing rod holders/cooler and toolbox are purchasable using in-game money at Still Runs Auto. Paint is free. Keep mounts clear of door/hood/tailgate hinge arcs and driver sightline; remove hood cargo before opening. Camper deck reserves a measured bed attachment zone; workshop modules deploy/stow only while parked. Preserve intact bed panels and a rear hinged tailgate. See [player pickup plan](../docs/PLAYER_PICKUP.md) for configuration definitions. Proposed modular parts are not a requirement to simulate full mechanical repair.
- Use existing node/part names where present and add stable new names only when actually needed; e.g. `door_driver`, `door_passenger`, `hood`, `tailgate`, `steering_wheel`, `spot_driver`, `spot_hitch` and consistent cargo anchors. Hinge/axle origins must be tested. Removable parts should be independently selectable, hidden, swapped and persisted, without changing base geometry.
- GLB export must be checked for named relevant nodes, distinct moving pieces, correct pivots, unobstructed cabin/bed, materials, and budget. Never accept a fused visual-only mesh as a fully interactive vehicle. Not authorized for Meshy; reuse first.

## Rules for whoever improves them

Better shapes, wear, rust, mud, seams and textures are all welcome. Please keep these the same, or the vehicle will not work in the game:

1. **Size and direction.** 1 unit is 1 metre, y is up, the front faces +z, and the ground is y = 0.
2. **Part names and pivots.** Wheels, `reel`, `header`, `header_auger`, `unload_pipe`, `tailgate`, `grain_bed`, `dump_bed`, `door_back`, `motor` and `propeller` move. Anything called `load_...`, plus coolers and boxes, can be hidden. Keep each one a separate object with the same name and the same origin.
3. **`spot_...` empties.** They mark the driver, the cargo and the hitch. Keep them where they make sense on the new shape.
4. **Paint stays apart.** `paint` is the body colour and `paint2` the second colour, so one vehicle can be recoloured. Keep glass, metal, rubber and lights as their own materials.
5. **Size limits.** Up to 15,000 triangles each (these use 500 to 8,300), and one shared 1K texture set.
6. **Looks.** Worn but cared-for, 1980s to 1990s Midwest. No real brands, badges or shapes copied from a real model. No weapons on the trucks.
7. **Sources.** Only free parts whose licence allows use in a public project. Write down where each came from. No Meshy.

Save improved models in a new folder, `vehicles/improved/`, with the same file names. Leave `placeholders/` alone, because the tool below writes over it.

## Making them again

    node tools/vehicles/vehicles.mjs <threejs-worldgen folder> vehicles/placeholders

The shapes are our own. The code that turns them into models uses the mesh builder from threejs-worldgen (AskAlice, Apache 2.0, commit 625146f).
