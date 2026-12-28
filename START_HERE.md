# Start here

**Where we left off: Dec 28, 2026.** Built and tested: the farmers market on its own gravel lot (19.12), a pickup each for the farmhands and the hunters (19.9), loading your El Cajon by hand (9.16), Hal cooking (19.15), and fewer, quieter sounds (15.12). All of that is on GitHub. So is people waving, nodding and talking to each other (16.13). So is Earl Finch, who fishes for you (8.3). So is the whole home field filled in, and a second plot for the garden you work by hand (18.10). So is placing the fishing shed from a blueprint (18.12, step 1). So are property lines and buying land (18.13). So is the bridge over the creek (18.20, step 1). So is Eli's room in the bunkhouse, with a door that opens (18.19). So are the other three rooms downstairs, for Dale, Owen and Tess, the stair you can climb, and the four rooms upstairs for Reed, Mae, Earl and Micah. So are the bunkhouse rooms made fast (18.19), a softer sun to look into (15.13), and people who sit down with nothing to do, some of the time on their phones (16.13).

**First thing next session (Chris said yes, Dec 28): make a full field faster.** The yard next to a full field ran at about 23 to 29 fps on low in a test farm, with or without the people and seats. The cause has not been measured yet, so measure before changing anything.

**Next:** Chris's gate, Dec 28: farming, fishing, hunting and cooking come first, and nothing big until he says all four are finished ([docs/ENGINEERING_ROADMAP.md](docs/ENGINEERING_ROADMAP.md)). Where they stand:

| | Working | Missing |
|---|---|---|
| Farming | By hand and by the crew, from seed to sale | Chris's look |
| Fishing | By hand and by Earl: catch, ice, clean, sell. Hal grills it and Gus smokes it | Chris's look |
| Hunting | By hand and by the hunters, with trucks | One-click unloading of your own car at the butcher shop (9.17): today you carry each animal in. Chris's look |
| Cooking | By hand and by Hal | Chris's look |

Chris asked on Dec 28, one step at a time, with a "next" from him between: (1) fill in the field: built and pushed. (2) A plan for laying Home out again (18.12): written in [docs/HOME_BASE.md](docs/HOME_BASE.md), and he said yes. (3) Build that, one step at a time, starting with placing the fishing shed from a blueprint: that step is built and waits for a look. (4) Property lines and buying land (18.13): Chris moved this up, so it was built next, is pushed, and waits for a look. No river branch. (5) A base of operations on bought land, with crews who live there (18.20), the plan is in HOME_BASE.md. He said yes to the first step, the bridge: built, and it waits for a look. It is pushed. Then living quarters with doors that open: all eight rooms in the bunkhouse and the stair are built and wait for a look. Next are the cabins, and people using their rooms.

Also waiting: Chris plays all four and says which are finished. Then one-click unloading at the butcher shop (9.17). The five questions in [docs/PEOPLE_PLAN.md](docs/PEOPLE_PLAN.md) and 19.19 come after that.

This was a safe place to stop: nothing is half done. All checks pass.

## If you are Chris

**To play it on your computer:** open this folder in VS Code, open a terminal, and paste:

```
cd game
npx vite --port 3003 --strictPort
```

Then open http://localhost:3003. Use the same address each time, because your farm is saved under it. A farm on 3003 does not show up on 3000.

**To carry on with Claude:** start a new chat in this folder and paste:

```
Read START_HERE.md and docs/RULES.md, then carry on from where we left off.
Short plain answers. Do one task, keep the testing light, then stop.
```

**To put ChatGPT to work:** give it [docs/CHATGPT_GUIDE.md](docs/CHATGPT_GUIDE.md).

## If you are an AI tool

1. Read [docs/RULES.md](docs/RULES.md), then [TRACKER.md](TRACKER.md) and [docs/CURRENT_HANDOFF.md](docs/CURRENT_HANDOFF.md).
2. Before anything else, run `git status` and look at the next part.

### What is on GitHub

Everything up to Dec 27, 2026: the crew page, the bunkhouse, the hunter using the hunting shed, the stand-ins for Phase 19, ChatGPT's idea files and names, the faster loading, Owen and Tess as real farmhands, Contacts (19.7), the Property app (19.8), the notes about more moves (16.13), and the graphics plan (`docs/GRAPHICS.md`). ChatGPT pushes notes often, so pull before a push, and keep both sides of this file. **Testers are playing the live site, and a push updates it: https://open-most-days.vercel.app. Ask Chris before you commit or push.** If `git status` shows changed files, they are newer work. **Do not undo, reset or clean them.**

### Where the work stands

- The chicken coop (18.8) is built, committed and pushed.
- The first steps for a new player (15.8) are built. Pushed.
- All eight home base buildings are built. All of them wait for Chris to look: refresh, then open Property on the phone (J) to buy them. The small wooden signs at Home mark the spots.
- **The El Cajon (9.15) is built, waiting for a look.** It stands beside the drive at Home. Click the driver's door, drive with W A S D, Space to brake, E to get out. A script drove it from Home to the market road and back with real keys. The F9 film has not been run with it: Chris's own Chrome was using the graphics chip. At one spot, showing and hiding it made no difference that could be measured.
- Checks on the last build: types clean, 678 tests pass, the site builds. The save is version 30 and old saves load.
- A field full of grown plants is slower than before: 53 fps at its edge against 60, and 41 in the middle of it against 48, on low, before the last trim. The F9 film has not been run since: it uses an empty field, and another program was using the graphics chip.
- **Still to measure: what the sun in the leaves (15.9) costs.** It should be close to nothing, because it is worked out per corner of a leaf. It could not be timed: a Chrome window of Chris's had been using 98% of the graphics chip. Close other Chrome windows first, then time a full field on low, and run the F9 film. It was not run before the push of Dec 27: Chris asked to push without it.
- Loading takes about half as long: 54 and 42 seconds, against 99 and 84 before, on the laptop on low, two loads each of the built site, one after the other.
- Speed film, Dec 27, on low, on a new farm, with the faster loading: 66.2 fps on average, slowest 1% 26.3 (65.1 and 26.5 with the old loading, filmed right after). Under 60: Big Woods 57. Home 63, the garden 70, East Field 65, the Lake 66, the Crossroads 65, Home after dark 61. The picture stayed at 86 to 100% sharpness. It has not been run with Owen and Tess hired, the bunkhouse, or every home base building up.

### What is next

Chris gave Claude the wheel on the order: build one thing, stop for a look and a compact, then go on.

1. **Growing the business (Phase 19).** The hunter uses your hunting shed (19.1) and the crew page (19.2): built, waiting for a look. So is the bunkhouse (19.3). Owen and Tess can be hired in Contacts once the bunkhouse is up (16.11), and you pick which strips of the field each farmhand works (18.9): built, waiting for a look. The other new workers and the Millers' markets are still stand-ins that do nothing. Their names, lines and signs are ChatGPT's, in `game/src/farm/cast.ts`. You call people in Contacts (19.7) and buy buildings in Property (19.8), both on the phone: built, waiting for a look. Reed and Mae the hunters (19.4) and the whole home field (18.10): built, waiting for a look.
2. Drive, load and unload a pickup, and quick skinning (9.15 to 9.18). Chris approved Stage 1 driving and selected his existing Salvage Road El Cajon (optimize source geometry first); see [PLAYER_PICKUP.md](docs/PLAYER_PICKUP.md) for scope, source files and tests. Cargo and optional add-ons follow review; no Meshy.
3. Fishing: the boat, more fish, somebody to fish for you (8.2 to 8.5).
4. Then talking up close (16.12), the stores (Phase 17) and vehicles for the workers (17.5).

**The order right now** (Chris said yes to Claude's order, Dec 27):

1. The El Cajon, step one (9.15), and the crew keeping the market stocked (19.14). Built, waiting for a look.
   The butcher shop and the smokehouse in buildings of their own (19.10, 19.11): built, waiting for a look. Next, the farmers market on its own large site (19.12).
2. Photography and a wildlife journal (9.20), together with photo mode (15.5)
3. Camping (9.19), which needs the El Cajon
4. More equipment for the workers (19.9), with dust behind the machines (15.10). Suggested first: a truck for the hunters, a boat for fishing, a delivery van for the market. Chris has not picked.
5. Bumps on the people you stand next to (15.11), judged on the gaming PC
6. Later: your own fields (18.11)

**New from Chris, Dec 27, and next in the order:** move the farmers market to its own large site (19.12), with room for furniture making and more trades (19.13).

**Least Concern was checked for graphics worth reusing.** The list is at the end of [docs/GRAPHICS.md](docs/GRAPHICS.md). The best two are rain and cheaper light on the grass. Chris has not said yes to either.

Also asked for, spot in the order not picked yet: **the game fits itself to the browser and computer it is opened on (15.7)**, and **more moves for the people (16.13)**, with the sources in `docs/PARTS_LIST.md`. ChatGPT's list of 17 hobbies is `docs/HOBBIES_AND_REUSE.md`: a plan only, for after the current work.

**What matters now:** the game works from start to finish, and everything you make can be sold. Finer detail and extra features come later.

### Known loose ends

- **Loading still takes 40 to 55 seconds** on the laptop, on low.
- Owen and Tess look like Eli, in clothes of a slightly different colour, until they have bodies of their own. Their names go on their bunkhouse doors when you hire them.
- ChatGPT's people, lines, hiring prices and market names are in the game as stand-ins (`game/src/farm/cast.ts`). Tess, Mae, Leah and Marlene still have the man's body. The new woman worker is on hold until Chris picks her for Meshy. The two market signs are lettering for now, not painted pictures.
- The Meshy bunkhouse is on this laptop only, in `assets-library/incoming`. It is 186 MB and 5.9 million triangles in one piece, so it cannot go in the game or on GitHub as it is. The doors are not separate.
- Loading the El Cajon's bed (9.16) and its add-ons wait for Chris's look at the driving: `docs/PLAYER_PICKUP.md`.
- Suggested prices for machines and vehicles are in `docs/DECISIONS.md`, not in the game. ChatGPT's full list is `docs/STORE_PRICES.md`.
- The store's truck that collects crates, from the storage and the hydroponic house, is not shown.
- Buildings at Home are not on the M map. Much of the game is silent until there are real recordings (15.4): the trailer still has sounds made in code. The El Cajon's headlights do not light the road.
- The trailer video stutters while the game loads. "Save the video" has not been tried.
- At normal speed the first money takes about 30 minutes, even with the farmhand on every job. The guide tells new players to speed time up.
- On Dec 27 everything you can do by hand was tried by a script with a real mouse and keys, and it all worked. No person has played it through yet. Not tried: walking the whole way between places, how the faster tools feel, the butcher's visits to the hunting shed, a bear, and planters.

### Checking your work

- In `game`: `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `tools/look/film.mjs` runs the F9 speed film and prints the frame rates. `tools/look/join.mjs` joins an open window to take pictures. Both need `puppeteer-core` from outside the project, and say how at the top. The copy used before the restart was in a temporary folder and may be gone: install it again in any folder that is not this project.

## Where everything is

[MASTER.md](MASTER.md) lists every file. The ones you will use most:

| File | What it holds |
|---|---|
| [TRACKER.md](TRACKER.md) | How far along, what is next, what is for later |
| [docs/CURRENT_HANDOFF.md](docs/CURRENT_HANDOFF.md) | Latest Chris approvals, pickup scope, asset queue and links to detailed plans |
| [docs/TASKS.md](docs/TASKS.md) | Every task |
| [docs/HOME_BASE.md](docs/HOME_BASE.md) | The plan being built now |
| [docs/HANDOFF.md](docs/HANDOFF.md) | How each piece of the code works |
| [docs/CHATGPT_GUIDE.md](docs/CHATGPT_GUIDE.md) | What ChatGPT makes, with and without Meshy |
