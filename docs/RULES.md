# The rules

Every AI tool follows these. Read them before doing anything. Part of the plan. The front page is [MASTER.md](../MASTER.md).

## The game

**Open Most Days.** A free first-person farming game in the browser, by Probably Fine Studios. Modern day Midwest. The garden is planted and picked by hand, one at a time. A farmhand works the big fields. A roadside stand sells it while you do something else. One map that expands. Calm, warm, a little worn out. No monsters.

It is built from Chris's own games and from free, openly licensed parts, joined by our own code.

## Read before you start

0. **`START_HERE.md`:** where the last session stopped, and what is not committed yet.
1. **`TRACKER.md`:** what is next. Then find that task in **`docs/TASKS.md`**. Do only that one.
2. **`docs/BUILD_NOTES.md`:** speed limits and traps. Read it before touching the land, the buildings, saving or the train.
3. **`docs/HANDOFF.md`:** how the code you are about to touch works.
4. **`docs/PARTS_LIST.md`:** only when your task borrows something.
5. **`docs/LOOK.md`:** only when your task changes how something looks.
6. **`docs/GAME_DESIGN.md`:** when you need to know how a feature is meant to feel.
7. **The idea files** listed in `MASTER.md`: when your task is about people, vehicles, hunting cargo, buildings you walk into, or goods.

If two things disagree: Chris wins, then the live code, then this file, then `TRACKER.md` and `docs/TASKS.md`, then the rest of the plan, then the idea files.

## Lanes

| Tool | Does | Does not |
|---|---|---|
| Claude Code | Builds features and structure | Start the next task without a yes |
| Codex | Reviews, tests, fixes bugs it can show | Add features or restyle code |
| Copilot | Explains code, small edits Chris asks for | Change how the game works |
| ChatGPT | Idea files in `docs/`, and concept pictures | Change code, tick tasks, or change the build order |

- Claim a task in `docs/TASKS.md` before you start: `[claude]`, `[codex]`, `[copilot]` or `[chatgpt]`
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
| Build tool | Vite with pnpm, port 3001 is the default. Chris plays on **port 3003**, and the save is tied to it: `npx vite --port 3003 --strictPort` |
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
5. **The laptop is the judge.** At least 60 fps there. Run the F9 film once before a push that changes how the game looks, not before and after every task. If it fails, make it lighter or take it out. Changed Dec 27, to keep sessions short.
6. **Growth, selling and refunds are pure functions with tests.** Losing a harvest or doubling cash is the worst bug this game can have.
7. **Rules and looks stay in separate files.** Sizes, costs and prices in one, meshes and textures in another.
8. **Never say something works unless you ran it.** If you could not see it on screen, say that.

## Sounds

No placeholder sounds anywhere in the game. Added by Chris, Dec 27. A sound goes in only when it is a real recording of the thing you see happening, with a source and a license. No sounds made in code, and no recording borrowed for something else. Until there is one, that thing is silent.

## Keep testing light

Pictures and long printouts fill up the chat, and then Chris has to compact. Added Dec 27.

1. While building, run only the tests for the files you changed. Run the type check, all the tests and the build once, at the end.
2. Two or three pictures per task, small ones. Chris is the one who judges the look.
3. Print only the last few lines of any command.
4. Rules about money, harvests and saves still get full tests. Never skip those.
5. One task per chat. When it is done, bring `START_HERE.md` up to date and tell Chris to start a new chat.

## Borrowing rules

1. Look in this order: Chris's own games, then the free parts already in `docs/PARTS_LIST.md`, then something new. For anything done by hand, prefer a free repo that has already tested the feel and the physics.
2. Take the smallest useful piece and rewrite it to fit. That is how it becomes ours.
3. **Making it ours does not remove the credit.** Put a comment at the top saying where it came from, who made it and the license. Save the license text in `licenses/`. Add a line to `CREDITS.md` in the same commit.
4. **This repo is public. Only clean files go in.** A model or texture with no written source stays out, even if it came from another game of ours.
5. **No license means no.** A public repo is not permission.
6. No real brands, logos, railroads or car makes
7. **Meshy only for the must-haves** on the short list in `docs/CHATGPT_GUIDE.md`, and only Chris spends the credits. Everything else is free parts or our own shapes. Models Chris already made are fine. Changed by Chris, Dec 27.

## A task is done when

- [ ] Type check, tests and build pass
- [ ] It runs on port 3003 with no errors in the browser console
- [ ] Chris has seen it and said yes
- [ ] The task is ticked in `docs/TASKS.md`, `node tools/tracker.mjs` has been run to update the numbers in `TRACKER.md`, and there is a note in `docs/HANDOFF.md`

## End of a session

Bring `START_HERE.md` up to date: what is not committed, what is next, and anything left loose.

Give Chris a short summary he can paste into his planning chat: done, broken, fps on the laptop, next task, one question if there is one.

## Claude Code only

- You are the builder.
- Before writing code, tell Chris your plan in five lines or fewer and wait for a yes.
- When a task borrows a part, open the real file at the commit in `docs/PARTS_LIST.md` first. Do not write it from memory.
- Chris's other games are usually in folders next to this one. Read from them. Never change them.
