# How to make an AeroBeat theme

This guide takes you from an idea, such as "a theme for the winter holidays", to a theme that athletes can play in. It assumes you know web 3D (WebGL, a scene graph, shaders, WebXR) but nothing about AeroBeat. Follow section 5 in order: every command there can run at the point where it appears, and each step names the files it consumes and produces.

AeroBeat is a fitness rhythm game. The player is called the **athlete**. The athlete stands still and hits notes with their hands, using a VR headset, a webcam, a mouse or a touch screen.

Two working themes, the **pilots**, were built with this pipeline and have every value filled in. Read one alongside this guide:

- `aerobeat-theme-winter-holidays`: menu style `panels` (frosted panels). A snowy clearing at blue hour (the deep-blue dusk just after sunset), with the `pop` and `draw` toys.
- `aerobeat-theme-new-years`: menu style `bubbles` (glass bubbles). A harbour terrace at midnight, with the `pop` and `launch` toys.

Two older themes, **frutiger-aero** and **frutiger-aqua** (`aerobeat-theme-frutiger-aero`, `aerobeat-theme-frutiger-aqua`), predate this pipeline. They are AeroBeat's evergreen glass-and-water themes. This guide uses them only as measured examples; do not start from them. Unfamiliar words are in the glossary (section 9).

**Roles.** Three roles appear in this guide:

- **Coordinator:** whoever hands out shared machines (GPU machines and their lock files) in your team. If you work alone, that is you.
- **Project reviewer:** the person who approves themes, accepts goldens and does the final look in a headset. For AeroBeat that is Derrick, the project owner.
- **Adversarial reviewer:** a fresh agent or person who did not build the theme and whose only job is to find faults (step 10).

Sources of truth, in order. If this guide disagrees with one of them, the source wins:

| What | Where |
|---|---|
| Standing geometry and asset-review rules (all themes; overrides older conflicting placement examples) | [THEME-RULES.md](THEME-RULES.md), Derrick's December 5 floor/sky/nearby/material/platform/static-face and iterative views + VR rules |
| The manifest contract (every field and limit) | `aerobeat-web-contracts` `src/theme-kit-contracts.js`; rationale in `docs/decisions/theme-kit-contract.md` |
| The menu theme contract (the code side) | `aerobeat-web-contracts` `src/menu-theme-contracts.js`; the code guide is "How to create an AeroBeat menu theme" at the end of `aerobeat-web-assembly/src/menu/README.md` |
| Verbs (the toys) | `aerobeat-web-assembly/src/menu/README.md`, section "Verbs" |
| The pipeline tools | this folder: `README.md` (tool reference), `TEMPLATE.md` (new theme repo), `panorama/` (image scripts), `checklist.mjs`, `reviewer-prompt.md` |
| The plan | `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md`: section 1 the manifest, section 3 the pipeline, section 4 the checklist |

## 1. What a theme is

A theme is one 360° place that the athlete stands in, for both the menus and gameplay.

- **One place, two uses.** The menus float in the place, and songs are played in the same place. There is no separate gameplay scene.
- **360°.** In VR the athlete can turn all the way round and look up and down. Every direction must look right.
- **Built for an occasion.** A holiday, a film or game release, a sports event, a season, or an evergreen theme that is not tied to a date.
- **Two parts in one repo.** A theme repo (`aerobeat-theme-<id>`) holds a JavaScript **theme module** (`src/index.js`, the code that draws things) and a JSON **manifest** (`theme.json`, plain data about the theme).

Why two parts: the game client must decide whether it can run a theme before it downloads it. Code cannot be inspected without loading it, so everything the client needs to decide goes in the manifest.

### How the theme module and the manifest connect

The module does not read `theme.json`. The two are written separately and kept in step by a check:

- **The module** is one object that implements the menu theme contract (`aerobeat/menu_theme` v2). The menu runtime loads it and calls it every frame to draw the sky, scenery, targets and effects. Its own `palette` and `typeface` fields are free-form names for pickers and docs; they are not the manifest palette.
- **The manifest** describes the theme for the client, the catalog and the pipeline tools: sizes, colours, placement decisions and measured budget numbers.
- **The link is `npm run check:kit`** (the theme's `tools/check-kit.mjs`). Besides running the contract's validator, it fails when the two disagree. Keep these equal by hand:
  - `id`, `name` and `themeVersion`: the same in `theme.json` and the theme object in `src/index.js`;
  - the panorama: the manifest's `quest` panorama URL equals the module's exported `PANORAMA` path;
  - the floor: New Year's also compares `floor` with the module's exported `FLOOR`;
  - the verbs: the toys the module registers are the ones `verbs` lists (each theme's `check-kit.mjs` names them; edit that list when you change toys).
- **Who uses the rest.** The pipeline tools read the manifest (budget, checklist, text checks). The gameplay colours (`gameplay`), the HUD styles (`hud`) and the gameplay roles in `palette` are the contract for the game's gameplay renderer and HUD, which draw the notes, the playfield track and the in-song panel; the theme never draws them. Today no game code reads `theme.json` at runtime yet: the game build registers the theme module directly (step 13). Fill these fields in fully anyway; the validator requires them, and they are what the client will use.

Coordinates, used everywhere in this guide:

- One world unit is one metre.
- The athlete stands at the origin and faces north. North is -Z, east is +X, up is +Y.
- The ground is the plane y = 0. The athlete's eye is 1.6 m above it.
- A **bearing** is degrees clockwise from north (east is +90). **Elevation** is degrees above the horizon.

## 2. What is fixed and what a theme sets

A theme changes how things look. It never changes how the game plays.

### Gameplay shapes are fixed; a theme sets only colours

- Notes, arrows and equipment always have AeroBeat's own shapes.
- A theme supplies exactly three gameplay colours: `gameplay.noteColors.left`, `gameplay.noteColors.right` and `gameplay.playfieldColor`.
- These replace per-song colours. Songs no longer colour their notes.
- The validator refuses any other key under `gameplay`.

Pick note colours that differ in hue as well as brightness, and that stand out against your scenery and your panels. Winter Holidays uses ice blue (left), warm gold (right) and a snow-white playfield.

**The playfield track.** During a song the game's renderer draws a long glass strip on the ground. It runs from far out in the north (about 36 m) to the athlete, and the notes travel along it toward the athlete. The theme does not draw it; it only sets its colour (`playfieldColor`). Where the track meets the floor it is `floor.trackJoin.width` wide (0.5–3 m, usually 1.2 m), and the renderer ramps it down onto the floor's north edge.

### The menu runtime owns input

The **menu runtime** is the shared code in `aerobeat-web-assembly/src/menu`. It runs every theme.

- The runtime owns the screen flow, hit areas, every input (mouse, touch, webcam wrists, VR controllers and hands) and its rules.
- The theme owns the looks: sky, scenery, target visuals, motion and effects.
- A theme never handles input and never touches the DOM. It adds no window or document listeners.
- Toys in the scenery (verbs, section 4) follow the same split: the runtime turns input into a verb; the theme only draws the result.

A **menu target** is one of the twelve selectable things on the menu screens. The **hero** is the large centre target that shows the selected playlist.

### Every theme supplies a floor, HUD parts and a preview image

The validator refuses a theme without any of these. There are no generic fallbacks.

- **Floor.** A platform under the athlete that grounds them in VR. It is real geometry, never painted. It never rotates. The playfield track runs onto its north edge, so leave its north rim open across the track width. Winter Holidays uses a packed-snow disc of radius 1 m with a low timber rim that leaves a 42° gap at north for the track.
- **HUD parts.** Styles for the in-song gameplay panel. The **HUD** (heads-up display) is the panel the athlete sees while playing: the panel itself, its header, the playlist rows, the progress timeline, the **level indicator** (five steps on the current song's row that light up as the athlete's level rises), round icon buttons and their icons. The game draws the HUD; the theme only styles it. The **end card** is the results panel shown when the song ends. No `hud` part or manifest field styles it yet: the game draws it in its own style until the contract adds one.
- **Preview image.** The picture of the theme in the theme picker grid. It must be a real capture of the theme with **no UI loaded**: no menu targets, no menu content, no wrist marker and no Exit VR, just the place. Make it with the theme's `tools/preview.mjs`, which hides the menu (`menu.setHidden(true)`) before the capture. Never use concept art (checklist line 25).

### The palette roles

`palette` names nine colours (`#RRGGBB`). Four of them are for menus and five for gameplay roles:

| Name | What it colours |
|---|---|
| `sky` | The sky's main colour, for anything that stands in for the sky (loading screens, fallbacks) |
| `ink` | Dark text on light backings |
| `accent` | The one highlight colour: the Play button, selection glow |
| `panel`, `panelInk` | Panel fill and the text on it |
| `cue` | Emphasised instructions such as "Keep holding" or "Starting" (Winter Holidays: the gold cue pill, a small rounded label) |
| `guard` | Guard notes: shields the athlete blocks with both hands |
| `obstacle` | Obstacles to avoid (walls, bombs); the game also hatches them, so they never rely on colour alone |
| `receptor` | The receptors: the marks on the track where a note is hit |

Note colours are not in `palette`; `gameplay.noteColors` is their only source. The game's defaults are in `aerobeat-web-style` (`src/visual-tokens.js`): guard `#9a67ea`, obstacle `#e5484d`, receptor `#d9f5ff`.

### The placement rule

Every scene element gets one documented placement decision:

- **skybox**: painted into the panorama (the 360° background image);
- **geometry**: real 3D meshes;
- **impostor**: a flat picture (a card or poster) placed in 3D.

**If it moves, it is not in the skybox.** Water, falling snow, smoke, fireworks, flickering lights and trains are geometry or impostors. The validator refuses an element with `moves: true` and `placement: "skybox"`.

Two more lessons from earlier themes belong with this rule:

- **Viewpoint height.** The panorama must look painted from a standing athlete's eye (1.6 m). One earlier painting looked as if seen from about 10 m up, and the athlete felt like a giant. Record the painting's camera height in the manifest's `viewpoint`.
- **Attach effects to real surfaces.** An effect (a waterfall, a lantern glow, chimney smoke) must sit on a measured bearing and elevation (step 5). Otherwise it floats off its surface in VR.

### Three meanings of "tier"

- **Asset tier** (`assets[].tier`): `core` files are needed to show the menu; `lazy` files load in the background afterwards.
- **Panorama tier** (`environment.panorama[].tier`): `quest` (required, the Quest 2-sized image) or `desktop` (optional, larger).
- **Athlete tier** (`paid`, `admin`, or free): what the athlete's account allows; it decides which theme they see (section 7).

## 3. The manifest, field by field

The manifest is `theme.json` at the root of the theme repo. Its schema is `aerobeat/theme_kit`, version 1.

The contract (`src/theme-kit-contracts.js`) holds every exact limit. This section names the key ones only. Check the rest in the contract, because numbers copied into docs drift. The fastest start is to copy the starting repo's `theme.json` (step 6) and change every value.

Validate as you go: `npm run check:kit` runs the contract's validator plus the module checks above, and lists every problem at once. `npm run check:kit -- --fix` rewrites asset sizes and hashes from the files on disk.

| Field | What it holds | Key rules |
|---|---|---|
| `schema`, `version` | `"aerobeat/theme_kit"`, `1` | `version` is the **kit version**: the version of the manifest format, not of your theme (that is `themeVersion`, below). A client that does not know the kit version shows its default theme instead. |
| `id` | Stable theme id | Kebab-case, for example `winter-holidays`. It is the catalog id and the playlist's `themeId`. Equals the module's `id`. |
| `name` | Display name | Follows the generic-names rule (section 8). Equals the module's `name`. |
| `themeVersion` | The theme's own release, for example `0.1.0` | Bump it when you publish a change. Equals the module's `themeVersion`. |
| `occasion` | `{kind, from, to}` | `kind` is `holiday`, `release`, `sport`, `season` or `evergreen`. `from` and `to` are ISO dates: when the theme is featured. |
| `minClient` | Lowest game client version that can run it (`x.y.z`) | The client version is the `version` in `aerobeat-web-assembly/package.json`; it is `0.1.0` today, so use `0.1.0` unless your theme needs a newer runtime feature. |
| `viewpoint` | `panoramaEyeHeight` (metres) and a `scale` note | The camera height the panorama was painted from, and how its scale matches 1 unit = 1 m. |
| `environment` | `panorama`: one entry per panorama tier (`quest` required, `desktop` optional) with `url`, `width`, `height`, `bytes`; `sun`: `bearing` and `elevation` in degrees | The `quest` panorama is at most 4096×2048 (`themeKitQuest2Budget.panorama`). |
| `elements` | One row per scene element: `id`, `placement`, `moves`, `anchor`, `reason`, and optional `kind` | The placement rule (section 2). `anchor` is free text for people: say where it is ("bearing +12°, elevation +3°, on the village roofs" or "ground, y = 0"). One tool reads it: the seam-and-poles check counts the nadir as hidden when a `geometry` element's anchor mentions `ground`, `floor` or `y = 0`. `kind` may never be a person or animal (section 8). |
| `floor` | `elementId`, `shape`, `radius`, `topHeight`, `rotates`, `trackJoin` | `elementId` names a geometry element of kind `structure` or `terrain`. `radius` 0.9–3 m. `rotates` is `false`. `trackJoin` is `{bearing: 0, width}`: the track always arrives from north. |
| `palette` | Nine named colours (section 2) | `#RRGGBB`. |
| `typography` | `family`, `weights`, `url`, `licence` | Fonts are open-licence (for example `OFL-1.1`) and shipped in the theme's `fonts/`. |
| `menuStyle` | `bubbles` or `panels` | The two menu styles that exist. You pick one and recolour it. |
| `worldUi` | `menuDistance`, `eyeHeight`, `textBacking`, `minContrast` | Menus sit 1.5–2 m away at a 1.6 m eye. Every piece of text and every icon sits on the theme's own contrast backing, inside its element: a **panel** (the frosted card of a `panels` theme), a **mat** (an opaque plate behind a label, such as New Year's champagne plates on its bubbles) or a **pill** (a small rounded label) (`textBacking` is `panel` or `mat`; checklist line 23). Text fits its container, with an ellipsis when it is cut, and keeps the same inner padding on every panel: at least 8 design px from the panel's edge. Every panel must fit common content that wraps onto two rows, complete (line 24). Contrast is at least 4.5:1 for normal text and 3:1 for large text, measured against the real background. Theme and world text also needs at least 1.0° apparent height at its intended reading views: menu-kit `TEXT_MIN = 25` design px on the 1600×1000 / approximately 40° vertical frame. Judge the actual projection and distance, not only texture font pixels or local mesh units. The theme-builder must use the shared minimum alongside contrast; extra texture resolution is not a substitute for apparent size. See `THEME-RULES.md`. |
| `hud` | Styles for the gameplay HUD parts | Required for every part in `themeKitHudParts`: `panel`, `header`, `row`, `rowActive`, `timeline` (`track`, `fill`, `head`), `level` (`step`, `indicator`), `iconButton`, plus `icons`. Example below. |
| `gameplay` | `noteColors.left`, `noteColors.right`, `playfieldColor` | Exactly these three colours. Any other key is refused. |
| `verbs` | `[{name, version, fallback}]` | Names and versions come from the verb registry (`themeKitVerbs`). `fallback` is `off` or `ambient`. Use `[]` for no verbs. |
| `budget.measured` | `coreBytes`, `totalBytes`, `gpuTextureBytes`, `triangles`, `drawCalls`, `frameMsQuest2`, `heroAssets` | Copied from the budget meter (step 7), never guessed. Any value over its limit is a problem. `coreBytes` and `totalBytes` must equal the sums of the asset list (`--fix` does this). One exception: `frameMsQuest2` is **13.9, marked unmeasured in your README**, until the frame gate has run on a calibrated GPU (step 7). |
| `assets` | Every shipped file: `url`, `bytes`, `sha256`, `tier` | Asset tier: `core` or `lazy` (section 2). |
| `preview` | `url`, `width`, `height`, `bytes`, `sha256` of the picker image | 16:9 or 4:3, at most 1280 px wide and 300 KB (`themeKitPreviewLimits`). The pilots use 1280×720. Also listed in `assets` as `core` with the same bytes and hash. |
| `provenance` | `models` (name and licence of each model used to make the art), `checklist`, `reviewer` | Keeps commercial safety visible. `reviewer` names the adversarial reviewer once the checklist has a verdict. |

Each HUD slot has the same six style keys, plus optional per-state overrides (state names: `themeKitHudStates`). `radius` and `fontSize` are, in the contract's words, "metres in world space, pixels on screen": metres when the HUD is drawn in the 3D world (VR), pixels when it is drawn flat on the screen. The pilots give world-space metres (a 0.05 m font). Colours may carry alpha (`#RRGGBBAA`). `texture` is an optional image URL. From Winter Holidays:

```json
"panel": {
  "fill": "#123E8CE6", "stroke": "#FFFFFF", "ink": "#FFFFFF",
  "radius": 0.04, "fontSize": 0.05, "glow": null,
  "states": { "stepUp": { "glow": "#FFD877" }, "dimmed": { "fill": "#123E8C80", "ink": "#FFFFFF99" } }
},
"icons": { "pause": "builtin", "resume": "builtin", "calibrate": "builtin", "volume": "builtin",
           "volumeMuted": "builtin", "fullscreen": "builtin", "exitVr": "builtin", "recenter": "builtin" }
```

The Quest 2 budget is the floor every theme must fit; every device gets the same theme. The key limits (exact values in `themeKitQuest2Budget`):

- Core download about 8 MB, total download about 25 MB (binary megabytes).
- 100k triangles and 80 draw calls for **the whole visible scene, menu included**, not only your scenery.
- A frame time of 13.9 ms (72 Hz) on an emulated Quest 2, as the 95th percentile (**p95**: 95% of frames are faster). See step 7 for how far to trust it today.
- A per-prop limit: a **hero asset** is any non-skybox element (a prop), and each one stays under 20k triangles and a 2048 px texture. (Not to be confused with the hero menu target.)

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
2. **The menu band never reaches a verb.** The **menu band** is every shown target plus a margin the size of a wrist marker (the **wrist radius**). Nothing starts there, the launch sky ends at it, and a stroke ends as soon as its pointer enters it. So never put a draw surface or a launch area inside the band.
3. **Resting wrists never start a verb.** A webcam wrist that is resting (arms down) or already over a surface must leave it once before it can use it. (Selecting a menu target with wrists works by holding both wrists on it: they **arm** it, and it fires after 520 ms.)
4. **Off during gameplay.** All verbs pause while a song is played, so they can never interfere with scoring.
5. **Reduced motion keeps verbs on.** Shorten your own effects when `ctx.reduced` is set.

## 5. The pipeline, step by step

Every theme goes through the same 13 steps. Run them in this order.

### Step 0. Set up once

**Folders.** Put every AeroBeat repo side by side in one folder; the tools find each other by relative path. This guide calls that folder `AB`:

```sh
AB=~/.dsh/projects/aerobeat          # any folder works; keep all repos in it
cd $AB
git clone git@github.com:AeroBeat-Workouts/aerobeat-web-assembly.git    # the game, the menu runtime, review copies, publish script
git clone git@github.com:AeroBeat-Workouts/aerobeat-web-contracts.git   # the contracts and their validators
git clone git@github.com:AeroBeat-Workouts/aerobeat-theme-winter-holidays.git   # or aerobeat-theme-new-years: your starting repo (step 6)
git clone git@github.com:AeroBeat-Workouts/aerobeat-web-vendor-mediapipe.git    # camera support in review copies (step 8)
git clone git@github.com:AeroBeat-Workouts/aerobeat-web-video.git               # camera support in review copies (step 8)
(cd aerobeat-theme-winter-holidays && npm ci)     # installs PlayCanvas, the contracts link and IWER (the VR emulator; see the glossary)
```

The pipeline's E2E (step 8) and frame gate (step 7) load IWER from the starting repo's `node_modules/iwer/`, so keep that `npm ci`. Set `IWER=/path/to/iwer.min.js` to use another copy.

**The pipeline tools are on `aerobeat-web-assembly` `main` (integrated at `f09ce1a`).** In a clean checkout, update main normally. If your checkout has unrelated work, preserve it and use a separate worktree instead.

```sh
cd $AB/aerobeat-web-assembly
git pull --ff-only origin main
P=$AB/aerobeat-web-assembly/design/theme-pipeline     # pipeline tools
A=$AB/aerobeat-web-assembly                           # menu runtime, review copies, publish
```

Shorthand used from here on:

```sh
ID=<id>                                   # your theme id, kebab-case
T=$AB/aerobeat-theme-$ID                  # your theme repo (made in step 6)
OUT=$P/out/$ID                            # every pipeline output for this theme (git-ignored); the checklist writes here too
W=$AB/theme-work-$ID                      # your work folder: brief.md and the round configs (steps 1-3), before the theme repo exists
PY=$AB/.theme-pipeline-venv/bin/python    # the small Python environment below
LOCK=$AB/.browser.lock                    # browser lock for shared machines
```

**Node and Playwright.** Node 22. The tools use Playwright's Chromium. Every tool, in this folder and in the theme repos, imports Playwright from `$PLAYWRIGHT`. When it is unset they fall back to the path where the AeroBeat team's own machines install it, which will not exist on yours. So install it and set `PLAYWRIGHT`:

```sh
npm install -g playwright@1.62 && npx playwright install chromium
export PLAYWRIGHT=$(npm root -g)/playwright/index.js
```

**Small Python environment** (crop sheets, seam checks, upscale, encode; no GPU):

```sh
python3 -m venv $AB/.theme-pipeline-venv
$PY -m pip install numpy==2.5.5 opencv-python-headless==5.1.0.95
```

The WebP encoder (step 5) also needs `cwebp` and `dwebp` from libwebp 1.4.0 (`apt install webp`, or Google's libwebp release).

**Browser lock.** On a shared machine, wrap every browser run in `flock $LOCK <command>`, so two runs never fight over the GPU. `checklist.mjs` and `theme-e2e.mjs` take the lock themselves; do not wrap them. (Wrapping one used to deadlock: the outer `flock` held the lock while the tool inside waited for it. Both now detect a lock held above them and skip their own.)

### Step 1. Brief

Make your work folder (`mkdir -p $W`) and write one page, `$W/brief.md`. It stays there; step 6 copies it into the theme repo as `design/brief.md`.

- the occasion and the place;
- the compass layout: what is at north, east, south and west;
- what moves;
- the menu style (`bubbles` or `panels`) and the verbs;
- the palette direction;
- the placement decision for every element (skybox, geometry or impostor, with a reason).

Then scan the brief for blocked names and living things before any image is made. Nothing else exists yet, so this is a text-only scan:

```sh
node $P/checklist.mjs --scan --brief $W/brief.md
```

It prints each hit with its checklist row: row 7 for a blocked name (brands, characters, landmarks, "trademark", ™, ®) and row 15 for a living thing (a person or animal word). Negated mentions such as "no people, no animals" do not count. Exit 0 means clean; fix the brief until it is. Run it again with `--prompts` once you have round configs (step 2); it then also lists every prompt that lacks "no people" or "no animals".

### Steps 2–5. Panorama

The **panorama** is a 360° image in **equirectangular** form ("equirect", or ERP): a 2:1 image where the horizontal axis is bearing and the vertical axis is elevation. North is the image centre and east is to the right. The top row is the **zenith** (straight up) and the bottom row the **nadir** (straight down). The left and right edges meet at south; that joint is the **wrap seam**.

The scripts are in `$P/panorama/` (see its `README.md` for every field). The method is the one that worked for frutiger-aero, Winter Holidays and New Year's. The full record of the Winter Holidays rounds, with every lesson: `design/theme-concepts/winter-holidays-360/README.md` on branch `theme-kit-winter-pano` of `aerobeat-web-assembly`.

**A GPU.** You need an NVIDIA GPU with CUDA:

- 24 GB or more of GPU memory, or a unified-memory GPU such as the NVIDIA GB10 (DGX Spark): the whole model goes on the GPU. A panorama takes about 140 s on a GB10.
- About 10 GB (an RTX 3080): set `OFFLOAD=1` for every GPU command (`klein360.py` and `seamredo.py gen`), which streams the model from CPU memory. A panorama took about 150 s this way. The seam redo's offload mode uses the same settings but has not been run on a 10 GB GPU yet.

On a shared machine, use only the machine the Coordinator assigns to you, agree one lock file for its GPU, and run every GPU job under it:

```sh
export GPU_LOCK=<lock file>     # every GPU job on that machine takes this lock; the Quest 2 gate (step 7) waits on it too
```

**GPU Python environment** (on the GPU machine). These are the versions of the environment that made the New Year's panorama and the Winter Holidays seam, on an ARM (aarch64) machine with CUDA 13.0 and Python 3.12.3. On an x86 machine the same pins are expected to work, but only with the torch build for your CUDA driver; that combination is untested:

```sh
python3.12 -m venv ~/pano-venv
~/pano-venv/bin/pip install torch==2.13.0 torchvision==0.28.0 --index-url https://download.pytorch.org/whl/cu130
~/pano-venv/bin/pip install diffusers==0.43.0 transformers==5.24.1 peft==0.22.0 accelerate==1.16.0 safetensors==0.8.0 \
  pillow==13.0.0 numpy==2.5.5 opencv-python-headless==5.1.0.95 huggingface_hub==2.5.0
GPY=~/pano-venv/bin/python
```

`Flux2KleinPipeline` needs diffusers 0.43 or later. Pick the torch build that matches your CUDA driver.

**Models.** Both are Apache-2.0. Download them once into one folder, `MODELS`, which every script reads:

```sh
export MODELS=~/theme-kit-pano     # holds klein-base-4b/ (about 23 GB) and klein-360-lora/ (45 MB)
mkdir -p $MODELS && cd $MODELS
$GPY -c 'from huggingface_hub import snapshot_download as d
d("black-forest-labs/FLUX.2-klein-base-4B", local_dir="klein-base-4b")
d("nomadoor/flux-2-klein-4B-360-erp-outpaint-lora", local_dir="klein-360-lora")'
```

- `black-forest-labs/FLUX.2-klein-base-4B` is the image model.
- `nomadoor/flux-2-klein-4B-360-erp-outpaint-lora` (file `flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors`) is a **LoRA**: a small add-on that teaches the model one skill. This one paints a whole 360° equirect in one pass, with matching left and right edges, by **outpainting**: it fills the pure-green parts of an image to match the rest.
- If Hugging Face asks you to log in, run `hf auth login` from the same environment first.

**Long jobs.** Run a long GPU job so it survives your terminal and any cleanup of stray processes: on a Linux machine with systemd, `systemd-run --user --unit pano-$ID-r1 …` (a background service of your own). On the AeroBeat team's machines a plain `nohup` job was once killed by a cleanup tool that removes orphaned processes. Use your own output folder: another person's cleanup once moved a shared run folder away mid-run.

**Step 2. Reference views.** The image model paints one ordinary photo per compass heading (N, E, S, W) from your brief. Copy `$P/panorama/example-round.json` (the Winter Holidays round that was shipped) to `$W/$ID-r1.json` and rewrite its `name` (`$ID-r1`), `style`, `views` and `pano_prompt` from your brief. Each later round is a new file (`$W/$ID-r2.json`, …). Each view keeps only its horizon band (`keep_rows`), and the views leave wide gaps between them, so the LoRA owns the sky, the ground and the joins. Scan the round's prompts:

```sh
node $P/checklist.mjs --scan --brief $W/brief.md --prompts $W/$ID-r1.json
```

**Step 3. Panorama rounds.** One run of `klein360.py` does both steps: it paints the reference views (step 2; cached, so a later round reuses unchanged views), projects them onto a green 2048×1024 canvas, and outpaints the whole sphere once per seed (step 3). Run 4–8 seeds a round:

```sh
export PANO_OUT=~/pano-$ID          # your own output folder, not a shared one
flock "$GPU_LOCK" $GPY $P/panorama/klein360.py $W/$ID-r1.json
```

**Produces:** views in `$PANO_OUT/out/views/`, the canvas and one `$PANO_OUT/out/<round name>/pano_s<seed>.png` per seed (2048×1024). Expect 2–5 rounds. After each round make crop sheets for every seed (step 4) and pick the best.

Log every round in the theme's `README.md` as **defect → change → result**: what was wrong in the crops, what you changed in the config, and what the next round did.

Lessons from the pilots:

- **Say what you do not want, in every prompt.** "No people, no animals, no birds, no snowmen, no text", and every moving thing: "no falling snow, no smoke". A painted mover would break the placement rule.
- **Keep the near ground empty.** List the objects to avoid near the viewer (piers, docks, fences, benches, bushes, paths, trenches). The near ground becomes the floor and any `draw` surface.
- **Say "only" and "exactly one".** "The only decorated tree", "exactly one bridge". Otherwise the model repeats subjects.
- **Narrow views shrink their subject.** A 44° view made the tree smaller, not bigger. Wider views (60°) kept it large.
- **Say "eye level, camera level, horizon across the middle".** This keeps the viewpoint at a standing athlete's height.
- **Fix the bearing after generation, not by re-prompting** (step 5).

**Step 4. Crops and the seam.** **Consumes** each candidate `$PANO_OUT/out/<round>/pano_s<seed>.png` from step 3; **produces** your chosen panorama with a clean seam, `$PANO_OUT/merged.png` (2048×1024, lossless).

Make the review sheets and the seam and pole numbers for each candidate:

```sh
mkdir -p $OUT
$PY $P/crops.py $PANO_OUT/out/<round>/pano_s<seed>.png $OUT/pano      # 10 directions, floor, seam and sky sheets, plus one JSON line of numbers
$PY $P/seamcheck.py $PANO_OUT/out/<round>/pano_s<seed>.png $OUT/seam_sheet.jpg   # the wrap seam at S, 30° field of view, pitch +15/0/-15
```

Look at every sheet yourself. The numbers miss things the eye catches. When a round has a seed you want to keep, copy it to a fixed name; every later command reads it from there:

```sh
cp $PANO_OUT/out/<round>/pano_s<seed>.png $PANO_OUT/pano.png
```

**Painted movers and other local faults.** Never clone, copy or patch pixels (checklist line 18). Two fixes are allowed, both with the 360 LoRA:

- re-run the round with a better prompt (say "no smoke", "no train");
- or re-outpaint just the bad region: set `canvas_file` to the panorama and `green_boxes` to the regions to repaint (round config fields in `panorama/README.md`), and run `klein360.py` again.

**The wrap seam.** If the seam sheet of `pano.png` is already clean, skip the seam redo and just `cp $PANO_OUT/pano.png $PANO_OUT/merged.png`. Otherwise it needs special care. The method that worked is **latent inpainting** with `seamredo.py`: roll the joint to the middle of the image, mask a full-height band over it, and let the LoRA paint only the band. The model works on a compressed copy of the image (its **latents**); after every step the latents outside the band are reset to those of the real full-resolution original. A plain LoRA pass came back soft and colour-shifted, because the diffusers pipeline shrinks any reference image above 1024² px before encoding it. It works on the 2048×1024 panorama, before the upscale:

```sh
cd $PANO_OUT && mkdir -p seam
$PY $P/panorama/seamredo.py prep pano.png seam/canvas.png 64             # roll by half the width; paint a 128 px green band over the joint
cp $P/panorama/example-seam-jobs.json seam/jobs.json                      # edit: paths, seeds, your pano_prompt and style
flock "$GPU_LOCK" $GPY $P/panorama/seamredo.py gen seam/jobs.json         # one output per job; jobs with "blend" are latent inpainting
$PY $P/panorama/seamredo.py merge pano.png seam/gen_s16.png merged.png 64 # put the band back, colour-matched, and unroll: writes $PANO_OUT/merged.png
```

The paths in `jobs.json` are relative to `$PANO_OUT` (the `cd` above). On a 10 GB GPU, run `gen` with `OFFLOAD=1` as for `klein360.py`.

The `jobs.json` fields are in `panorama/README.md` ("Seam jobs"); `hw` must equal the number given to `prep` and `merge`. Then:

- **Check both joints.** The generator blends the edges so they match exactly, which can leave a smear *beside* the original joint. After a roll (step 5), that original joint is no longer at south. Check it too: roll it back to south and run `seamcheck.py` again.
- **The colour-step number is not enough.** It read 0.0 on a seam with a smeared tree next to it. The sheet is the real check.

**Step 5. Roll, upscale, encode and measure.** **Consumes** `$PANO_OUT/merged.png` from step 4; **produces** the shipped panorama in a staging folder, `$OUT/sky/$ID-360-4k.webp`, plus the lossless master `$PANO_OUT/pano_4096.png` (keep it; re-encode from it, never from the WebP). The theme repo does not exist yet; step 6 copies the WebP into it. All on the small Python environment:

```sh
cd $PANO_OUT && mkdir -p $OUT/sky
$PY $P/panorama/zoomgrid.py merged.png $OUT/grid.jpg -30 30 -10 20    # bearing -30..30, elevation -10..20 with a 1° grid: read your main subject's bearing
$PY $P/panorama/rollto.py merged.png <bearing> rolled.png             # lossless roll so that bearing sits due north; prints where the old joint went
$PY $P/panorama/upscale.py rolled.png pano_4096.png                    # Lanczos x2 with circular wrap: 4096x2048, the seam stays continuous
$PY $P/panorama/pano-encode.py pano_4096.png $OUT/sky/$ID-360-4k.webp  # lossy WebP q90 that keeps the wrap joint invisible
```

- A horizontal roll of an equirect is lossless; it only moves where the joint sits. Check the old joint as above.
- The encoder works around a WebP artefact at the wrap joint; plain `cwebp -q 90` opens a small step there. Expect about 250 KB (Winter Holidays: 253 KB). The panorama counts toward the 8 MB core download.
- **Measure anchors.** Read the bearing and elevation of the sun and of every surface an effect must sit on (windows, chimneys, lanterns) from `zoomgrid.py` sheets of `rolled.png` (the bearings of the shipped panorama); `lights.py rolled.png $OUT/lights` lists warm light blobs with their bearings. Record them in a table in the theme's README; the Winter Holidays panorama README's "Overlay anchors" table is the model.
- **Masks** are optional and belong to the theme's own code; there is no shared format. Example: frutiger-aero computes a water mask from the panorama's colours in `waterMask()` in its `src/index.js`, so its ground shader knows where water is.

### Step 6. Build the theme

Follow `TEMPLATE.md`. In short:

1. Copy the starting repo for your menu style: `aerobeat-theme-winter-holidays` for `panels`, `aerobeat-theme-new-years` for `bubbles`. Both have every script and tool the later steps use: `check:kit`, `contrast`, `goldens`, `tools/preview.mjs`, `tools/review-copy.mjs` (step 8), `tools/floor-shots.mjs` (checklist line 21) and `tools/env-shots.mjs` (screenshots for the reviewer). The older code guide in `src/menu/README.md` says to copy `frutiger-aqua`; that advice predates the theme kit, and frutiger-aqua lacks these scripts.
2. Strip its art and rename it to `aerobeat-theme-<id>`.
3. Copy the panorama from step 5 into the repo, `mkdir -p $T/assets/sky && cp $OUT/sky/$ID-360-4k.webp $T/assets/sky/`, and set `PANORAMA` in `src/index.js` to `assets/sky/<id>-360-4k.webp`. Copy the brief and round configs too: `mkdir -p $T/design && cp $W/*.md $W/*.json $T/design/`.
4. Build the floor, the near geometry, the movers (as geometry or impostors at the measured anchors) and the verbs.
5. Fill in `theme.json`. Sample the palette from the panorama, then adjust it for contrast.
6. Capture the preview: `node tools/preview.mjs`, then `npm run check:kit -- --fix`.
7. Run `npm run check:kit` until it reports no problems.

### Step 7. Automatic checks and the Quest 2 gate

In the theme repo:

```sh
cd $T
npm test                          # check-theme, check:kit, wrist alignment, flow script, WebXR probe
npm run contrast                  # text and panel-edge contrast on every menu state, against the real background (needs a real GPU)
flock $LOCK node $P/budget.mjs $T/theme.json $T --assets $T --out $OUT/budget.json
```

`npm run contrast` must run on a real GPU. On a software renderer (a machine or sandbox without GPU access, where Chromium falls back to SwiftShader or llvmpipe) the panorama and glass render differently and the contrast numbers mean nothing; checklist line 2 says the same.

The **budget meter** (`budget.mjs`) reports download size by asset tier, triangles and draw calls for the whole visible scene, texture memory and each hero asset. Exit 1 means something is over budget. Map each manifest element to the scene entities that draw it with `--map <element>=<entity>+<entity>,…`. Entity names are the names your code gives PlayCanvas entities (the first argument of `ctx.entity(name)`). Run the meter once without `--map`: `detail.sceneryByEntity` in its JSON lists every entity name. Winter Holidays uses `--map snow-ground=ground,snow-drawing=snow-draw,snowflake-ornaments=ornament+shard+pop-ring`.

**The Quest 2 frame gate** (`quest2-frame.mjs`) measures frame time on an emulated Quest 2. It runs Chromium on a real GPU, times each frame, and multiplies the GPU time by that GPU's **GPU factor**: how many times faster it is than Quest 2's GPU. The CPU side is slowed by a **CPU throttle rate** instead, using Chrome's DevTools Protocol (**CDP**). The result is the p95 frame time.

**Calibrated GPUs.** A GPU is **calibrated** when its factor was measured against the **reference GPU**, the RTX 3080 that set the first factor, on the same theme (a **cross-check**). Only these give a number you may record:

| GPU | Factor to use | How it was set | Status |
|---|---|---|---|
| NVIDIA GeForce RTX 3080 | 24.83 (the script's default for it) | FP32 throughput over Quest 2's Adreno 650 | The reference GPU. No longer available to the team (the machine went back to its owner on 2026-12-01). |
| NVIDIA GB10 (DGX Spark) | **11.1**: pass `--gpu-factor 11.1` (the script's own default, 24.58, is wrong for it) | Cross-checked against the RTX 3080 on frutiger-aqua (11.0 ms there, 24.6 ms on the GB10 with the default) | Calibrated; provisional until spot-checked on a real Quest 2 |
| AMD Radeon 780M | 7.42 (default) | FP32 throughput only | Not calibrated: never cross-checked; a result is not recordable |

Any other GPU is not calibrated: the gate refuses it unless you pass `--gpu-factor`, and its result is not recordable either. To calibrate a new GPU, run frutiger-aqua (`aerobeat-theme-frutiger-aqua` at commit 39234ac) through the gate on it, and pick the factor that gives about 11 ms, the RTX 3080's result. Calibrate its CPU with `node $P/calibration/jetstream2.mjs` and pass `--cpu-rate`. Add both to the README's tables.

**Getting the theme onto the GPU machine.** The gate needs the theme, its sibling repos and the tools on that machine. Copy them without `node_modules`, then install there:

```sh
rsync -a --exclude node_modules $AB/aerobeat-theme-$ID $AB/aerobeat-web-assembly $AB/aerobeat-web-assembly-theme-kit-pipeline $AB/aerobeat-web-contracts gpu-host:ab/
ssh gpu-host 'cd ab/aerobeat-theme-'$ID' && npm ci'     # also install Playwright there and set PLAYWRIGHT (step 0)
```

Then, on the GPU machine, with `P` and `T` pointing at the copies:

```sh
GPU_LOCK=<lock file> $P/gpu-free-run.sh node $P/quest2-frame.mjs $T --gpu-factor 11.1 --out $OUT/quest2-frame.json   # on a GB10
```

Copy `quest2-frame.json` back to `$OUT/` on your own machine for step 9.

- It needs a real GPU. On a software renderer it exits 3 with no verdict, and no verdict is not a pass.
- `gpu-free-run.sh` waits until no panorama job is on the GPU and holds `$GPU_LOCK` while it measures.
- Exit 0 is at most 13.9 ms; exit 1 is over.
- **How far to trust it.** Even on a calibrated GPU the result is **advisory**: the factor rests on one theme and one reference GPU, and the RTX 3080's own factor was never checked against a headset. Record it, show it to the reviewers, and do not cut the theme for the gate alone. Why the GB10 needs its own factor: on this fill-heavy work it is about 2.25× slower than its FP32 throughput suggests (an empty scene measures 0.001 ms of GPU time, so it is not a fixed cost). With the default factor both pilots read about 24 ms; with 11.1 they would read about 10.7 ms (Winter Holidays) and 11.2 ms (New Year's). Details: the README's "Cross-check" section under the GB10 results.

**Recording the numbers.** Copy the meter's `measured` numbers into `budget.measured` in `theme.json`; they include `heroAssets`. For `frameMsQuest2`:

- **Gate run on a calibrated GPU:** put its `frameMs` there (`budget.mjs --frame $OUT/quest2-frame.json` does this for you).
- **Otherwise** (no calibrated GPU, or only the default factor on a GB10): write **13.9** and mark it **unmeasured** in your README, for example "`frameMsQuest2` 13.9 is unmeasured: a placeholder at the limit until the frame gate runs on a calibrated GPU". The contract has no way to mark a value as unmeasured, and it refuses anything over 13.9, so this is the only placeholder the guide allows. Both pilots do this today. Give any real number you have to the adversarial reviewer through checklist line 14.

Then run `npm run check:kit` again.

### Step 8. Goldens and end-to-end, locally

A **golden** is an approved screenshot that later runs are compared against.

```sh
npm run goldens        # every menu state, flat and VR looking north
```

- A state fails when more than 5% of its pixels differ from its golden. A pixel differs when any colour channel is off by more than 40 of 255, which ignores shimmer and dithering.
- Goldens are stored in the theme repo as `tests/goldens/<view>/<state>.webp`, with a record per golden in `tests/goldens/manifest.json`. Diff images go to `tests/goldens/diff/` (git-ignored).
- A missing golden is written as a **candidate** (`status: "candidate"` in the manifest). The project reviewer accepts goldens by looking at the candidates. `npm run goldens -- --update` rewrites them after an intended change. Today every pilot golden is still a candidate, and candidates are compared the same way.

The **theme end-to-end (E2E) test**, `theme-e2e.mjs`, checks that the toys and the menu work together in your theme. It reads `theme.json` and exercises only the verbs your theme declares:

- **Each declared verb**, with a mouse, a touch screen and the emulated VR controller: `pop` (click, tap, trigger), `draw` (drag, touch drag, trigger held and swept), `launch` (click, tap, trigger on open sky), `spin` (drag, touch drag, VR grip). It also fails if the theme registers a toy it does not declare.
- **Menu targets win.** It presses the centre of every home-screen target with each input: the target is selected and no verb fires. It presses just next to each target (14 px outside, inside the 28 px menu band; a drag runs along the edge so it never leaves the band): no verb fires. `--only-next` runs only these presses (a few minutes); `--selftest` checks their geometry without a browser. A draw stroke dragged into the band must end there.
- **VR.** It enters VR on an emulated headset, looks north, east, south and west (screenshots), and checks the eye height (1.6 m), true scale, and that the floor entity sits at y = 0 and does not rotate, also with the head lowered to 0.2 m.
- **No page errors** anywhere.

It does **not** play a song: gameplay lives in the game repo (`aerobeat-web-assembly`, the game's own E2E), and the theme only colours it. It does not use the webcam either; the theme's camera path is the runtime's, covered by the runtime's own tests.

Run it on the theme repo first, then on the review copy:

```sh
node $P/theme-e2e.mjs $T                                   # the theme's demo, served locally; takes the browser lock itself
```

It writes screenshots and `e2e.json` to `$OUT/e2e/`, prints one `OK`/`FAIL` line per check, and exits 0 when all pass, 1 when one fails, 2 when it cannot run. A run takes about 20 minutes (most of it the presses on and beside every target, each followed by a return to the home screen). Step 9 reads `e2e.json` for checklist line 11. The pilots pass: Winter Holidays 28/28 (pop, draw) and New Year's 27/27 (pop, launch), 2026-12-02.

Then make the **review copy**: a self-contained copy of the demo that loads only files inside `aerobeat-web-assembly/design/`, which is what the review site publishes. Both starting repos have the tool:

```sh
cd $T && node tools/review-copy.mjs --camera $A/design/theme-demo/$ID-360     # --camera adds the "Use camera" button
node $P/theme-e2e.mjs $A/design/theme-demo/$ID-360 --out $OUT/e2e-review      # the same E2E on the copy
```

- The copy is written into your `aerobeat-web-assembly` main checkout (`$A`). Commit `design/theme-demo/<id>-360/` there on a branch and open a pull request against `main`; the project owner merges it and publishes from `main` (step 12). The MediaPipe files under `lib/mediapipe/` are git-ignored: `review-copy.mjs --camera` places them, and `node design/theme-demo/mediapipe-assets.mjs <review copy dir>` restores them after a fresh clone.
- `theme-e2e.mjs` takes a theme repo, a review copy folder or a URL (for example the published page in step 12). Without a `theme.json` next to it, pass `--manifest`.
- The theme's own `npm test` (step 7) also pops, draws or launches and checks the menu band, with its own probes. The runtime's verb rules have their own probe too: `node scripts/probe-menu-verbs.mjs` in `aerobeat-web-assembly` (run `npm ci` there first).

### Step 9. The full checklist

Now that the theme repo, `theme.json` and the panorama exist, run the whole checklist:

```sh
node $P/checklist.mjs --theme $T --manifest $T/theme.json --brief $W/brief.md --prompts $W/$ID-r1.json,$W/$ID-r2.json \
  --map <…> --quest2-result $OUT/quest2-frame.json --e2e-result $OUT/e2e/e2e.json
```

It reruns the crops and the automatic checks (including the text checks for lines 23–25, about 5 minutes) and writes `$OUT/checklist.md` and `checklist.json`, one row per checklist line with evidence links. Pass `--quest2-result` when the frame gate ran on another machine, and `--e2e-result` with the E2E's result from step 8 (without it, line 11 stays manual). Section 6 lists every line and how it is checked. Exit 0 means no line is fail, no-verdict or not-run; 1 means at least one is; 2 means it could not run (a missing or broken input, named in the message).

### Step 10. Adversarial review

Start a **fresh** agent (or person) that did not build the theme. Give it `reviewer-prompt.md`, the brief, the crop sheets (`$OUT/pano_*.jpg`, `seam_sheet.jpg`), the VR and menu-state screenshots, the checklist and `theme.json`.

Its job is to find faults, not to approve. It returns one JSON object with each fault tied to a checklist line, an image crop as evidence, a likelihood (`likely` or `unlikely`) and the step it goes back to (3, 4 or 6). Fix and repeat.

### Step 11. The confidence gate

Send the theme to the project reviewer only when all of these hold:

- no checklist line is `fail`, `no-verdict` or `not-run`, except line 14 while the gate is provisional (step 7), which the reviewer judges from its number;
- the adversarial reviewer reports zero `likely` faults;
- the goldens and the local E2E pass.

Otherwise it goes round again. A missed fault costs the project reviewer's time; one more round costs only ours.

### Step 12. Publish the review copy and get the project review

The review site is `https://www.aerobeat-workouts.com/review/`, a public S3 bucket behind CloudFront. Publishing needs the project's AWS profile `aerobeat`, which only the project owner's machines hold; without it, ask the project owner to publish.

```sh
cd $A && git checkout main && git pull       # after your review-copy pull request (step 8) is merged
design/publish-review.sh                      # syncs design/theme-demo/ (and other review pages) to /review/, then invalidates the CDN cache
node $P/theme-e2e.mjs https://www.aerobeat-workouts.com/review/theme-demo/$ID-360/index.html --manifest $T/theme.json --out $OUT/e2e-published
```

Your theme's page is then `https://www.aerobeat-workouts.com/review/theme-demo/<id>-360/index.html`. The project reviewer gets that link, `checklist.md` and the panorama crop sheets, and opens the page in a real headset. Each fault they catch becomes a new checklist line. The list only grows.

### Step 13. Release to athletes

The game build bundles themes; nothing is uploaded separately. The owner of the game's menu integration makes these changes on branch `menu-integration` of `aerobeat-web-assembly`:

1. **Publish the theme repo.** Theme repos live in the `AeroBeat-Workouts` GitHub organisation. The project owner creates `AeroBeat-Workouts/aerobeat-theme-<id>`; you push `main` to it and tag the approved commit `v<themeVersion>` (for example `v0.1.0`): `git tag v0.1.0 && git push origin main v0.1.0`.
2. **Bundle the theme.** Add `"@aerobeat/theme-<id>": "file:../aerobeat-theme-<id>"` to `package.json`, pin it in `scripts/release-fingerprint.js` (an entry with `name`, `directory`, `commit` = `git rev-parse HEAD` and `tree` = `git rev-parse HEAD^{tree}` of the tagged commit; the release build refuses a theme checkout whose commit or tree differs), and register it in `src/integration/app.js` (`registry.register(theme)`). The integration build (`vite.integration.config.js`) then ships the theme's `assets/` and `fonts/` with the game.
3. **Add it to the catalog.** Add an entry to `src/integration/theme-catalog.json` (`id`, `name`, `manifestUrl: "themes/<id>/theme.json"`, `themeVersion`, `occasion`, `menuStyle`, `previewUrl: "theme-previews/<id>.jpg"`), and commit a 640×360 JPEG preview as `src/integration/theme-previews/<id>.jpg`. Make it from the theme's picker preview: `$PY $P/catalog-preview.py $T src/integration/theme-previews/<id>.jpg` (it scales `assets/preview.webp` to 640×360, about 30–40 KB). The build does not publish `theme.json` at `manifestUrl` yet; that gap belongs to the menu integration owner.
4. **Attach it to a playlist.** Playlists live in the playlist service, `aerobeat-bsgen-service` (bsgen is the beatmap and playlist generator behind it). With an admin account, set the playlist's `themeId` to the theme's `id`:
   - `PUT /v1/admin/playlists/<playlist id>/theme-notes` with `{"themeId": "<id>", "text": "…", "tags": […]}` works at any playlist status;
   - `POST /v1/admin/playlists` saves a draft playlist and accepts `themeId` too.

   Both refuse a `themeId` that is not kebab-case.

## 6. The common-issues checklist

Each line is checked with evidence, a crop or a measurement, not by eye alone. The source is the plan, section 4. Line numbers are stable: faults the project reviewer catches are added at the end (lines 23–25 are their standing rules for every theme, 2026-12-02).

"Validator" means the contract's validator (`npm run check:kit`). "Runner" means `checklist.mjs`. "Reviewer" means the adversarial reviewer in step 10.

| # | Issue | How it is checked |
|---|---|---|
| 1 | Unrelated regions blend together in the panorama (zones meet for no natural reason) | Runner attaches the 10-direction crop sheet. Reviewer checks every join for hard edges, invented ponds and objects cut in half. |
| 2 | Menu text contrast against the real background | Automatic: the theme's `contrast.mjs` on every menu state, on a real GPU. 4.5:1 normal text, 3:1 large text, measured on the 10th percentile of glyph pixels. |
| 3 | Painted objects that should move (a train, smoke, snow) | The brief lists moving things. Runner lists the moving elements; reviewer looks for painted copies in the crops. Painted copies are removed by re-outpainting with the 360 LoRA (step 4) and replaced by moving meshes or sprites. |
| 4 | Floors smeared with non-floor content | Runner attaches the floor sheet (eight headings 45° down, plus straight down). Reviewer checks that the floor is one material. |
| 5 | Effects floating off their surfaces | Every effect is anchored to a measured bearing and elevation. Reviewer compares the crops with VR shots from the athlete's eye and from 0.5 m to each side. |
| 6 | VR scale and height | Automatic: the theme's `xr.mjs` asserts eye 1.6 m, targets 1.5–2 m away, floor at y = 0 and no viewer scaling. One VR screenshot in each direction. |
| 7 | Trademarks and real names | Automatic text scan of the brief, prompts, manifest and on-screen copy against the contract blocklist. Reviewer checks the images for logos, characters, real landmarks, teams and people. |
| 8 | Seam and poles | Automatic from `crops.py`: the colour step across the seam is no stronger than the step between neighbouring columns inside the image, the zenith is clean, and the nadir is hidden by floor geometry. |
| 9 | People or creatures the brief did not ask for | Reviewer checks every crop. Runner counts prompts missing "no people". |
| 10 | Over budget on Quest 2 | Automatic: `budget.mjs` against the contract's Quest 2 limits. |
| 11 | Verbs reach menu targets, or menu targets miss input | Automatic with `--e2e-result`: `theme-e2e.mjs` (step 8) uses each declared verb with mouse, touch and emulated VR, and presses next to and over each home-screen target. The runner passes the line when every E2E check passed, fails it otherwise, and marks it manual without the result. Song play is not covered here: gameplay has its own E2E in the game repo. |
| 12 | Moving thing baked into the skybox | Automatic: `elements` must have no moving skybox element (the validator refuses one too). Reviewer checks the crops for painted copies. |
| 13 | Panorama viewpoint height or scale does not match the athlete | `viewpoint` is recorded. Reviewer checks the horizon and near-ground scale in VR shots, and measures known objects (doors, people-height things). |
| 14 | Frame time over budget on emulated Quest 2 | Automatic: `quest2-frame.mjs` on a calibrated GPU (step 7). No verdict is not a pass. Advisory until the GPU factor is spot-checked on a real Quest 2. |
| 15 | Humans or animals anywhere, painted or modelled | Runner fails on a person or animal element, a living-thing word in the brief, prompts or manifest, a scene entity named like one, or a prompt missing "no people" or "no animals". The validator refuses person and animal kinds. Reviewer checks every crop and VR shot. |
| 16 | Smear at the wrap seam once on the skybox | Runner attaches `seam_sheet.jpg`: looking straight at the joint at 30° field of view, pitch +15, 0 and −15, with suspicious row bands flagged. Reviewer checks it by eye. |
| 17 | Gameplay HUD parts missing or unstyled | Validator requires every `hud` part. The screenshots of the HUD panel, the level indicator and the end card in the theme come from the gameplay E2E in the game repo, not from this pipeline. No manifest field styles the end card yet (section 2), so its screenshot is for looking only. |
| 18 | Seam fixed by clone or patch: duplicated objects or patch rectangles | Reviewer checks the seam sheet for the same object on both sides of the joint or a rectangle of different texture. A seam is fixed only by re-outpainting with the 360 LoRA. |
| 19 | Cloud or sky type changes between horizon and zenith | Runner attaches the sky sheet (horizon to straight up at four headings). Reviewer checks that it is the same kind of sky all the way up. |
| 20 | Theme changes gameplay shapes, or sets colours beyond `noteColors` and `playfieldColor` | Validator refuses any other `gameplay` key. |
| 21 | No floor, the floor rotates, or the playfield track does not run onto the floor | Validator requires `floor`, `rotates: false` and a north track join. A VR screenshot looking down the track at the floor join (`tools/floor-shots.mjs` in both starting repos). |
| 22 | No preview image, or a preview that is not representative (wrong theme or place) | Validator requires `preview`. Line 25 compares it with real captures. |
| 23 | Text or an icon floats free: not on the theme's own backing inside its element (a panel, mat or pill) | Rule: every text and every icon sits on its theme's own contrast backing, inside the element it belongs to. The backing is the theme's own colour, not a fixed white (white plates are frutiger-aqua's look only); Winter Holidays' navy frost and gold Play are examples. Icons are checked by the reviewer in the state screenshots; text is automatic (`textcheck.mjs`): every canvas `fillText`/`strokeText` is recorded with its box and canvas, and the pixels under the box before the text is drawn must be opaque background fill on that canvas (cover art does not count). For a `panel` theme, whose panel is drawn by a shader behind a clear canvas, every text box must lie inside its panel's outline on screen, in every state. |
| 24 | Text overflows or is clipped, sits too close to its panel edge, or common two-row content does not fit | Automatic (`textcheck.mjs`): in every state of the theme's `tools/states.mjs`, with the demo content and with very long playlist titles, owners and song names, it fails on text wider than its `maxWidth`, text that runs past its canvas, and a truncation that drops characters without an ellipsis. On a panel theme, every text box must also keep 8 design px of inner padding from its panel's edge. The theme's padding helper (`tools/padding.mjs`) also draws common content that wraps onto two rows, all the demo content and extremes on the real canvas, and fails on anything outside the art's own inset (Winter Holidays: 32 design px), a cut in common or demo copy, or overlapping text; two-row coverage per panel kind is listed. Without the helper or the inner outline the line is manual, never pass. Each problem is reported with its state. |
| 25 | Preview image shows UI | Automatic (`textcheck.mjs`): captures the theme with the menu and with it hidden, and compares the preview with both where the menu sits. It fails when the preview matches the capture with the menu; when it matches neither, the line is manual with both images attached. |

The runner fills all 25 lines. Lines 17, 20, 21 and 22 come straight from the contract's validator, so they agree with `npm run check:kit`. Lines 23–25 come from `textcheck.mjs`, which needs the theme's `tools/states.mjs` and its **probe**: test hooks the theme puts on the page as `window.__themeProbe` (`texts()` lists every label on screen; `edges()` gives each panel's outline, for a panel theme). A **state** is one menu situation `tools/states.mjs` can put the menu in (home idle, a target hovered, Play held, …). Distances are in **design px**: pixels of the menu's fixed 1600×1000 design frame, whatever the window size. The screenshots named above still go to the reviewer.

## 7. Theme resolution and the picker

Which theme an athlete sees depends on their athlete tier, their settings and the playlist.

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

**The resolver.** `resolveTheme({context, playlistThemeId, athleteTier, athleteThemeId, playInPlaylistTheme, catalog, defaultThemeId})` in the contract applies these rules. `context` is `home`, `menu` or `playlist`. It returns `{themeId, source, reason}`. It is a pure function: the client fetches the athlete, settings, playlist and catalog, and passes them in.

**The catalog.** The picker and the client read one catalog, `aerobeat/theme_catalog` version 1. Each entry has `id`, `name`, `manifestUrl`, `themeVersion`, `occasion`, `menuStyle` and `previewUrl`: enough to list and preview a theme without downloading it. `themeCatalogProblems(catalog)` validates it. The game's catalog is `src/integration/theme-catalog.json` on branch `menu-integration` of `aerobeat-web-assembly` (step 13).

**`Playlist.themeId`.** The playlist record belongs to the playlist service, `aerobeat-bsgen-service` (`src/domain/playlists.js`, typedef `Playlist`). It has an optional `themeId`: a kebab-case catalog id, set through the admin routes in step 13. The athlete view of a playlist returns it. The older free-text `theme` label (for example "Christmas mix") is separate and unchanged.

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
- The runner scans the brief, prompts, manifest and scene entity names for living things (line 15); `--scan` does the text part from step 1.
- The reviewer checks every crop and VR shot, however small or distant the figure (lines 9 and 15).

## 9. Glossary

| Term | Meaning |
|---|---|
| Pilots | The two themes built with this pipeline, Winter Holidays and New Year's; the starting repos. |
| frutiger-aero, frutiger-aqua | AeroBeat's two older evergreen themes (glass, water and sky), built before the theme kit. Used here only as measured examples. |
| IWER | Immersive Web Emulation Runtime, Meta's open-source WebXR emulator. The tools inject it into the page so Chromium behaves like a Quest headset (head and controller poses set from code). |
| CDP | Chrome DevTools Protocol: how Playwright drives Chromium, here also used to slow its CPU and to send touch events. |
| p95 | 95th percentile: the value 95% of frames are faster than. |
| GPU factor | How many times faster a desktop GPU is than Quest 2's GPU; the frame gate multiplies the measured GPU time by it. |
| Reference GPU, cross-check, calibrated | The reference GPU is the RTX 3080 whose factor came first. A cross-check runs the same theme on another GPU and sets its factor so the result matches. A GPU with a cross-checked factor is calibrated (step 7). |
| CPU throttle rate | How much Chromium slows the CPU so the main thread runs at Quest 2 speed, measured with JetStream 2. |
| Design px | Pixels of the menu's fixed 1600×1000 design frame, whatever the window size. |
| Probe | Test hooks a theme puts on the demo page (`window.__themeProbe`): freeze motion, pin hover states, list labels and panel outlines. Only the tools use them. |
| State | One menu situation the tools put the menu in (`tools/states.mjs`): home idle, a target hovered, Play held, and so on. |
| Panel, mat, pill | Text backings: the frosted card of a `panels` theme; an opaque plate behind a label (New Year's bubbles); a small rounded label (Winter Holidays' gold cue). |
| Kit version, `version`, `themeVersion`, `minClient` | `version` in `theme.json` is the kit version, the manifest format (1). `themeVersion` is your theme's own release. `minClient` is the oldest game client that can run it. |
| Latents | The compressed image the diffusion model actually works on; the seam redo resets them outside the band (step 4). |
| Guidance scale (`cfg`) | How strictly the image model follows the prompt; higher is stricter. |
| Blue hour | The deep-blue twilight just after sunset or before sunrise. |
| Golden | An approved screenshot later runs are compared against (step 8). |
| Review copy, review site | A self-contained copy of the theme demo under `aerobeat-web-assembly/design/theme-demo/`, and the public site it is published to (step 12). |
