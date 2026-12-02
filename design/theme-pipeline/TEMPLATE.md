# New theme repo from frutiger-aero (pipeline step 6)

This is the recipe for a new theme repo `aerobeat-theme-<id>`, for example `aerobeat-theme-winter-holidays`.
There is no separate template repo yet. We copy the structure of `aerobeat-theme-frutiger-aero` and strip its art.
Source: plan `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md`, sections 1 and 3.

Terms used below:

- **Theme module:** `src/index.js`, the code object that implements the menu theme contract (`aerobeat/menu_theme`).
- **Manifest:** `theme.json`, plain data about the theme (schema `aerobeat/theme_kit` v1). The client reads it before downloading anything.
- **Probe hooks:** globals the test tools read from the demo page.
- **Review copy:** a self-contained copy of the demo under `aerobeat-web-assembly/design/theme-demo/`, published to the review site.

## 0. Pick the reference

The two existing themes are the two menu styles. Start from the one that matches the brief's `menuStyle`.

| menuStyle | Reference repo | What it has |
|---|---|---|
| `panels` | `aerobeat-theme-frutiger-aero` | Frosted-glass panels (`FS_PANEL`), ray-cast floor, panorama sky |
| `bubbles` | `aerobeat-theme-frutiger-aqua` (formerly helvetica-aqua) | Glass spheres, ring and domes; poppable bubbles in `src/surroundings.js` |

Winter Holidays uses `panels` (start from frutiger-aero, as below). New Year's uses `bubbles` (start from frutiger-aqua; the same steps apply, with its file names).
Clone all repos side by side under `~/.dsh/projects/aerobeat/`: the theme, `aerobeat-web-assembly` and `aerobeat-web-contracts`. The demo and tools load them by relative path.

## 1. Copy

From `aerobeat-theme-frutiger-aero`, copy:

| Path | Notes |
|---|---|
| `src/` | `index.js`, `shaders.js`, `art.js`, `geometry.js`, `palette.js`, `scenery.js` |
| `demo/` | `index.html`, `demo.js` |
| `tools/` | All except the card tools (see step 2) |
| `fonts/` | Selawik and its OFL licence. Replace only if the brief needs another open-licence font. |
| `LICENSE.md` | Update the licence list for the new art |
| `package.json` | Rename (step 3) |
| `.gitignore` | Keep `node_modules/`, `shots/`, `.extract/`, `__pycache__/`, `tests/goldens/diff/` |

Do not copy `node_modules/`, `shots/`, `.extract/`, `tests/goldens/` (goldens are made fresh) or `.git/`.

## 2. Strip frutiger-specific art

- Delete `assets/cards/`, `assets/cards-recommended/`, `tools/make-cards.mjs`, `tools/cutout.py` and the `cards` / `test:cards*` scripts.
- In `src/scenery.js`, empty `CARD_IDS` (or delete the card loading) and the balloon and meadow painters you do not need.
- In `tools/check-theme.mjs`, drop the scenery-card block. Keep the font-file check (update the file names if the font changes).
- Delete `assets/sky/frutiger-aero-360-A.jpg` and rewrite `assets/sky/README.md` for the new panorama.
- Delete `ASSET-INVENTORY.md`; the manifest's `elements` table replaces it.
- In `src/index.js`, remove the scene pieces that belong to the lagoon place: the cliff and waterfall (`CLIFF`, `POOL`), the fish, the balloons, the lagoon floor mask. Re-measure `SUN` on the new panorama.
- Bubbles: frutiger-aero's soap bubbles are ambient decor that use the `pop` verb. Remove them unless the brief keeps `pop`. A `bubbles` theme takes its bubble code from frutiger-aqua instead.
- Rewrite `README.md` for the new theme (place, menu, motion, licences).

## 3. Rename

- `package.json`: `name` → `@aerobeat/theme-<id>`, `version` → `0.1.0`, new `description`.
- `src/index.js`: theme object `id: '<id>'`, `themeVersion: '0.1.0'`, `name`; rename the `frutigerAero` export; fix error strings.
- `demo/index.html`: the import-map key `"@aerobeat/theme-frutiger-aero"` → `"@aerobeat/theme-<id>"`, and the page title.
- `demo/demo.js`: `import theme from '@aerobeat/theme-<id>';`
- `tools/review-copy.mjs`: default output dirs `frutiger-aero*` → `<id>` and `<id>-360`; the generated README text and page comment.
- Search for leftovers: `grep -rn "frutiger" src demo tools README.md package.json` should find nothing.

## 4. Add the panorama

- Put the final 4096×2048 equirectangular panorama in `assets/sky/<id>-360.webp` (or `.jpg`). North is the image centre; the horizon is the equator.
- Set `PANORAMA` in `src/index.js` to that path.
- In `assets/sky/README.md`, record how it was made (models, licences, round log location).

## 5. Add `theme.json`

The contract is on `aerobeat-web-contracts` main: `src/theme-kit-contracts.js`, rationale in `docs/decisions/theme-kit-contract.md`. The contract wins where it differs from plan section 1.

Start from the worked example `aerobeat-web-contracts/test/fixtures/theme-kit/frutiger-aero.json` (bubbles: `frutiger-aqua.json`), or the most complete one, `aerobeat-theme-winter-holidays/theme.json`, and change every value. It shows every required key: `schema`, `version`, `id`, `name`, `themeVersion`, `occasion`, `minClient`, `viewpoint` (`panoramaEyeHeight` in metres, `scale` note), `environment` (`panorama` tiers `quest`/`desktop`, `sun`), `elements`, `palette`, `typography`, `menuStyle`, `worldUi`, `hud`, `gameplay` (`noteColors.left`/`.right` and `playfieldColor` only; any other key is refused), `floor`, `verbs`, `budget.measured`, `assets`, `preview`, `provenance`.

- `elements`: one row per scene element, `placement` is `skybox`, `geometry` or `impostor`. If it moves, it is not in the skybox.
- `assets`: every shipped file, tier `core` (needed to show the menu) or `lazy` (loaded after).
- `budget.measured` is copied from `budget.mjs` and `quest2-frame.mjs` output (`measured`, `frameMs`), not guessed.
- Run the contract's validator on `theme.json`: copy `tools/check-kit.mjs` and the `check:kit` script from `aerobeat-theme-winter-holidays` (`npm run check:kit`; `-- --fix` refreshes asset bytes and hashes).

## 6. Keep the probe hooks

The tools drive the demo through these globals. Keep them working:

| Hook | Set by | Used by |
|---|---|---|
| `window.__menu`, `window.__hands`, `window.__screen`, `window.__compReady` | `demo/demo.js` | every tool |
| `?probe=1` → `probeOn()` | `src/art.js` (draws each panel again without text into `canvas.__bg`) | `contrast.mjs`, `goldens.mjs`, `env-shots.mjs` |
| `window.__faProbe` (`pin`, `freeze`, `lock`, `bubble`, `pop`, `step`, `skyYaw`, `background`, `texts`) | `installProbe()` in `src/index.js` | `states.mjs` (and so `contrast.mjs`, `goldens.mjs`), `env-shots.mjs` |
| `window.__xrDevice`, `window.__probeWrists`, `window.__beat` | the tools themselves | `xr.mjs`, `align.mjs`, `shots.mjs` |

Keep the name `__faProbe` so the tools run unchanged. If you remove bubbles, keep `bubble`/`pop`/`step` as no-ops or drop the bubble-pop shots from `env-shots.mjs`.

## 7. Scripts

Keep in `package.json`:

```json
"check": "node tools/check-theme.mjs",
"test": "npm run check && npm run test:align && npm run test:flow && npm run test:xr",
"test:align": "node tools/align.mjs",
"test:flow": "node tools/shots.mjs final",
"test:xr": "node tools/xr.mjs",
"capture": "node tools/capture.mjs",
"serve": "node tools/serve.mjs"
```

Also run (not npm scripts yet): `node tools/contrast.mjs`, `node tools/goldens.mjs`, `node tools/env-shots.mjs`.

Pipeline checks, run from the theme repo:

```sh
P=../aerobeat-web-assembly/design/theme-pipeline
node $P/quest2-frame.mjs .                                   # emulated Quest 2 frame time (needs the real GPU)
node $P/budget.mjs theme.json . --map <element>=<entity>+... # download, texture, triangle, draw-call budget
node $P/checklist.mjs --theme . --manifest theme.json --brief brief.md --prompts <prompt files>   # checklist.md + .json
```

## 8. Publish a review copy

```sh
node tools/review-copy.mjs --camera ../aerobeat-web-assembly/design/theme-demo/<id>-360
cd ../aerobeat-web-assembly && design/publish-review.sh
```

The review server is rooted at `aerobeat-web-assembly/design/`, so the copy may only load files inside `design/`. `publish-review.sh` syncs `design/theme-demo/` to the public review site.

## Done when

- `npm test` is green (contract and manifest check, alignment, flow script, WebXR probe).
- `contrast.mjs` passes every menu state; goldens are captured at 5% tolerance.
- `checklist.mjs` reports no fail, no-verdict or not-run line; the manual lines carry crop sheets for the reviewer.
- The adversarial reviewer (`reviewer-prompt.md`) reports zero `likely` faults.
- The review copy is published and opens on the review site.
