# Cached bsgen Expert direction survey

**21 generated Expert charts counted; 17 exact-version original Expert pairs verified.** Four maps have no Standard Expert in public BeatSaver metadata: `10217`, `1021f`, `10586`, `106bf`. Their generated Expert charts are counted, but original counts and generation-era version matches remain unavailable. No ExpertPlus substitutions. Bead: `aerobeat-web-assembly-vsk63`.

Backend6364 selected the first 20 deterministic unique cached IDs plus `304ea`, from 4,334 cached rows / 4,332 maps. This is a nonrandom cache-ordered sample, not a population estimate. All selected recipes record bsgen 1.5.3, seed 42, stars 2–6. Each generated Expert was selected from its Standard Info entry, not guessed from its filename.

## All nine cut directions

Cells are **source-note count (percent)**, pooled by note count rather than averaged per song. Paired columns use the same 17 maps. The companion CSV contains per-map counts, percentages, hashes, version status and four explicit missing-original rows.

| Direction | All 21 generated (15,611 notes) | Paired 17 generated (13,205) | Matched 17 originals (15,065) |
|---|---:|---:|---:|
| Up (0) | 5,207 (33.35%) | 4,533 (34.33%) | 4,946 (32.83%) |
| Down (1) | 5,196 (33.28%) | 4,412 (33.41%) | 5,101 (33.86%) |
| Left (2) | 88 (0.56%) | 79 (0.60%) | 346 (2.30%) |
| Right (3) | 97 (0.62%) | 93 (0.70%) | 354 (2.35%) |
| Up-left (4) | 815 (5.22%) | 668 (5.06%) | 742 (4.93%) |
| Up-right (5) | 908 (5.82%) | 719 (5.44%) | 942 (6.25%) |
| Down-left (6) | 1,066 (6.83%) | 903 (6.84%) | 1,002 (6.65%) |
| Down-right (7) | 897 (5.75%) | 763 (5.78%) | 810 (5.38%) |
| Dot (8) | 1,337 (8.56%) | 1,035 (7.84%) | 822 (5.46%) |

304ea remains exactly **1,049 generated notes**: directions 0–8 = `402/405/0/0/58/53/62/54/15`; original Expert has 1,094 notes. Five generated charts have no pure horizontal notes (`1021f`, `103fb`, `10473`, `1059c`, `304ea`); others contain them. The sample does not support “bsgen never emits left/right.”

## Theoretical punch families — not emitted conversions

Every source color note is assigned once. Bombs, obstacles, arc tails and burst checkpoints are not extra color notes. **Existing guard selection, simultaneous-note merging, spacing, hand/repetition choices, feasibility and obstacle filtering are not represented. No converter or runtime was run.** Shipping Boxing uses ROW; “direction” below refers to the existing review-direction classifier.

| Sample / classifier | Straight | Hook | Uppercut |
|---|---:|---:|---:|
| All 21 generated / direction | 10,219 (65.46%) | 185 (1.19%) | 5,207 (33.35%) |
| All 21 generated / diagonals as hooks | 6,533 (41.85%) | 3,871 (24.80%) | 5,207 (33.35%) |
| All 21 generated / ROW | 3,493 (22.38%) | 8,424 (53.96%) | 3,694 (23.66%) |
| Paired 17 generated / direction | 8,500 (64.37%) | 172 (1.30%) | 4,533 (34.33%) |
| Paired 17 generated / diagonals as hooks | 5,447 (41.25%) | 3,225 (24.42%) | 4,533 (34.33%) |
| Paired 17 generated / ROW | 2,967 (22.47%) | 7,152 (54.16%) | 3,086 (23.37%) |
| Matched 17 originals / direction | 9,419 (62.52%) | 700 (4.65%) | 4,946 (32.83%) |
| Matched 17 originals / diagonals as hooks | 5,923 (39.32%) | 4,196 (27.85%) | 4,946 (32.83%) |
| Matched 17 originals / ROW | 3,437 (22.81%) | 9,243 (61.35%) | 2,385 (15.83%) |

Definitions inspected in SDK `abf9a1e`:

- **Direction:** 0 → uppercut; 2/3 → hook; all others → straight (`src/converter.js:695`).
- **Diagonals as hooks:** 0 remains uppercut; 2/3/**4/5/6/7** → hook; only 1/8 → straight. Up-diagonals are explicitly hooks, not uppercuts. This tally variant is not implemented product behavior.
- **ROW:** existing `parseBeatMapDifficulty` preserves bottom-left source cells. Exact SDK `topLeftRow(cell)` is `2 - clamp(floor(cell/4),0,2)` (`converter.js:705`); top-left row 0 → uppercut, 1 → straight, 2 → hook (`:695`). No guessed raw-Y classification or generated target-row balancing.

**Recommendation:** direction alone offers few hooks: 1.30% of paired generated notes versus 4.65% in their originals. All diagonals as hooks is a candidate for a separately approved existing-converter comparison: it raises generated theoretical hooks to 24.42%, nearer the originals' 27.85%, but leaves uppercuts at 34.33%. ROW produces a different mix (54.16% hooks / 23.37% uppercuts). These are design tradeoffs, not evidence of playability or of shares surviving actual conversion.

## Identity, acquisition and limits

- Generated chart-only export: `aerobeat-vendor-aws/.tmp/cached-expert-survey-20261203/export.json`, with `generated/MAPID/Info.dat`, DATs and `aerobeat-generation.json`. Owner extraction excluded audio/covers and invoked no generation/picks.
- Public metadata returned 200 for all 21 IDs, each listing one version. For all 17 eligible originals, downloaded ZIP SHA-256 **equals generation manifest `source.archiveSha256`**. All 17 pair versions are confirmed; zero digest mismatches. Original Info/Expert came from original ZIPs, never generated Info. Four metadata-absent originals remain uncounted and their generation-era version matches unresolved.
- Initial urllib ZIP GETs returned 403 for the 16 new eligible originals; errors remain in scratch. The existing SDK `BeatSaverTransport.getBytes` (also used by `acquireVersion`) returned 200 for each, one request and zero retries. It used its existing Accept header and credential-free transport, with no invented headers/hosts, proxy, authentication or challenge bypass. 304ea reused its existing local ZIP. Only Info/Expert entries were extracted; no audio decoding/extraction.
- 304ea original ZIP SHA-256: `36a2183ab3b978dc7e10054f9b655f893f881eceb8efbea57f52bf685be47a7a`; original BeatSaver version: `cdc4954fd328c760e246da7d43e26a6a22157978`. Generated Expert raw SHA-256: `a68834e8292208fa8938b01c22919dd762e7094f3fdb794db50368a2b2eedaa0`; normalized hash: `aefe82e261d8aa2eb5018dd3f772e18c2c9a96c913fb76d0c562127a9619ad2c`. Both match the guest package GET without a stars query. The initial unresolved-version statement was corrected after checking the original ZIP digest. Generation applies source lead once; this survey makes no timing edits.
- Only this report and CSV are committed. Raw inputs, downloaded archives and scripts remain ignored. No product edits, credentials, generation/pick requests, browsers or builds. Source-data evidence only; screenshot/build/installed acceptance is not applicable. C19 retains product/runner/build/publication ownership.

## Reproduce and checks

From `.vr-height-dec3`, scratch is ignored `.tmp/bsgen-direction-survey/`. Already-completed public acquisition commands: `node .tmp/bsgen-direction-survey/fetch-metadata.mjs`, `node .tmp/bsgen-direction-survey/probe-vendor.mjs` (100e6), `node .tmp/bsgen-direction-survey/download-sdk.mjs` (remaining15). Do not repeat network reads unnecessarily.

Offline commands: `python3 .tmp/bsgen-direction-survey/extract-only.py` (Info/Expert only) and `node .tmp/bsgen-direction-survey/analyze.mjs` (existing SDK parser, counts and CSV). Checks pass valid directions, note conservation, supplied 304ea reference, exact original archive-version matches, and CSV totals/percentages against parsed results. CSV has 42 rows: 21 generated, 17 available originals, four explicit absence rows with blank counts (not zeros). Each percentage uses its row's source-note count.
