# Start here

**Where we left off: Dec 27, 2026, after the bunkhouse (19.3) and stand-ins for the rest of Phase 19.**

## If you are Chris

**To play it on your computer:** open this folder in VS Code, open a terminal, and paste:

```
cd game
npx vite --port 3003 --strictPort
```

Then open http://localhost:3003. Use the same address each time, because your farm is saved under it.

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

Everything up to Dec 27, 2026: the crew page, the bunkhouse, the hunter using the hunting shed, the stand-ins for Phase 19, and ChatGPT's idea files. **Testers are playing the live site, and a push updates it: https://open-most-days.vercel.app. Ask Chris before you commit or push.** If `git status` shows changed files, they are newer work. **Do not undo, reset or clean them.**

### Where the work stands

- The chicken coop (18.8) is built, committed and pushed.
- The first steps for a new player (15.8) are built. Pushed.
- All eight home base buildings are built. All of them wait for Chris to look: refresh, then find the small wooden signs around Home.
- Checks on the last build: types clean, 612 tests pass, the site builds. The save is version 23 and old saves load.
- Speed film, Dec 27, on low, on a new farm with the stand-ins in: 64.0 fps on average, slowest 1% 25.2 (63.0 and 26.2 before them). Under 60: Big Woods 54 (was 57) and Home after dark 58. Home 61, the garden 68, East Field 64, the Lake 66, the Crossroads 62. The picture stayed at 86 to 100% sharpness. It has not been run with the bunkhouse or every home base building up.

### What is next

Chris gave Claude the wheel on the order: build one thing, stop for a look and a compact, then go on.

1. **Growing the business (Phase 19).** The hunter uses your hunting shed (19.1) and the crew page (19.2): built, waiting for a look. So is the bunkhouse (19.3). The new workers and the Millers' markets are stand-ins: they are there, but do nothing. All their names, lines, signs and colours are in `game/src/farm/cast.ts`, for ChatGPT's work to replace. Next is making them real, starting with two more farmhands (16.11, 18.9).
2. Drive, load and unload a pickup, and quick skinning (9.15 to 9.18). Chris approved Stage 1 driving and selected his existing Salvage Road El Cajon (optimize source geometry first); see [PLAYER_PICKUP.md](docs/PLAYER_PICKUP.md) for scope, source files and tests. Cargo and optional add-ons follow review; no Meshy.
3. Fishing: the boat, more fish, somebody to fish for you (8.2 to 8.5).
4. Then talking up close (16.12), the stores (Phase 17) and vehicles for the workers (17.5).

Asked for by Chris, Dec 27, spot in the order not picked yet: **the game fits itself to the browser and computer it is opened on (15.7).**

**What matters now:** the game works from start to finish, and everything you make can be sold. Finer detail and extra features come later.

### Known loose ends

- ChatGPT's workers (`docs/NEW_WORKERS.md`) and Millers (`docs/MILLER_MARKETS.md`) have different names from the stand-ins in `game/src/farm/cast.ts`. They are not in the game yet. Ask Chris before swapping them in.
- The Meshy bunkhouse is on this laptop only, in `assets-library/incoming`. It is 186 MB and 5.9 million triangles in one piece, so it cannot go in the game or on GitHub as it is. The doors are not separate.
- Chris approved the first step of driving and selected his existing Salvage Road El Cajon as the player model: `docs/PLAYER_PICKUP.md`, task 9.15. No new Meshy.
- Suggested prices for machines and vehicles are in `docs/DECISIONS.md`, not in the game. ChatGPT's full list is `docs/STORE_PRICES.md`.
- The store's truck that collects crates, from the storage and the hydroponic house, is not shown.
- Buildings at Home are not on the M map. Machines have no engine sound.
- The trailer video stutters while the game loads. "Save the video" has not been tried.
- The hens make no sound yet.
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
