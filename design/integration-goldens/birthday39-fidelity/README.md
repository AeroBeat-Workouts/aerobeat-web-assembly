# Birthday39 comparison artifacts

**NO FIDELITY VERDICT / pending valid comparator+nativepaintfacts.**

These are offline comparisons of already captured images, not new functional QA or design approval. The parent's genuine installed 48/48 result is not rerun or independently certified here. New rendered mock images and actual candidates remain unapproved.

## Inputs and capture protocol

- Actual: `.tmp/friends-birthday39/birthday/birthday-result.json` and nine PNGs, actual39 assembly `ef50cbad63f6538f748c19bd2446c54bf7968d07`, main SHA256 `9401d0a4cec263b2173eafded9101a2798e9874155a304e2f91785d5c577994f`.
- Reference: `.tmp/friends-birthday39/reference/reference-result.json` and six PNGs; published Layouts `63be3373`, birthday source `4958ca73`, unchanged in `19a4f1a8`.
- Both capture sets: same SparkA Chromium151 / Playwright1.62.1, 1280×720, DPR1, America/New_York, flat view. The reference fixture explicitly selected the mock's dark palette; a native palette-name fact was not retained, so color parity is not assumed. References used the existing mock navigation fixtures after the genuine case ended. Actual entry used the approved test-camera input, not physical-camera/XR proof.
- This task opened no browser, created no actor, made no network/API request and changed no routes, source, clocks or runtime. No masks, resizing, crop, alignment, transforms or retries. Animation freezing is not independently certified by these retained results; background/hands remain raw.

## Files and measurements

For each of the six states, `*-reference.png` is a byte-identical reference copy, `*-diff.png` is the unscaled raw RGB absolute difference, and `*-comparison.png` is **reference | actual | diff**, each panel 1280×720 (total 3840×720). No actual PNG is copied here: actual links in `metrics.json` point to `../candidates/birthday-day-served39-<state>.png`, owned and created by the parent.

`metrics.json` preserves the full-frame metrics, bytes/SHA256 and residuals. `token-parity.json` and `token-parity.md` provide per-selector/property facts. `generate.py` is the bounded offline calculation using installed Pillow10.2.0, ImageChops.difference and ImageStat, not a new matcher or framework. Run from the repository with `python3 design/integration-goldens/birthday39-fidelity/generate.py` only to reproduce these artifacts from unchanged inputs.

The existing project metric is the percentage of all 921600 pixels whose **maximum RGB channel delta is greater than40**. Mean absolute error (MAE) is averaged over all RGB channels, range0–255. No new acceptance threshold is introduced. Region reporting is full-frame only, not segmentation.

| State | Required | Pixels delta>40 | RGB MAE |
|---|---|---:|---:|
| editor-known-leap | yes | 23.539280% | 25.584297 |
| confirmation-corrected | yes | 25.188585% | 24.649264 |
| confirmation-today | yes | 25.278537% | 24.771333 |
| under13-confirmation | yes | 25.115017% | 24.563095 |
| under13-guest-message | yes | 21.414605% | 21.902020 |
| home-happy-birthday | informational | 67.661892% | 63.908699 |

These raw numbers are retained despite the invalid comparison context. They are neither a fidelity pass nor a product-failure verdict.

## Token provenance and residuals

Expected coordinates/sizes and explicit depths/lock logic are **source-bounded**, read from Layouts `screens-account.js` age() lines316–370. Heading dimensions use `screens.js` lines28–37: width is text-measured (not numerically known here), not the actual fixed width. Native actual coordinates/sizes, available depths and disabled flags are **live observations** from `birthday-result.observations` on each screenshot's page load. The table preserves all nine actual observation states; the four without required mock-backed comparisons are supplemental/gaps, not extra approved anchors. Missing depth/default lock facts stay UNKNOWN; no renderer default is assumed. Numeric source-band comparisons are not live reference parity or invented parity passes.

Expected text/font/color facts from reference body `observed.draws` are shown separately with semantic mappings; mock chrome/identity draws are excluded. Actual text/font/color extraction is **EMPTY/tokenGap on every observed native part**. All actual paint properties remain **UNKNOWN**. “Fonts loaded” is not a native font/color measurement. The Home observation has zero parts, so it has no token parity rows. Save appears in reference draw history during confirmation but is absent from actual observed parts; this is not a visibility-parity claim.

Explicit residuals/gaps:

1. **Wrong reference framing:** published `/review/home-v2/?review=home-v2` has shared header/footer and shifts age body +150 design units: month screenshot Y324 versus actual Y216. Layouts owner81394790 confirms there is no current published standalone URL. `/review/menu-layouts/` is obsolete. No forced transform, alignment, mask or crop-away is used. Pixels alone do not demonstrate a product defect. Source age plates x800/y300,420,540/w260/h90 match the native observations.
2. Text chevrons versus native glyphs; existing accepted Cancel versus corner Back; fixed-width heading; larger friendly guest-message panel. These are disclosed residuals, not a new approval or structural verdict.
3. Dynamic background/hands and shared bars/body shift remain included in every raw metric.
4. Confirmation source disables all picker parts, including value display panels. Native value panels report disabled=false; all eight interactive arrows report disabled=true. The table keeps this literal flag difference. Display-panel flags alone do not demonstrate editable controls or overturn the parent's functional result.
5. Native paint facts are missing. Unknown-day/setup and invalid-date states lack complete current mock comparators; Home is informational. New rendered mock images and candidates have no aesthetic/golden approval.

## Validation and next executable step

`validation.json` records dimensions, six unique input/output pairs, JSON readability, byte/hash checks, actual candidate-link binding when present, token-gap checks and the owned-file inventory. No result JSON, raw profile, credential, token, actor identity payload or mock chrome draw payload is copied. Only the six explicitly requested reference PNGs (which retain the mock's rendered fixture content), derived image outputs, selected geometry/paint facts and safe file metadata are retained.

Parent integrates the candidate package and checks the six candidate bytes against `metrics.json`. For a valid fidelity comparison, the owning Layouts/Integration lane must arrange a separately authorized capture of the current mock at a **non-home-v2 standalone path**, at the same canonical host/viewport, and collect actual native paint facts on the same actual screenshot loads. No such current standalone reference is assigned or available in this task. Repeat the existing raw comparison only after those inputs exist; keep human approval pending. Follow-up `da54-7sc` records these observed input gaps; it grants no new capture or hardware authority. Do not rerun genuine actors merely to fill an artifact gap.
