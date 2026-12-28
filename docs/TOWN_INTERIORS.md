# Open Most Days — Walkable town buildings and Vern's garage

**December 27, 2026.** Chris wants hollow buildings that NPCs can live/work in and a hidden conspiracy theorist discovered through his garage. This is a design/asset handoff, not an implementation approval for every phase. Preserve the placed world and the free/open asset rules in `RULES.md`. No new Meshy credits; existing exteriors stay.

## The town should feel occupied

Every important NPC has a consistent sleeping/home location, work location, doorway, and parking spot. The player can enter **public** businesses when open, knock or visit designated residential areas, and see NPCs arrive/leave. Private rooms are not all automatically explorable; avoid building ten fully detailed houses before places have gameplay value. Existing workshops and shops should stay functional. No new building shell if the placed equivalent can be hollowed.

| Priority | Existing location / NPC | Hollow interior and gameplay |
|---|---|---|
| 1 | Home farmhouse / Eli nearby | Entry, kitchen/living nook, bed space, simple desk/computer later; separate farmhand parking and work shed/barn. Home processing bench in a designated utility area, not living kitchen. Keep first-person interaction points. |
| 1 | Existing farm market / Hal | Preserve live market, counter, bins, fridge wall, dairy space, back stockroom and receiving shelf; don't replace. |
| 1 | Existing butcher and smokehouse / Walt, Gus | Keep installed processing stations and layout; functional receiving door, clean holding area, shelves, racks/cold storage, smoke shed and supplies. No graphic props. |
| 1 | Dale's camp | **Two places, do not mix them up:** Dale lives in the small camp behind Home's garden (`CAMP` in `game/src/farm/hunter.ts`), which has no building. The cabin called the hunting camp is far away in the Big Woods (`game/src/world/sites.ts`). Pick one before building. Retrofit a small existing cabin/shed where available, cot, peg hooks, map board, bench, cooler, boot mat; open parking and clear loading area for his rack-equipped pickup. At first he can keep camping rather than invent a second house. |
| 2 | Crossroads diner / Jo | Booths, counter with stools, menu board, short visible kitchen line, stock pantry and rear delivery door. Serve existing menu goods first. |
| 2 | Crossroads seed store / Nina | Shelves, seed drawers, work counter, a few plants, potting table, small stockroom and delivery shelf. |
| 2 | Miller farm / Marlene | Existing neighbor house/farm outbuilding, porch, kitchen/table visible from invited area, barn storage/produce pickup; don't make neighbor land purchasable without approval. |
| 2 | Existing Crossroads house / Denny | Simple invited porch/workbench or garage, weather station outdoors, radio/clipboard and chart. Not the mysterious NPC. |
| 2 | Existing Crossroads house with garage / Vern Bell | Quiet ordinary exterior, usable garage as his main interaction space; no need for full house interior initially. If current house lacks garage, attach a simple original garage using existing wall/door/roof pieces, preserving world coordinates. See below. |
| 3 | Distribution depot | Reuse suitable empty depot/warehouse or a designated farm outbuilding; don't reopen a story-blocked building or replace the boarded-up depot without approval. Receiving, staging, chilled goods area, mixed-order shelves, small office, marked loading dock and van parking. |
| Later | General store, lumber yard, fire station, other houses/shops | Hollow only when needed; use the same shell/fixture system. Leave fire station/general store staffing for later character approval. |

## Farmhand bunkhouse — canonical exterior

Chris confirmed the original two-story eight-unit reference (see [ASSET_TRACKER.md](ASSET_TRACKER.md)). Four private units per floor, cream horizontal siding, navy trim and alternating cream/navy entry doors, barn-red corrugated gable roof, covered full-width lower porch and upper balcony, wooden guardrails, external right-side stairs. Do not use the later single-story concept or commission a second bunkhouse.

For later implementation: eight hollow rooms with separating walls and floors; independent hinged doors with actual openings, simple interior furniture reused where suitable, a walkable upper balcony/stair with colliders and NPC doorway/room anchors. Room assignments and access rules remain to be implemented/approved. No Meshy or new GLB authorized.

## Hollowing workflow (for Claude Code/build team when approved)

1. Inventory actual GLBs, scene instances, materials, origin, vertex counts, current collision and door/window meshes. Existing exterior buildings are derived from threejs-worldgen (AskAlice, Apache-2.0, project already has license). Inspect original editable source/generator and current tools/buildings before changing geometry. No downloading unknown models; check registry and existing credited files.
2. Preserve the exterior silhouette, roof, size, placement, weathering and visible openings. If shell is solid, selectively remove interior-facing blocking volumes/use original building modules or split geometry into roof, walls and floor. Create simple inward-facing wall surfaces with wall thickness, real window openings, a walkable floor and an openable separately pivoted door. Never just remove the entire wall or fake entry with a teleport. Preserve terrain alignment and avoid holes/light leaks.
3. Pair visible opening with separate simplified static collider pieces; no collider sealing doors or blocking interior aisle. Door clearance about 0.9–1.0 m wide where feasible, walkable threshold, test player collision and NPC navigation. Keep same anchors and entrances; player and NPC use same paths. Respect realistic scale and save compatibility.
4. Reuse or build simple original primitives for tables, shelves, door/handle, lights, chairs, crates, benches. Use existing plant/food/cooking/tool assets and licensed sources. Instance repeated objects, use shared atlas/materials. No new brands or logos. Keep local props low-detail and only load detailed interiors when nearby, with no visible popping or double-drawn shells.
5. Use cheap local lighting plus emissive fixtures; don't light every home at once. Day/night transitions, open/closed doorway, navigation, interaction points, accessible first-person views and rear receiving dock. Verify F9 baseline and after. 
6. Build one pilot shell (Vern's garage or the existing diner/seed shop when phase is agreed). Verify exterior unchanged, walk inside without clipping, no light leaks, open/close door, saved state, NPC entry/exit and a 60 fps target on Chris's laptop. Reuse the same modular pattern for other buildings.

## Vernon "Vern" Bell — The Garage Light

**Original fictional character, not a recreation of a specific existing game's NPC.** Vern is a former maintenance electrician, a night owl, and a uniquely earnest theorist who believes the ordinary world of Open Most Days has seams. He tracks repeated patterns of weather, traffic and routine. It is an optional in-world mystery; no assertion about actual reality, no horror, no government accusations, no violence, no mandatory fourth-wall reveal or canonical explanation. Let players decide whether he has found anything or is a charmingly overinvested pattern collector.

### Finding him
- His house is visually ordinary and unmarked: no quest marker or special icon at first. Choose an existing quiet Crossroads residential location with street-facing garage, visible from the road, after inspecting the map.
- **Night discovery:** approximately 10 pm–2 am game time (tunable), on selected nights, conspicuously bright warm-white garage light spills through/under the partly raised garage door and across the driveway. Other houses use subdued normal lighting. Vern's silhouette, a quiet hum and occasional radio chatter are visible/audible only nearby; never a jumpscare.
- **Day discovery:** the garage is shut and the house looks like every other home. Walk up to the garage door/knock interaction; Vern opens it slowly and greets you if available. The door opening is the only daytime discovery clue. Not a random always-open shop, never an explicit marker before discovery.
- After first conversation the location can appear in the journal, not as an unavoidable quest. Garage schedules persist. Visiting after discovery should be possible on predictable hours. Respect player comfort and existing non-combat world.

### Garage set dressing
Realistic modest residential garage: half-raised sectional door (separate pivot/track animation), bright existing-style work lights, old workbench, extension cord, pegboard, a wall clock, salvaged monitors, corkboard and handwritten fictional notes, paper maps, duplicate seed packets, traffic tally chart, an old radio, folding chair and coffee mug. A narrow clear path to Vern. Board and notes are original in-game props with generic text and diagrams; avoid suggesting real conspiracies. Daylight neutral; nighttime one readable pool of bright light, small falloff, no overdraw-heavy effects.

### Conversation arcs (optional, incremental)
1. **First encounter:** he is delighted you noticed the strange light.
2. **Pattern log:** shows his hand-drawn timetable for repeating delivery orders; ask about a harmless anomaly, optionally compare an in-world notebook with what you saw.
3. **Proof?** he presents two identical route records and a strangely synchronized clock. This is manufactured in-game evidence for the fiction, not a reference to hidden quests from other games. It may mean the town is orderly, or something stranger. No enforced ending.
4. **Afterwards:** casual recurring lines about mundane glitches and garage hobbies. The world stays calm and the farming game remains the point. Player may ignore him entirely.

Dialogue:
- "You noticed the light? Good. That's already one more data point."
- "I counted the same delivery truck three times. Now, it could be a delivery truck. That's the boring theory."
- "I'm not saying we're living in a system. I'm saying the system has excellent corn."
- "I have proof. Well. I have three notebooks and an unusually strong feeling."
- "If the sky ever repeats tomorrow, swing by. I'll have coffee."
- "Don't tell Denny. He'd make it about atmospheric pressure."
- "This town runs like clockwork, except the clock. I haven't cracked that part."
- "You want to see the charts, or just hang out? Either's fine."

Vern's vehicle: an old charcoal/primer-gray compact sedan with mismatched hubcap, trunk full of ordinary tools; same V02 family. Usually parked near garage. Voice quiet, awkward, curious, playful. Distinct from Denny the weather hobbyist. 

## Visual reference prompt (not generated)
> Show the existing worn Midwest Crossroads house at night from the approaching first-person road, ordinary houses with dim porch lights nearby, one modest garage door partially raised with a strangely bright warm white workshop light spilling across the driveway. Inside a cluttered but tidy enough workbench, papers and charts, salvaged monitors, plywood shelves, a friendly older electrician's silhouette, original generic charcoal sedan parked aside, no weapons or horror, a calm rural night, natural realistic slightly stylized game art, no real brands. A second view in daytime with the same garage fully closed and no obvious clue; preserve supplied in-game exterior screenshot and location.
