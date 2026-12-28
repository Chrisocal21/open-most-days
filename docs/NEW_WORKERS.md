# Open Most Days — Six new hireable workers

**December 27, 2026.** Job 1 of Chris's updated ChatGPT handoff. Names, biographies, clothes, hiring prices and small bonuses are proposed until Chris approves. Eli and Dale keep their existing roles. Use the same existing mesh family wherever possible; no new models or Meshy calls in this task. All work remains optional/automatable.

## Worker roster

### 1. Owen Harlan — farmhand 2 (29)

Owen used to deliver supplies around the county, so he is the guy who always remembers where things go. He is an easygoing, practical optimist who regards a well-stacked crate as an art form.

- **Body:** existing farmhand; recolor clothes and use a different existing cap if available.
- **Clothes:** dusty charcoal cap, faded sage-green shirt, stonewashed blue jeans, brown work boots.
- **Strength:** carries a little more per trip.
- **One-time hiring cost:** **$300** (proposed).

| Type | Line |
|---|---|
| Plain | Morning. Looking good out here. |
| Plain | I'll keep things moving. |
| Plain | Take your time. |
| Work | I'll bring the next load over. |
| Work | That row looks ready. |
| Work | I've made room for the harvest. |
| Funny | I stacked the crates by personality. |
| Funny | My boots have their own little farm going. |

### 2. Tess Adler — farmhand 3 (35)

Tess is a quietly confident gardener who genuinely enjoys turning a rough patch of soil into something useful. She speaks in short, patient sentences and makes even an unfinished job feel manageable.

- **Body:** proposed single new female worker, shared with hunter 3; original mockup must be approved before Meshy.
- **Clothes:** faded burgundy cap (separate optional game accessory), warm tan canvas jacket over cream shirt, faded dark-blue jeans, brown leather boots.
- **Strength:** plants slightly faster.
- **One-time hiring cost:** **$400** (proposed).

| Type | Line |
|---|---|
| Plain | Good to see you. |
| Plain | One thing at a time. |
| Plain | We've got a good rhythm today. |
| Work | I'm getting these seeds in. |
| Work | This patch could use a drink. |
| Work | I'll take care of the next row. |
| Funny | I asked the tomatoes nicely. It worked. |
| Funny | The weeds don't respect boundaries. |

### 3. Reed Calder — hunter 2 (46)

Reed is a former trail-maintenance worker who knows the local woods almost by heart. He's calm, self-contained and loves keeping meticulous little notes about what he sees along the way.

- **Body:** existing hunter, recolored clothing.
- **Clothes:** faded rust-brown cap, slate-blue field coat, khaki work trousers, dark brown hiking boots.
- **Strength:** finds eligible animals a little quicker.
- **One-time hiring cost:** **$450** (proposed).

| Type | Line |
|---|---|
| Plain | Hey. Quiet morning. |
| Plain | Good day for a walk. |
| Plain | See you back in town. |
| Work | I'll check the next stretch of woods. |
| Work | I'll bring this one straight to Walt. |
| Work | Plenty of ground left to cover. |
| Funny | A squirrel just audited my entire route. |
| Funny | My field notes have field notes. |

### 4. Mae Brooks — hunter 3 (36)

Mae grew up exploring the creeks and tree lines around town, and she likes being outside more than almost anything. She's matter-of-fact, warm and very patient, with a tendency to give wildlife completely ordinary human names.

- **Body:** same proposed female worker rig as Tess; no second new mesh.
- **Clothes:** separate faded navy cap, olive canvas jacket over gray shirt, dark charcoal work jeans, weathered tan hiking boots.
- **Strength:** hauls whole game a little faster.
- **One-time hiring cost:** **$500** (proposed).

| Type | Line |
|---|---|
| Plain | How's your day going? |
| Plain | I'll be around. |
| Plain | Nice to get out for a bit. |
| Work | I'll take the longer path back. |
| Work | I'll keep the next load together. |
| Work | Walt can handle the rest. |
| Funny | That rabbit looks like a Gerald. |
| Funny | Nature has terrible customer service. |

### 5. Earl Finch — fishing worker 1 (58)

Earl is a lifelong local angler who takes his time, listens more than he talks, and remembers good fishing spots by landmarks rather than names. He's the reassuring kind of person who can sit in silence without making it awkward.

- **Body:** Chris's existing `fisherman` in the asset library, preserve rig; inspect exact clips before adapting.
- **Clothes:** faded navy cap, muted blue-gray fishing shirt or coat, tan trousers, dark brown boots.
- **Strength:** fish bite a little more often while he is working, within normal game balance.
- **One-time hiring cost:** **$350** (proposed).

| Type | Line |
|---|---|
| Plain | Afternoon. |
| Plain | No hurry out here. |
| Plain | Take a seat if you like. |
| Work | I'll try the deeper water. |
| Work | Got another fish for the market. |
| Work | I'll bring this catch back. |
| Funny | I told the fish I'd be reasonable. |
| Funny | My retirement plan was more of this. |

### 6. Micah Torres — fishing worker 2 (32)

Micah is an enthusiastic weekend angler who turned his favorite pastime into his favorite job. He's cheerful, observant and prone to getting just a little too invested in the personalities of fish.

- **Body:** same existing `fisherman` mesh; recolor only, no duplicate model.
- **Clothes:** dull mustard cap, faded rust-red flannel or work coat, olive-gray trousers, scuffed dark boots.
- **Strength:** carries a few more fish per delivery.
- **One-time hiring cost:** **$450** (proposed).

| Type | Line |
|---|---|
| Plain | Hey! Good to see you. |
| Plain | What a day, huh? |
| Plain | I'll be down by the water. |
| Work | I'll move to the next spot. |
| Work | Bringing the catch in shortly. |
| Work | I'll make another run after this one. |
| Funny | That pike and I have history now. |
| Funny | I am extremely popular with mosquitoes. |

## Animation and approval gate

**No Meshy until Chris explicitly approves the individual visual mockup.** Chris alone authorizes spending credits; no batch generation or separate animation purchase without approval. The six profiles above do not authorize any generation. Use existing meshes and animation clips first.

- Both added men working the farm/hunting use the current rig and existing applicable motion set; recolor shared materials without modifying other workers. Use the existing fisherman rig for Earl and Micah. Its stand/walk/talk/listen clips are known from Chris's handoff; fishing-specific work motion must be checked rather than assumed.
- The planned female worker must be actually animatable, not a still GLB. After her mockup is approved, use one clean full-body geometry with separated limbs, standard humanoid armature compatible with the existing farmhand skeleton where feasible, no held tools or permanent hat, about 10k triangles, embedded texture at 1K where possible, meters, feet at zero, front +Z. Test skin weights at shoulders, elbows, hips, knees and fingers.
- Initial export: **Idle, Walk, Run** in place, named and loopable. Before spending additional credits test existing farmhand animations on the new rig: talk/gesture, carry, hoe/dig, planting, watering, harvesting, crouch and seated driving if available. Existing exact clip names and retarget compatibility need to be inspected. Do not promise that retargeting works until it is tested.
- If required motion is unavailable, record what is missing, cost (if any), and options for Chris to approve. Do not send a static or unverified character as complete. Fish models have no character rig requirement; per the latest handoff, the game animates fish in code.
- Bonuses/prices are small suggestions and not live balance. Never add penalties or paid purchases in real money. No new behavior/code in this file.

**Next per handoff:** Miller family and the two markets. Do not change existing files or phase/status checkboxes.
