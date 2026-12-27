# Start here

**Where we left off: Dec 27, 2026, after building the hydroponic house.**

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
Short plain answers, one step at a time, and stop often so I can compact.
```

**To put ChatGPT to work:** give it [docs/CHATGPT_GUIDE.md](docs/CHATGPT_GUIDE.md).

**One question only you can answer:** where did `chicken.glb` come from? If you made it with Meshy, the chicken coop needs no new model.

## If you are an AI tool

1. Read [docs/RULES.md](docs/RULES.md), then [TRACKER.md](TRACKER.md).
2. Before anything else, run `git status` and look at the next part.

### What is on GitHub

Everything up to Dec 27, 2026: the garage (18.4), the hunting shed (18.5), the fishing shed (18.6), this page and the ChatGPT guide. If `git status` shows changed files, they are newer work. **Do not undo, reset or clean them.** Ask Chris before you commit or push. A push updates the live site, https://open-most-days.vercel.app.

### Where the work stands

- The hydroponic house (18.7) is built on this computer. Check `git log` to see if it has been committed and pushed yet.
- Seven of the eight home base buildings are built. All of them wait for Chris to look: refresh, then find the small wooden signs around Home.
- Checks on the last build: types clean, 578 tests pass, the site builds. The save is version 22 and old saves load.
- Speed film, Dec 27, on low, with the hydroponic house built: 64.8 fps on average, slowest 1% 26.5. Slowest places: Big Woods and Home after dark, both 59. Home 60, the garden 68, East Field 64, the Lake 64, the Crossroads 63. The picture stayed at 86 to 100% sharpness. The run just before the building got 60.0, but other small jobs were running then, so do not read this as the building making the game faster. It has not been run with every home base building up.

### What is next

Chris gave Claude the wheel on the order: build one thing, stop for a look and a compact, then go on.

1. **The chicken coop (18.8).** Needs a hen: see the question above.
2. Two more farmhands (16.11), and pick the field each one works (18.9).
3. Drive, load and unload a pickup, and quick skinning (9.15 to 9.18).
4. Fishing: the boat, more fish, somebody to fish for you (8.2 to 8.5).
5. Then talking up close (16.12), the stores (Phase 17) and vehicles for the workers (17.5).

**What matters now:** the game works from start to finish, and everything you make can be sold. Finer detail and extra features come later.

### Known loose ends

- The store's truck that collects crates, from the storage and the hydroponic house, is not shown.
- Buildings at Home are not on the M map. Machines have no engine sound.
- The trailer video stutters while the game loads. "Save the video" has not been tried.
- The market sells slowly.
- Nobody has tried these by hand yet, only with scripts and tests: a full harvest from start to finish, walking into the sheds, taking fillets from the fishing shed to the market, how the faster hoe, can and knife feel, and the butcher's visits to the hunting shed.

### Checking your work

- In `game`: `npx tsc --noEmit`, `npx vitest run`, `npx vite build`
- `tools/look/film.mjs` runs the F9 speed film and prints the frame rates. `tools/look/join.mjs` joins an open window to take pictures. Both need `puppeteer-core` from outside the project, and say how at the top. The copy used before the restart was in a temporary folder and may be gone: install it again in any folder that is not this project.

## Where everything is

[MASTER.md](MASTER.md) lists every file. The ones you will use most:

| File | What it holds |
|---|---|
| [TRACKER.md](TRACKER.md) | How far along, what is next, what is for later |
| [docs/TASKS.md](docs/TASKS.md) | Every task |
| [docs/HOME_BASE.md](docs/HOME_BASE.md) | The plan being built now |
| [docs/HANDOFF.md](docs/HANDOFF.md) | How each piece of the code works |
| [docs/CHATGPT_GUIDE.md](docs/CHATGPT_GUIDE.md) | What ChatGPT makes, with and without Meshy |
