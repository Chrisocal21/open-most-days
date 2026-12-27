# Open Most Days — NPC visual and animation prompt pack

**December 27, 2026.** Chris likes the existing cast direction. These are reusable copy/paste prompts for ChatGPT image references or design discussion, **not authorization for new Meshy models**. Each prompt is a concept for an original character. First inspect the current in-game model and approved farmhand art. Where a character already has a mesh, adapt its paint/clothes/props using existing assets; do not generate a replacement model just to match these references. Future resident prompts are parked. See [NPC_ROSTER.md](NPC_ROSTER.md) and [TOWN_INTERIORS.md](TOWN_INTERIORS.md).

## Shared style and output instructions
Append this block to every individual character prompt below:

> Original adult NPC for Open Most Days, a calm first-person browser game set in a modern rural Midwest town. Realistic human anatomy and everyday proportions, natural faces and age, subtle stylization appropriate for a practical Three.js videogame, not a photograph, not a cartoon. Worn but maintained, grounded clothing, muted cream, barn red, navy, olive, denim, brown and gray as appropriate; no branded clothing, logos, lettering, weapons or accessories in hands. One consistent person in three evenly spaced full-body front, left-side and back views, same height and T/A pose with arms slightly away and separated legs, feet level, plain light-gray background, even neutral lighting, no dramatic shadows, no words. Clear silhouette and garment construction; keep details simple enough for a 15k-triangle character, one 1024 texture and standard humanoid skeleton. Existing character reference takes priority whenever supplied. Output only the design sheet. Do not generate a model, call Meshy, or spend credits.

## Current five — preserve existing meshes

### 1. Eli Mercer — farmhand
> A friendly adult male farmhand in his early-to-mid thirties, natural sturdy build without exaggerated muscles, worn navy baseball cap, cream/barn-red/navy rolled-up flannel shirt, work jeans, muddy boots, gloves tucked into rear pocket. Calm kind eyes and a small knowing smile. Reliable and dry-witted; looks at home around a garden or tractor. Match the already approved farmhand turnaround exactly when it is supplied; do not redesign his face or outfit. 

### 2. Hal Bennett — market clerk
> Approachable late-fifties male market clerk, soft smile lines and slightly tired eyes, simple faded cream work shirt and dark muted green work apron over plain trousers, comfortable well-used shoes, understated reading glasses if compatible with the existing model. Very friendly, chatty without being loud; a person who remembers every regular customer's favorite vegetable. Preserve the existing clerk face, build and model.

### 3. Dale Rusk — hunter
> Early-forties male outdoorsman, relaxed natural posture and practical build, weathered olive field jacket, faded brown cap, plain dark trousers and scuffed hiking boots, small belt pouch; no tactical styling or held gear. Quiet, kind and unusually attentive to birds. Slightly skeptical face, not threatening. Existing farmhand-based body and coat/hat should guide proportions; use layered clothes/hat to distinguish him. Truck reference is separate.

### 4. Walt Kessler — butcher
> Mid-forties male butcher, clean simple light work shirt, practical dark or cream apron, neat trousers, sturdy clean boots, modest hair and understated serious expression with warmth beneath it. Methodical, tidy and gentle, would alphabetize a spice rack. No blood, knives, injury or gore. Preserve his existing Project Baja-derived face/body.

### 5. Gus Voss — smokehouse worker
> Late-fifties male smokehouse worker with relaxed shoulders, faded maroon overshirt or flannel, denim or existing work apron, old soot-worn cap and solid work boots. Thoughtful half-smile, a little weathering and wood smoke on the clothing, not dirty for its own sake. Treats wood choices like deep philosophy. Preserve his existing mesh and face.

## Future residents — accepted direction, pending actual feature approval

### 6. Marlene Miller — neighbor farmer
> Woman in her early sixties, practical sunhat, faded blue denim jacket or overshirt, durable trousers, work boots, lightly sun-weathered face, strong grounded build and warm confident expression. Efficient, cheerful and slightly competitive about tomatoes. No exaggerated farmer costume. She looks like she has quietly run a farm for years.

### 7. Jo Raines — diner owner
> Woman in her forties, navy apron over a cream rolled-sleeve shirt, practical dark trousers, non-slip shoes, hair tied neatly back, strong friendly expression and an energetic but comfortable posture. Brisk, generous, mildly eccentric about the pie forecast. No chef hat, logos or food in hands.

### 8. Nina Patel — seed shop owner
> Woman in her thirties, Indian American small-town horticulture enthusiast, muted earth-tone trousers, lightweight olive or navy fleece vest, pale long-sleeve shirt, simple work shoes, hair neatly tied back, approachable analytical expression. Quietly funny, knowledgeable and comfortable helping beginners. Natural individual features, no visual stereotype.

### 9. Denny Kline — retired weather watcher
> Man in his sixties, wearing a faded rain jacket, plain check shirt, weathered khaki trousers, comfortable old boots and reading glasses, slightly untidy gray hair. Affable and deeply invested in his homemade weather station; puzzled good-natured expression. Everyday clothes, not a costume.

### 10. Vernon "Vern" Bell — the garage theorist
> Man in his late fifties, former maintenance electrician, wearing a well-used navy zip hoodie over a cream faded bandless T-shirt, work jeans, old indoor slip-on shoes or work boots, slightly unkempt gray-brown hair and light stubble, reading glasses pushed above his forehead or hung at the collar. Intelligent, intensely curious, friendly but socially awkward; expressive brows, a shy almost triumphant smile. Looks like he has spent too many evenings investigating the peculiar patterns of his own town. No foil hat, no caricature of mental illness, no weapons, no logos, no documents in hands. Understated ordinary neighbor with a strange hobby, not a villain.

## Animation / voice guidance (reuse first)

| Character | Existing / verify | Optional actions to reuse when available | Voice direction |
|---|---|---|---|
| Eli | existing farmhand rig/idle/walk/work clips | work, plant, water, carry, seated/tractor, wave, talk if available | warm, dry, concise |
| Hal | existing clerk with idle/talk | walk, idle, greet, restock/carry, seated if available | measured friendly market storyteller |
| Dale | farmhand-derived model | walk, idle, carry, kneel, drive seat, point/talk | quiet observational outdoorsman |
| Walt | existing butcher model | idle, walk, talk, carry, work/table interaction | precise gentle deadpan |
| Gus | existing smoker model | idle, walk, talk, carry, tend fire | relaxed contemplative |
| Marlene | inspect local library | idle/walk/talk/carry | warm and confident |
| Jo | inspect local library | idle/walk/talk/serve/carry | brisk and welcoming |
| Nina | inspect local library | idle/walk/talk/carry | smart and understated |
| Denny | inspect local library | idle/walk/talk, clipboard if available | earnest, friendly weather nerd |
| Vern | inspect local library | idle/walk/talk, turn and point at chart, sit, wave | hushed, fascinated, then outright delighted |

No new animation purchases or generated GLBs. Keep existing clip names and bones; only remap clips if needed. Use talk lines as optional text initially; no artificial accent or voice cloning. If using a real new rig later, standardized humanoid, feet on ground, +Z, in-place loop clips and tested asset budget; these are target requirements, not a claim that existing models comply. 
