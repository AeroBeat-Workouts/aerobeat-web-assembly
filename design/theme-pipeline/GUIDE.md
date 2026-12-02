# How to make an AeroBeat theme

This guide takes you from an idea ("a theme for the winter holidays") to a theme that athletes can play in. It assumes you know web 3D (WebGL, a scene graph, shaders, WebXR) but nothing about AeroBeat.

AeroBeat is a fitness rhythm game. The player is called the **athlete**. The athlete stands still and hits notes with their hands, using a VR headset, a webcam, a mouse or a touch screen.

Worked example: `aerobeat-theme-winter-holidays` (the first pilot theme). Read its `README.md` and `theme.json` alongside this guide.

Sources of truth, in order. If this guide disagrees with one of them, the source wins:

| What | Where |
|---|---|
| The manifest contract (every field and limit) | `aerobeat-web-contracts` `src/theme-kit-contracts.js`; rationale in `docs/decisions/theme-kit-contract.md` |
| The menu theme contract (the code side) | `aerobeat-web-contracts` `src/menu-theme-contracts.js`; the code guide is "How to create an AeroBeat menu theme" at the end of `aerobeat-web-assembly/src/menu/README.md` |
| Verbs (the toys) | `aerobeat-web-assembly/src/menu/README.md`, section "Verbs" |
| The pipeline tools | this folder: `README.md`, `TEMPLATE.md`, `checklist.mjs`, `reviewer-prompt.md` |
| The plan and the checklist | `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md`, sections 3 and 4 |

## 1. What a theme is

A theme is one 360° place that the athlete stands in, for both the menus and gameplay.

- **One place, two uses.** The menus float in the place, and songs are played in the same place. There is no separate gameplay scene.
- **360°.** In VR the athlete can turn all the way round and look up and down. Every direction must look right.
- **Built for an occasion.** A holiday, a film or game release, a sports event, a season, or an evergreen theme that is not tied to a date.
- **Two parts in one repo.** A theme repo (`aerobeat-theme-<id>`) holds a JavaScript **theme module** (`src/index.js`, the code that draws things) and a JSON **manifest** (`theme.json`, plain data about the theme).

Why two parts: the game client must decide whether it can run a theme before it downloads it. Code cannot be inspected without loading it, so everything the client needs to decide goes in the manifest.

Coordinates, used everywhere in this guide:

- One world unit is one metre.
- The athlete stands at the origin and faces north. North is -Z, east is +X, up is +Y.
- The ground is the plane y = 0. The athlete's eye is 1.6 m above it.
- A **bearing** is degrees clockwise from north (east is +90).

## 2. What is fixed and what a theme sets

A theme changes how things look. It never changes how the game plays.

### Gameplay shapes are fixed; a theme sets only colours

- Notes, arrows and equipment always have AeroBeat's own shapes.
- A theme supplies exactly three gameplay colours: `gameplay.noteColors.left`, `gameplay.noteColors.right` and `gameplay.playfieldColor`.
- These replace per-song colours. Songs no longer colour their notes.
- The validator refuses any other key under `gameplay`.

Pick note colours that differ in hue as well as brightness, and that stand out against your scenery and your panels. Winter Holidays uses ice blue (left), warm gold (right) and a snow-white playfield.

### The menu runtime owns input

The **menu runtime** is the shared code in `aerobeat-web-assembly/src/menu`. It runs every theme.

- The runtime owns the screen flow, hit areas, every input (mouse, touch, webcam wrists, VR controllers and hands) and its rules.
- The theme owns the looks: sky, scenery, target visuals, motion and effects.
- A theme never handles input and never touches the DOM. It adds no window or document listeners.
- Toys in the scenery (verbs, section 4) follow the same split: the runtime turns input into a verb; the theme only draws the result.

### Every theme supplies a floor, HUD parts and a preview image

The validator refuses a theme without any of these. There are no generic fallbacks.

- **Floor.** A platform under the athlete that grounds them in VR. It is real geometry, never painted. It never rotates. The playfield track runs onto its north edge, so the track never cuts off before the athlete. Winter Holidays uses a packed-snow disc with a low timber rim that leaves a gap at north for the track.
- **HUD parts.** Styled parts for the in-song gameplay panel: the panel, its header, playlist rows, the progress timeline, the level indicator, round icon buttons and their icons. The **HUD** (heads-up display) is the panel the athlete sees while playing.
- **Preview image.** A generated image for the theme picker grid. It must be a real capture of the theme with **no UI loaded**: no menu targets, no menu content, no wrist marker and no Exit VR, just the place. Capture it with the menu hidden (`menu.setHidden(true)`), not as concept art (checklist line 25).

### The placement rule

Every scene element gets one documented placement decision:

- **skybox**: painted into the panorama (the 360° background image);
- **geometry**: real 3D meshes;
- **impostor**: a flat picture (a card or poster) placed in 3D.

**If it moves, it is not in the skybox.** Water, falling snow, smoke, fireworks, flickering lights and trains are geometry or impostors. The validator refuses an element with `moves: true` and `placement: "skybox"`.

Two more lessons from earlier themes belong with this rule:

- **Viewpoint height.** The panorama must look painted from a standing athlete's eye (1.6 m). One earlier painting looked as if seen from about 10 m up, and the athlete felt like a giant. Record the painting's camera height in the manifest's `viewpoint`.
- **Attach effects to real surfaces.** An effect (a waterfall, a lantern glow, chimney smoke) must sit on a measured bearing and height. Otherwise it floats off its surface in VR.

## 3. The manifest, field by field

The manifest is `theme.json` next to the theme module. Its schema is `aerobeat/theme_kit`, version 1.

The contract (`src/theme-kit-contracts.js`) holds every exact limit. This section names the key ones only. Check the rest in the contract, because numbers copied into docs drift.

Validate as you go. In a theme repo built from the template, `npm run check:kit` runs the contract's validator on `theme.json`. It lists every problem at once. `npm run check:kit -- --fix` rewrites asset sizes and hashes from the files on disk.

| Field | What it holds | Key rules |
|---|---|---|
| `schema`, `version` | `"aerobeat/theme_kit"`, `1` | A client that does not know the kit version shows its default theme instead. |
| `id` | Stable theme id | Kebab-case, for example `winter-holidays`. It is the catalog id and the playlist's `themeId`. |
| `name` | Display name | Follows the generic-names rule (section 8). |
| `themeVersion` | The theme's own release, for example `0.1.0` | Bump it when you publish a change. |
| `occasion` | `{kind, from, to}` | `kind` is `holiday`, `release`, `sport`, `season` or `evergreen`. `from` and `to` are ISO dates: when the theme is featured. |
| `minClient` | Lowest game client version that can run it (`x.y.z`) | Checked before download. |
| `viewpoint` | `panoramaEyeHeight` (metres) and a `scale` note | The camera height the panorama was painted from, and how its scale matches 1 unit = 1 m. |
| `environment` | `panorama`: one entry per quality tier (`quest` required, `desktop` optional) with URL, size and bytes; `sun`: bearing and elevation | The `quest` tier has a maximum size (see `themeKitQuest2Budget.panorama`). |
| `elements` | One row per scene element: `id`, `placement`, `moves`, `anchor`, `reason`, and optional `kind` | The placement rule (section 2). `anchor` names a surface or a bearing and height. `kind` may never be a person or animal (section 8). |
| `floor` | `elementId`, `shape`, `radius`, `topHeight`, `rotates`, `trackJoin` | `elementId` names a geometry element of kind `structure` or `terrain`. `rotates` is `false`. `trackJoin.bearing` is 0 (the track always arrives from north). Radius and widths: `themeKitFloorLimits`. |
| `palette` | Named colours: `sky`, `ink`, `accent`, `panel`, `panelInk`, `cue`, `guard`, `obstacle`, `receptor` | `#RRGGBB`. Note colours are not here; `gameplay.noteColors` is their only source. |
| `typography` | Font family, weights, file URL, licence | Fonts are open-licence (for example OFL) and bundled with the theme. |
| `menuStyle` | `bubbles` or `panels` | The two menu styles that exist. You pick one and recolour it. |
| `worldUi` | Menu distance, eye height, text backing, minimum contrast | Menus sit 1.5–2 m away at a 1.6 m eye. Every piece of text sits on a theme background element: a panel, mat or pill (`textBacking` `panel` or `mat`; checklist line 23). Text fits its container, with an ellipsis when it is cut (line 24). Contrast is at least 4.5:1 for normal text and 3:1 for large text, measured against the real background. |
| `hud` | Styles for the gameplay HUD parts | Required, every part (list: `themeKitHudParts`). Each styled slot gives fill, stroke, ink, radius, font size, glow and an optional texture, plus optional per-state overrides (`themeKitHudStates`). Icons are image URLs or `"builtin"`. |
| `gameplay` | `noteColors.left`, `noteColors.right`, `playfieldColor` | Exactly these three colours. Any other key is refused. |
| `verbs` | `[{name, version, fallback}]` | Names and versions come from the verb registry (`themeKitVerbs`). `fallback` is `off` or `ambient`. Use `[]` for no verbs. |
| `budget.measured` | Measured Quest 2 numbers | Copied from the budget meter and the frame gate, never guessed. Any value over its limit is a problem. `coreBytes` and `totalBytes` must equal the sums of the asset list. |
| `assets` | Every shipped file: URL, bytes, SHA-256, tier | Tier `core` is needed to show the menu; `lazy` loads in the background after. |
| `preview` | URL, width, height, bytes, SHA-256 of the picker image | 16:9 or 4:3, with a size cap (`themeKitPreviewLimits`). Also listed in `assets` as `core` with the same bytes and hash. |
| `provenance` | Models and licences used to make the art, checklist result, reviewer | Keeps commercial safety visible. The reviewer must be named once the checklist has a verdict. |

The Quest 2 budget is the floor every theme must fit; every device gets the same theme. The key limits (exact values in `themeKitQuest2Budget`):

- Core download about 8 MB, total download about 25 MB (binary megabytes).
- 100k triangles and 80 draw calls for **the whole visible scene, menu included**, not only your scenery.
- A frame time of 13.9 ms (72 Hz) on an emulated Quest 2.
- A per-prop ("hero asset") limit, so no single prop eats the scene budget.

## 4. Verbs

A **verb** is a small toy in the scenery, outside the menu targets. The athlete can pop a bubble, draw in the snow, launch a firework or spin a floating object.

The runtime owns the input on every device. The theme registers a shape and a callback through `ctx.verbs` and draws the result. Full API: the "Verbs" section of `src/menu/README.md`.

| Verb | What the athlete does | What the theme gets |
|---|---|---|
| `pop` | Selects an ambient object (click, tap, a webcam wrist passing over it, or a VR trigger or pinch aimed at it) | `onPop` once; the object is disabled until the theme re-arms it |
| `draw` | Presses and drags across a declared surface, such as snow in front of the athlete | `onStroke({phase, point, uv})` with phase `start`, `move` or `end` |
| `launch` | Selects open sky, at least 15° up by default | `onLaunch({direction, point})` once per press, rate-limited |
| `spin` | Grabs a floating object and flicks it; it keeps turning with inertia (VR uses the grip button, not the trigger) | The runtime rotates the entity itself; optional `onSpin` and `onRelease` callbacks |

```js
ctx.verbs.pop(entity, { radius, onPop });
ctx.verbs.draw(entity, { extent: [4, 2], onStroke: ({ phase, point, uv }) => {} });
ctx.verbs.launch({ onLaunch: ({ direction, point }) => {} });
ctx.verbs.spin(entity, { radius: 0.5, axis: 'y', onSpin: ({ angularVelocity }) => {} });
```

### Capability check and fallback

Themes ship faster than clients update, so a theme may use a verb that an older client does not know.

- The client publishes the verbs it supports and their versions (`ctx.verbs.supported`, for example `{pop: 1, draw: 1, launch: 1, spin: 1}`).
- The manifest lists each verb the theme uses, with its version and a `fallback`.
- `fallback: "off"` means the toy is simply not there.
- `fallback: "ambient"` means the theme plays the effect on its own (for example, fireworks go off by themselves).
- **A theme is never refused because of a verb.** Each supported verb is on; each unsupported verb uses its fallback.
- A client refuses a theme only when it does not know the kit version, or is older than `minClient`. It then shows its default theme and logs why.
- `themeKitSupport(manifest, client)` in the contract makes this decision.

In code, feature-detect: register a verb only if `ctx.verbs` offers it. Winter Holidays registers `draw` only when the runtime has it, and its tests check that draw is off against a runtime without it.

### Menu targets always win

Verbs must never steal a menu press, and must never block menu input.

1. **Menu targets win.** A click, tap, press or wrist on a menu target selects it and reaches no verb. In VR, a press goes to the nearest thing along the ray: a verb object, a draw surface, or open sky (which is infinitely far). If a hovered menu target is nearer, the target gets the press.
2. **The menu band never reaches a verb.** The **menu band** is every shown target plus a wrist radius. Nothing starts there, the launch sky ends at it, and a stroke ends as soon as its pointer enters it. So never put a draw surface or a launch area inside the band.
3. **Resting wrists never start a verb.** A wrist that is resting (arms down) or already over a surface must leave it once before it can use it.
4. **Off during gameplay.** All verbs pause while a song is played, so they can never interfere with scoring.
5. **Reduced motion keeps verbs on.** Shorten your own effects when `ctx.reduced` is set.

## 5. The pipeline, step by step

Every theme goes through the same 13 steps. Most steps name a tool in this folder.

Shorthand used in the commands:

```sh
P=~/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-pipeline   # this folder (branch theme-kit-pipeline until merged)
T=~/.dsh/projects/aerobeat/aerobeat-theme-<id>                            # your theme repo
```

Clone `aerobeat-web-assembly`, `aerobeat-web-contracts` and the theme repo side by side under `~/.dsh/projects/aerobeat/`; the tools find each other by relative path. Python tools need `opencv-python-headless` and `numpy`. Wrap every browser run on a shared machine in the browser lock: `flock ~/.dsh/projects/aerobeat/.browser.lock <command>`.

### Step 1. Brief

Write one page:

- the occasion and the place;
- the compass layout: what is at north, east, south and west;
- what moves;
- the menu style (`bubbles` or `panels`) and the verbs;
- the palette direction;
- the placement decision for every element (skybox, geometry or impostor, with a reason).

Then scan the brief for blocked names and living things before any image is made:

```sh
node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief brief.md --skip crops,contrast,xr,budget,quest2
```

Read lines 7 and 15 of the output. Fix the brief until both are clean.

### Steps 2–5. Panorama

The **panorama** is a 360° image in **equirectangular** form (often "equirect"): a 2:1 image where the horizontal axis is bearing and the vertical axis is elevation. North is the image centre and east is to the right. The left and right edges meet at south; that joint is the **wrap seam**.

The method is the one that worked for frutiger-aero and Winter Holidays. Full record, with every round and every lesson: `design/theme-concepts/winter-holidays-360/README.md` on branch `theme-kit-winter-pano` of `aerobeat-web-assembly`. Its scripts are in that folder's `scripts/`.

**Get a GPU first.** Ask the Coordinator for a GPU machine. Use only the machine and claim the Coordinator assigns. Do not use cookie; it was returned to Derrick. Agree a lock file for that machine's GPU with the Coordinator, and run every GPU job under it:

```sh
export GPU_LOCK=<lock file the Coordinator names>   # every GPU job on that machine takes this lock
```

**Models.** Both are Apache-2.0:

- FLUX.2 klein base 4B (black-forest-labs), the image model.
- `nomadoor/flux-2-klein-4B-360-erp-outpaint-lora`, file `flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors`. A **LoRA** is a small add-on that teaches the model one skill; this one paints a whole 360° equirect in one pass, with matching left and right edges.

`klein360w.py` expects the models in `~/.dsh/tmp/pano-v2/hf/klein-base-4b` and `.../hf/klein-360-lora`. It streams layers to fit a 10 GB GPU. `seamredo.py` expects them in `~/theme-kit-pano/klein-base-4b` and `~/theme-kit-pano/klein-360-lora` and loads the whole model onto the GPU. Put the models where the script you run expects them.

**Step 2. Reference views.** The image model paints one view per compass heading (N, E, S, W) from your brief. A round config (copy `scripts/winter-r4.json`) holds the views, the seeds, a `style` and a `pano_prompt`. Each view keeps only its horizon band (`keep_rows`), and the views leave wide gaps between them, so the LoRA owns the sky, the ground and the joins.

**Step 3. Panorama rounds.** The LoRA outpaints the whole sphere from the reference views in one pass, one 2048×1024 image per seed. Run 4–8 seeds a round:

```sh
S=<checkout of branch theme-kit-winter-pano>/design/theme-concepts/winter-holidays-360/scripts
export PANO_OUT=~/.dsh/tmp/pano-<id>              # your own output folder, not a shared one
flock "$GPU_LOCK" ~/.dsh/tmp/pano-v2/venv/bin/python $S/klein360w.py <id>-r1.json
```

Outputs land in `$PANO_OUT/out/<round>/pano_s<seed>.png`. On an RTX 3080 a panorama took about 150 s. Expect 2–5 rounds.

Log every round in the theme's concept README as **defect → change → result**: what was wrong in the crops, what you changed in the config, and what the next round did.

Lessons from the pilots:

- **Say what you do not want, in every prompt.** "No people, no animals, no birds, no snowmen, no text", and every moving thing: "no falling snow, no smoke". A painted mover would break the placement rule.
- **Keep the near ground empty.** List the objects to avoid near the viewer (piers, docks, fences, benches, bushes, paths, trenches). The near ground becomes the floor and any `draw` surface.
- **Say "only" and "exactly one".** "The only decorated tree", "exactly one bridge". Otherwise the model repeats subjects.
- **Narrow views shrink their subject.** A 44° view made the tree smaller, not bigger. Wider views (60°) kept it large.
- **Say "eye level, camera level, horizon across the middle".** This keeps the viewpoint at a standing athlete's height.
- **Fix the bearing after generation, not by re-prompting.** `bearing.py pano.png rolled.png` finds the main subject and rolls the panorama so it sits due north. A horizontal roll of an equirect is lossless.
- **Launch long jobs as transient systemd user units** (`systemd-run --user …`) on DSH machines. A plain `nohup` job was killed by the fleet watchdog, which reaps orphaned process groups.
- **Use your own output folder.** Another session's cleanup once moved a shared run folder away mid-pilot.

**Step 4. Crops and numbers.** Make the review sheets and the seam and pole numbers:

```sh
python $P/crops.py pano.png out/<id>/pano       # 10 directions, floor, seam and sky sheets, plus one JSON line
python $P/seamcheck.py pano.png out/<id>/seam_sheet.jpg   # the wrap seam at S, 30° FOV, pitch +15/0/-15
```

Look at every sheet yourself. The numbers miss things the eye catches.

The wrap seam needs special care:

- **Fix a bad seam only by re-outpainting with the 360 LoRA.** Never clone or patch (Derrick's rule, checklist line 18).
- The method that worked is latent inpainting (`seamredo.py`): roll the joint to mid-image, mask a full-height band over it, and let the LoRA paint only the band against the real full-resolution neighbours. A plain LoRA pass came back soft and colour-shifted, because the diffusers pipeline shrinks any reference image above 1024² px before encoding it.

  ```sh
  python $S/seamredo.py prep raw.png canvas.png 64          # roll by half the width, 128 px green band
  flock "$GPU_LOCK" python $S/seamredo.py gen jobs.json     # jobs with a "blend" entry = latent inpainting
  python $S/seamredo.py merge raw.png generated.png merged.png 64
  ```

- **Check both joints.** The generator blends the edges so they match exactly, which leaves a smear *beside* the original joint. After a roll, that original joint is no longer at south. Check it too, by rolling it back to south and running `seamcheck.py` again.
- **The colour-step number is not enough.** It read 0.0 on a seam with a smeared tree next to it. The sheet is the real check.

**Step 5. Upscale and measure.**

```sh
python $S/upscale.py pano.png pano_4096.png pano_4096.jpg   # Lanczos x2 with circular wrap, so the seam stays continuous
```

Convert the 4096×2048 result to WebP for the theme. Then measure the bearing and elevation of the sun and of every thing an effect must sit on (windows, chimneys, lanterns). The Winter Holidays README's "Overlay anchors" table is the model; `lights.py` and `zoomgrid.py` help. Make any floor, water or snow masks.

### Step 6. Build the theme

Follow `TEMPLATE.md`. In short:

1. Copy the reference theme for your menu style: `aerobeat-theme-frutiger-aero` for `panels`, `aerobeat-theme-frutiger-aqua` for `bubbles`. `aerobeat-theme-winter-holidays` is the most complete kit example.
2. Strip its art and rename it to `aerobeat-theme-<id>`.
3. Put the panorama in `assets/sky/`.
4. Build the floor, the near geometry, the movers (as geometry or impostors at the measured anchors) and the verbs.
5. Fill in `theme.json`. Start from the Winter Holidays manifest and change every value. Sample the palette from the panorama, then adjust it for contrast.
6. Run `npm run check:kit` until it reports no problems.

### Step 7. Automatic checks and the Quest 2 gate

In the theme repo:

```sh
npm test                          # menu contract, kit manifest, wrist alignment, flow script, WebXR probe
npm run contrast                  # text and panel-edge contrast on every menu state, against the real background
flock ~/.dsh/projects/aerobeat/.browser.lock node $P/budget.mjs $T/theme.json $T --assets $T --map <element>=<entity>+<entity> --out out/<id>/budget.json
```

The budget meter reports download size by tier, triangles and draw calls for the whole visible scene, texture memory and each hero prop. Exit 1 means something is over budget.

**The Quest 2 gate** measures frame time on an emulated Quest 2. We have no Quest 2 to test on all the time, so emulation is the gate, and Derrick spot-checks on a real headset. Run it on the GPU machine the Coordinator assigned:

```sh
GPU_LOCK=<lock file> $P/gpu-free-run.sh node $P/quest2-frame.mjs $T --out out/<id>/quest2-frame.json
```

- It needs a real GPU. On a software renderer it exits 3 with no verdict, and no verdict is not a pass.
- `gpu-free-run.sh` waits until no panorama job is on the GPU and holds `$GPU_LOCK` while it measures.
- The gate scales measured GPU time by the GPU's speed relative to Quest 2's, and throttles the CPU to Quest 2 class. Both factors are known only for machines already calibrated (see the README's "GPU factor" and "CPU throttle rate" tables). On a new machine, calibrate first (`node $P/calibration/jetstream2.mjs`) and pass `--gpu-factor` and `--cpu-rate`, or add the machine to the tables.
- Exit 0 is under 13.9 ms. Exit 1 is over: reduce or cut until it passes.

Copy the meter's `measured` numbers and the gate's `frameMs` into `budget.measured`, then run `npm run check:kit` again.

### Step 8. Goldens and end-to-end

A **golden** is an approved screenshot that later runs are compared against.

```sh
npm run goldens        # every menu state, flat and VR looking north; 5% tolerance
```

A missing golden is written as a candidate; Derrick accepts goldens.

The **end-to-end (E2E) test** runs on the published review URL. It opens the theme, uses each verb with mouse, touch, emulated VR and a fake webcam, presses each verb next to and over each menu target, plays a song in the theme, and returns to the menu.

- The theme's own `npm test` already pops, draws and checks the menu band with mouse and emulated VR.
- The published-site E2E is `node design/theme-demo/review-e2e.mjs [baseUrl]` in `aerobeat-web-assembly`. Add your theme's journeys to it.
- The runtime's verb rules have their own probe: `node scripts/probe-menu-verbs.mjs` in `aerobeat-web-assembly`.

### Step 9. Checklist

```sh
node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief brief.md --prompts <prompt files> --map <…> --quest2-result out/<id>/quest2-frame.json
```

It reruns the crops and the automatic checks (including the text checks for lines 23–25, about 5 minutes) and writes `out/<id>/checklist.md` and `checklist.json`, one row per checklist line with evidence links. Pass `--quest2-result` when the frame gate ran on another machine. Section 6 lists every line and how it is checked.

### Step 10. Adversarial review

Start a **fresh** agent that did not build the theme. Give it `reviewer-prompt.md`, the brief, the crop sheets (`out/<id>/pano_*.jpg`, `seam_sheet.jpg`), the VR and menu-state screenshots, the checklist and `theme.json`.

Its job is to find faults, not to approve. It returns one JSON object with each fault tied to a checklist line, an image crop as evidence, a likelihood (`likely` or `unlikely`) and the step it goes back to (3, 4 or 6). Fix and repeat.

### Step 11. The confidence gate

Send the theme to Derrick only when all of these hold:

- no checklist line is `fail`, `no-verdict` or `not-run`;
- the reviewer reports zero `likely` faults;
- the goldens and the E2E pass.

Otherwise it goes round again. A missed fault costs Derrick's time; one more round costs only ours.

### Step 12. Derrick review

Derrick gets one review link, `checklist.md` and the panorama crop sheets. Each fault he catches becomes a new checklist line. The list only grows.

### Step 13. Publish

```sh
cd $T && node tools/review-copy.mjs          # self-contained copy in aerobeat-web-assembly/design/theme-demo/<id>
cd ../aerobeat-web-assembly && design/publish-review.sh   # public review site
```

Then:

1. Upload the theme's assets.
2. Publish `theme.json`.
3. Add the theme to the catalog (section 7).
4. Set the playlist's `themeId` to the theme's `id`.

## 6. The common-issues checklist

Each line is checked with evidence, a crop or a measurement, not by eye alone. The source is the plan, section 4. Line numbers are stable: Derrick's catches and standing rules are added at the end (23–25 are his standing rules for every theme, 2026-12-02).

"Validator" means the contract's validator (`npm run check:kit`). "Runner" means `checklist.mjs`. "Reviewer" means the adversarial reviewer in step 10.

| # | Issue | How it is checked |
|---|---|---|
| 1 | Unrelated regions blend together in the panorama (zones meet for no natural reason) | Runner attaches the 10-direction crop sheet. Reviewer checks every join for hard edges, invented ponds and objects cut in half. |
| 2 | Menu text contrast against the real background | Automatic: the theme's `contrast.mjs` on every menu state, on a real GPU. 4.5:1 normal text, 3:1 large text, measured on the 10th percentile of glyph pixels. |
| 3 | Painted objects that should move (a train, smoke, snow) | The brief lists moving things. Runner lists the moving elements; reviewer looks for painted copies in the crops. Painted copies are removed and replaced by moving meshes or sprites. |
| 4 | Floors smeared with non-floor content | Runner attaches the floor sheet (eight headings 45° down, plus straight down). Reviewer checks that the floor is one material. |
| 5 | Effects floating off their surfaces | Every effect is anchored to a measured bearing and height. Reviewer compares the crops with VR shots from the athlete's eye and from 0.5 m to each side. |
| 6 | VR scale and height | Automatic: the theme's `xr.mjs` asserts eye 1.6 m, targets 1.5–2 m away, floor at y = 0 and no viewer scaling. One VR screenshot in each direction. |
| 7 | Trademarks and real names | Automatic text scan of the brief, prompts, manifest and on-screen copy against the contract blocklist. Reviewer checks the images for logos, characters, real landmarks, teams and people. |
| 8 | Seam and poles | Automatic from `crops.py`: seam step no stronger than the inside detail, a clean zenith, and the nadir hidden by floor geometry. |
| 9 | People or creatures the brief did not ask for | Reviewer checks every crop. Runner counts prompts missing "no people". |
| 10 | Over budget on Quest 2 | Automatic: `budget.mjs` against the contract's Quest 2 limits. |
| 11 | Verbs reach menu targets, or menu targets miss input | The E2E presses each verb next to and over each target. Attach its result; the runner marks the line manual. |
| 12 | Moving thing baked into the skybox | Automatic: `elements` must have no moving skybox element (the validator refuses one too). Reviewer checks the crops for painted copies. |
| 13 | Panorama viewpoint height or scale does not match the athlete | `viewpoint` is recorded. Reviewer checks the horizon and near-ground scale in VR shots, and measures known objects (doors, people-height things). |
| 14 | Frame time over budget on emulated Quest 2 | Automatic: `quest2-frame.mjs` on a real GPU. No verdict is not a pass. |
| 15 | Humans or animals anywhere, painted or modelled | Runner fails on a person or animal element, a living-thing word in the brief, prompts or manifest, a scene entity named like one, or a prompt missing "no people" or "no animals". The validator refuses person and animal kinds. Reviewer checks every crop and VR shot. |
| 16 | Smear at the wrap seam once on the skybox | Runner attaches `seam_sheet.jpg`: looking straight at the joint at 30° field of view, pitch +15, 0 and −15, with suspicious row bands flagged. Reviewer checks it by eye. |
| 17 | Gameplay HUD parts missing or unstyled | Validator requires every `hud` part. A screenshot of the HUD panel, level indicator and end card in the theme. |
| 18 | Seam fixed by clone or patch: duplicated objects or patch rectangles | Reviewer checks the seam sheet for the same object on both sides of the joint or a rectangle of different texture. A seam is fixed only by re-outpainting with the 360 LoRA. |
| 19 | Cloud or sky type changes between horizon and zenith | Runner attaches the sky sheet (horizon to straight up at four headings). Reviewer checks that it is the same kind of sky all the way up. |
| 20 | Theme changes gameplay shapes, or sets colours beyond `noteColors` and `playfieldColor` | Validator refuses any other `gameplay` key. |
| 21 | No floor, the floor rotates, or the playfield track does not run onto the floor | Validator requires `floor`, `rotates: false` and a north track join. A VR screenshot looking down the track at the floor join (`tools/floor-shots.mjs` in the Winter Holidays repo). |
| 22 | No preview image, or a preview that is not representative (wrong theme or place) | Validator requires `preview`. Line 25 compares it with real captures. |
| 23 | Text floats free: not on a panel, mat or pill | Automatic (`textcheck.mjs`): every canvas `fillText`/`strokeText` is recorded with its box and canvas, and the pixels under the box before the text is drawn must be opaque background fill on that canvas (cover art does not count). For a `panel` theme, whose panel is drawn by a shader behind a clear canvas, every text box must lie inside its panel's outline on screen, in every state. |
| 24 | Text overflows or is clipped | Automatic (`textcheck.mjs`), by the same rules as the menu layouts mockup's text check (`design/menu-layouts/src/kit.js` on branch `menu-layouts`): a label cut, spilling past its panel, or out of a bubble's disc. In every state of the theme's `tools/states.mjs`, with the demo content (any cut fails) and with very long playlist titles, owners and song names (a cut must end in an ellipsis). Each clipped string is reported with its state. |
| 25 | Preview image shows UI | Automatic (`textcheck.mjs`): captures the theme with the menu and with it hidden, and compares the preview with both where the menu sits. It fails when the preview matches the capture with the menu; when it matches neither, the line is manual with both images attached. |

The runner fills all 25 lines. Lines 17, 20, 21 and 22 come straight from the contract's validator, so they agree with `npm run check:kit`. Lines 23–25 come from `textcheck.mjs`, which needs the theme's `tools/states.mjs` and its probe (`window.__themeProbe.texts()`, and `edges()` for a panel theme). The screenshots named above still go to the reviewer.

## 7. Theme resolution and the picker

Which theme an athlete sees depends on their tier, their settings and the playlist.

**Terms.**

- **Personal theme:** a theme the athlete picks in settings. Paid athletes only (tiers `paid` and `admin` from `GET /v1/me`).
- **Playlist theme:** the theme a playlist names in its `themeId`.
- **"Play in this playlist's theme" toggle:** on each playlist's detail screen. Paid only, on by default, remembered per athlete.
- **Default theme:** the client's built-in theme.

| | Home and menus | Playing a playlist |
|---|---|---|
| Paid, toggle on (the default) | personal theme | playlist's theme |
| Paid, toggle off | personal theme | personal theme |
| Free or guest | default theme | playlist's theme |

Free athletes' saved choices are ignored but kept, so they come back on upgrade.

**Fallbacks.** A theme id that is not in the catalog (retired, mistyped, or the catalog has not loaded) is skipped, never an error. With no usable playlist theme, a paid athlete gets their personal theme and a free athlete the default. With no usable personal theme, a paid athlete gets the default.

**The resolver.** `resolveTheme({context, playlistThemeId, athleteTier, athleteThemeId, playInPlaylistTheme, catalog, defaultThemeId})` in the contract applies these rules. `context` is `home`, `menu` or `playlist`. It returns `{themeId, source, reason}`. It is a pure function: the client fetches the athlete, settings, playlist and catalog, and passes them in. It replaces the older `resolvePlaylistTheme`.

**The catalog.** The picker and the client read one catalog, `aerobeat/theme_catalog` version 1. Each entry has `id`, `name`, `manifestUrl`, `themeVersion`, `occasion`, `menuStyle` and `previewUrl`: enough to list and preview a theme without downloading it. `themeCatalogProblems(catalog)` validates it. Example: `aerobeat-web-contracts/test/fixtures/theme-catalog/catalog.json`.

**`Playlist.themeId` in bsgen.** The playlist record belongs to the playlist service, `aerobeat-bsgen-service` (`src/domain/playlists.js`, typedef `Playlist`). It has an optional `themeId`: a kebab-case catalog id. The admin playlist routes accept it and refuse a value that is not kebab-case. The athlete view of a playlist returns it. The older free-text `theme` label (for example "Christmas mix") is separate and unchanged. To attach a theme to a playlist, set the playlist's `themeId` to the theme's `id`.

## 8. Generic names, and no humans or animals

### Generic names

Name the occasion or the genre. Never name a brand, title, franchise, character, team, league, athlete or real landmark.

- Fine: "Winter Holidays", "New Year's", "Survival Arena", "Space Opera Premiere", "Championship Night".
- Not fine: a named red-nosed reindeer, a specific film's arena, a real stadium, a city's famous clock tower.

This applies to the theme's `id` and `name`, the brief, the prompts, on-screen text and the images. The validator refuses an `id` or `name` that contains a word from the contract's blocklist. The list is a small seed, so the reviewer still checks the images for logos, characters and landmarks (checklist line 7).

### No humans or animals

No theme contains a person or an animal, painted or modelled, whatever the occasion.

Why: people and animals risk the uncanny valley and image-generation failures, and anything alive would need animated 3D beyond what Quest 2 can run.

How it is enforced:

- Every prompt says "no people, no animals" (the pilots also add "no birds, no snowmen").
- The validator refuses an element whose `kind` is `person`, `human`, `animal` or `creature`.
- The runner scans the brief, prompts, manifest and scene entity names for living things (line 15).
- The reviewer checks every crop and VR shot, however small or distant the figure (lines 9 and 15).
