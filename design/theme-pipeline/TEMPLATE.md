# New theme repo (pipeline step 6)

This is the recipe for a new theme repo `aerobeat-theme-<id>`. There is no separate template repo. You copy one of the two pilot themes, which already pass every later step, and strip its art. `GUIDE.md` explains the terms and the steps around this one.

Terms used below:

- **Theme module:** `src/index.js`, the code object that implements the menu theme contract (`aerobeat/menu_theme` v2).
- **Manifest:** `theme.json`, plain data about the theme (schema `aerobeat/theme_kit` v1). The client reads it before downloading anything. `npm run check:kit` keeps it in step with the module (`GUIDE.md` section 1).
- **Probe hooks:** globals the test tools read from the demo page.
- **Review copy:** a self-contained copy of the demo under `aerobeat-web-assembly/design/theme-demo/`, which `publish-review.sh` puts on the review site.

## 0. Pick the starting repo

Start from the pilot that matches the brief's `menuStyle`. Both have `theme.json` and every npm script the pipeline uses (`test`, `check:kit`, `contrast`, `goldens`), plus `tools/preview.mjs`.

| menuStyle | Starting repo | What it has |
|---|---|---|
| `panels` | `aerobeat-theme-winter-holidays` | Frosted panels; panorama sky with a ray-cast snow ground; floor disc; `pop` (ornaments) and `draw` (snow); chimney smoke, window twinkle, aurora and snowfall at measured anchors |
| `bubbles` | `aerobeat-theme-new-years` | Glass ring, spheres and domes on champagne mats; panorama sky with a ray-cast terrace; floor disc; `pop` (balloons) and `launch` (fireworks); quay light twinkle |

Both also have `tools/review-copy.mjs` (step 8), `tools/floor-shots.mjs` (checklist line 21) and `tools/env-shots.mjs` (screenshots for the reviewer). Section 1 runs `npm ci` in the copy; that installs IWER, which the pipeline's E2E and frame gate load.

`aerobeat-theme-frutiger-aero` and `aerobeat-theme-frutiger-aqua` are older menu themes. They predate the theme kit and lack `check:kit`, `contrast` and `goldens` scripts, so do not start from them. The code reference in `aerobeat-web-assembly/src/menu/README.md` also points to these pilots and the pipeline guide.

Clone the theme next to `aerobeat-web-assembly` and `aerobeat-web-contracts` (`GUIDE.md` step 0). The demo and the tools load them by relative path.

## 1. Copy

Copy the starting repo's tracked files, without its history:

```sh
cd $AB
git -C aerobeat-theme-winter-holidays archive --prefix=aerobeat-theme-$ID/ HEAD | tar x    # or aerobeat-theme-new-years
cd aerobeat-theme-$ID && rm -rf tests/goldens design && git init && npm ci
```

That brings `src/`, `demo/`, `tools/`, `fonts/`, `assets/`, `theme.json`, `LICENSE.md`, `README.md`, `package.json`, `package-lock.json` and `.gitignore`. Goldens are made fresh (step 8 of `GUIDE.md`); New Year's `design/` is its own panorama record.

## 2. Strip the pilot's art and place

- Delete the pilot's panorama in `assets/sky/` and its `assets/preview.webp`.
- In `src/index.js`, remove the scene pieces that belong to the pilot's place, and keep the structure (targets, wrist, floor, probe):
  - Winter Holidays: the aurora (`AURORA`), snowfall, the panorama overlays (`PANO_EFFECTS`: chimney smoke and window twinkle at the measured anchors), the ornaments (`N_ORN`, the `pop` toy) and the snow drawing (`DRAW`, the `draw` toy), unless the brief keeps them.
  - New Year's: the quay twinkle (`QUAY_LIGHTS`), the fireworks (`src/kit/fireworks.js`, the `launch` toy) and the balloons (`src/balloons.js`, the `pop` toy), unless the brief keeps them.
- Keep the floor (`FLOOR`, `buildFloor`) and change its look; the floor is required (`GUIDE.md` section 2).
- Recolour `src/palette.js`, and the panel or mat drawing in `src/art.js`.
- Fonts: keep the pilot's open-licence font, or replace it with another (OFL or similar), its licence file, `typography` in `theme.json`, and the font list in `tools/check-theme.mjs`.
- Rewrite `README.md` (place, menu, motion, panorama round log, licences) and `LICENSE.md` (the new art's licences).

## 3. Rename

- `package.json`: `name` → `@aerobeat/theme-<id>`, `version` → `0.1.0`, new `description`.
- `src/index.js`: the theme object's `id: '<id>'`, `themeVersion: '0.1.0'` and `name`; rename the exported object (`winterHolidays` / `newYears`).
- `demo/index.html`: the import-map key `"@aerobeat/theme-<pilot>"` → `"@aerobeat/theme-<id>"`, and the page title.
- `demo/demo.js`: `import theme from '@aerobeat/theme-<id>';`
- `tools/review-copy.mjs`: default output folder `<pilot>` → `<id>`; the generated README text and page comment.
- `tools/check-kit.mjs`: the verbs list (Winter Holidays requires `pop` and `draw`; New Year's `pop` and `launch`). Make it list the verbs your module registers.
- Search for leftovers: `grep -rni "winter\|new.years\|newYears" src demo tools README.md package.json` should find nothing.

## 4. Add the panorama

- Put the final 4096×2048 equirectangular WebP from `GUIDE.md` step 5 in `assets/sky/<id>-360-4k.webp`. North is the image centre; the horizon is the equator.
- Set `PANORAMA` in `src/index.js` to that path.
- Record in `README.md` how it was made: models, licences and the round log.

## 5. Fill in `theme.json`

Edit the copied `theme.json` and change every value. `GUIDE.md` section 3 explains every field; the contract (`aerobeat-web-contracts` `src/theme-kit-contracts.js`) wins where they differ.

- `id`, `name`, `themeVersion`: equal to the module's.
- `elements`: one row per scene element; `placement` is `skybox`, `geometry` or `impostor`. If it moves, it is not in the skybox.
- `environment.panorama`: the `quest` entry's `url` equals `PANORAMA`.
- `assets`: every shipped file, asset tier `core` (needed to show the menu) or `lazy` (loaded after).
- `preview`: run `node tools/preview.mjs` to capture `assets/preview.webp` with the menu hidden.
- `budget.measured`: copied from `budget.mjs`, not guessed. `frameMsQuest2` is the frame gate's `frameMs` from a calibrated GPU; until you have one, write 13.9 and mark it unmeasured in `README.md` (`GUIDE.md` step 7).
- `provenance.models`: the image models and their licences.

Then `npm run check:kit -- --fix` (fills in bytes, hashes and download totals) and `npm run check:kit` until it reports no problems.

## 6. Keep the probe hooks

The tools drive the demo through these globals. Keep them working:

| Hook | Set by | Used by |
|---|---|---|
| `window.__menu`, `window.__hands`, `window.__screen`, `window.__compReady` | `demo/demo.js` | every tool |
| `?probe=1` | `probeOn()` in `src/art.js`, which turns on `installProbe()` in `src/index.js` | `contrast.mjs`, `goldens.mjs`, `states.mjs`, `preview.mjs`, the pipeline's `textcheck.mjs` |
| `window.__themeProbe` (`pin`, `freeze`, `lock`, `skyYaw`, `background`, `texts`, `edges`, plus the pilot's toy hooks such as `pop`, `step`, `stroke`, `fireworks`) | `installProbe()` in `src/index.js` | `states.mjs` (and so `contrast.mjs`, `goldens.mjs`), `env-shots.mjs`, `textcheck.mjs` (`texts`, and `edges` for a panel theme) |
| `window.__xrDevice`, `window.__probeWrists`, `window.__beat` | the tools themselves | `xr.mjs`, `align.mjs`, `shots.mjs` |

If you remove a toy, remove its probe hook and the steps in `tools/states.mjs` and `tools/env-shots.mjs` that use it.

For a `panels` theme, `edges(offsets)` must accept negative offsets (inside the panel edge): the pipeline checks inner padding with `edges([-8])`. Use one inner padding for every panel, at least 8 design px.

**Padding helper.** Keep `tools/padding.mjs` (Winter Holidays has it): `TWO_ROW`, common content that wraps onto exactly two rows for every panel kind, and `checkPadding()`, which draws those, all the demo content and extremes on the real canvas and throws on anything outside the art's inset, a cut in common or demo copy, or overlapping text. Change its cases and `PANEL_PADDING` for your panels. `textcheck.mjs` (checklist line 24) runs it in the demo page; without it, line 24 cannot pass.

## 7. Scripts

The copied `package.json` already has them:

```json
"check": "node tools/check-theme.mjs",
"check:kit": "node tools/check-kit.mjs",
"test": "npm run check && npm run check:kit && npm run test:align && npm run test:flow && npm run test:xr",
"test:align": "node tools/align.mjs",
"test:flow": "node tools/shots.mjs final",
"test:xr": "node tools/xr.mjs",
"goldens": "node tools/goldens.mjs",
"contrast": "node tools/contrast.mjs",
"serve": "node tools/serve.mjs"
```

Also: `node tools/preview.mjs` (the picker image), `node tools/budget.mjs` (the theme's own quick budget print), `node tools/review-copy.mjs` (step 8), `node tools/floor-shots.mjs` and `node tools/env-shots.mjs` (screenshots). The pipeline checks (`budget.mjs`, `quest2-frame.mjs`, `theme-e2e.mjs`, `checklist.mjs`) run from the pipeline folder; their commands are in `GUIDE.md` steps 7–9.

## Done when

- `npm test` is green (contract and manifest check, alignment, flow script, WebXR probe).
- `npm run contrast` passes every menu state; `npm run goldens` passes at 5% tolerance.
- `checklist.mjs` reports no fail, no-verdict or not-run line (line 14 is advisory while the gate factor is provisional, `GUIDE.md` step 7); the manual lines carry crop sheets for the adversarial reviewer.
- The adversarial reviewer (`reviewer-prompt.md`) reports zero `likely` faults.
- `theme-e2e.mjs` passes on the theme and on the review copy; the copy is published and opens on the review site (`GUIDE.md` steps 8 and 12).
