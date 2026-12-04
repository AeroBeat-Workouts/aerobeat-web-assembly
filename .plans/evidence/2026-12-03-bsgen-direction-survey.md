# Cached bsgen Expert direction survey — partial actual dataset

**Result:** one generated map (304ea), one original Expert comparator, **one confirmed generation-to-original version match** (original ZIP SHA-256 equals the generation manifest's source archive hash). Intended cap: about 21 map pairs (20 cached maps plus 304ea). The available data supports the 304ea result below, not a corpus-wide conclusion. Bead: `aerobeat-web-assembly-vsk63`. Approved scope: C19's read-only Dec 3 data survey; no product/classifier changes. Documentation is this report and its companion CSV.

## Cut directions

Counts are normalized **source color notes**, not emitted Boxing events. Percent denominator is each chart's source-note total. Bombs, obstacles, arc tails and burst checkpoints are not extra color notes.

| Direction | Generated 304ea Expert (1,049) | Original Expert (1,094; version matched) |
|---|---:|---:|
| Up (0) | 402 (38.32%) | 267 (24.41%) |
| Down (1) | 405 (38.61%) | 350 (31.99%) |
| Left (2) | 0 (0.00%) | 18 (1.65%) |
| Right (3) | 0 (0.00%) | 20 (1.83%) |
| Up-left (4) | 58 (5.53%) | 123 (11.24%) |
| Up-right (5) | 53 (5.05%) | 116 (10.60%) |
| Down-left (6) | 62 (5.91%) | 82 (7.50%) |
| Down-right (7) | 54 (5.15%) | 85 (7.77%) |
| Dot (8) | 15 (1.43%) | 33 (3.02%) |

## Theoretical per-source-note punch families

Every note is assigned exactly once. **These are not actual emitted conversions or runtime results.** Existing guards, simultaneous-note merging, spacing, feasibility/obstacle filtering, hand selection and replacement rules are deliberately not represented. No converter was run for this survey.

| Classifier | Generated straight / hook / uppercut | Original straight / hook / uppercut |
|---|---:|---:|
| Current direction | 647 / 0 / 402 | 789 / 38 / 267 |
| All diagonals as hooks | 420 / 227 / 402 | 383 / 444 / 267 |
| Existing ROW | 190 / 572 / 287 | 342 / 610 / 142 |

Definitions, inspected in SDK `abf9a1e`:

- **Current direction:** 0 → uppercut; 2/3 → hook; 1/4/5/6/7/8 → straight (`src/converter.js:695`). This is the review direction classifier, not a claim that shipping imports use it: shipping Boxing uses ROW.
- **All diagonals as hooks variant:** 0 remains uppercut; 2/3/**4/5/6/7** → hook; only 1/8 → straight. In particular, up-diagonals are hooks, not uppercuts. This is a tally definition, not implemented product behavior.
- **ROW:** parse with existing `parseBeatMapDifficulty`; normalized `cell` retains bottom-left source coordinates. Exact SDK `topLeftRow(cell)` is `2 - clamp(floor(cell/4),0,2)` (`converter.js:705`). Top-left row 0 → uppercut, 1 → straight, 2 → hook (`:695`). Generated top/middle/bottom counts are 287/190/572; original 142/342/610. No guessed raw-Y classification or target-row balancing is used.

**Recommendation:** 304ea's lack of pure horizontal arrows explains why its direction-only tally has no hooks. Assigning all diagonals to hooks would create 227 theoretical hooks (21.64%) without reducing its 402 uppercuts (38.32%). ROW yields 572 theoretical hooks (54.53%) and 287 uppercuts (27.36%). Do not choose a shipping classifier from this one chart: obtain the approved cached sample and matched original versions, then compare actual existing-converter output separately if authorized.

## Identity and missing data

- Guest cache GET returned HTTP 200 on Dec 3 at 20:42 ET, with gzip JSON, without authentication or a stars query. The response is a converted package, not raw source arrows. It exposes `rawChartsKey = raw/208a02f3bdf63c383a0efbd9339699a3594277183d24961198abf0adddb2754a.zip`; no object-store URL or access was inferred from that pointer.
- Existing raw generated input: `design/boxing-comparison/input/bsgen-304ea/ExpertStandard.dat`. SHA-256 `a68834e8292208fa8938b01c22919dd762e7094f3fdb794db50368a2b2eedaa0`; SDK normalized source hash `aefe82e261d8aa2eb5018dd3f772e18c2c9a96c913fb76d0c562127a9619ad2c`. Both equal the current guest package's Expert source metadata. Its generation manifest records the **original input archive** SHA-256 `36a2183ab3b978dc7e10054f9b655f893f881eceb8efbea57f52bf685be47a7a`; package sourceVersionHash is its first 40 hex characters, not a BeatSaver SHA-1. The first report incorrectly described this as a generated archive hash; backend6364 clarified its meaning and the local original ZIP independently matches it.
- Existing original archive: sibling `.vr-authoring-comparison-dec3/.tmp/comparison/304ea.zip`. Existing vendor `computeBeatSaverMapHash` verifies `cdc4954fd328c760e246da7d43e26a6a22157978`. Public BeatSaver map metadata lists that version and its Standard Expert. The ZIP SHA-256 also exactly equals `audioManifest.source.archiveSha256` in the returned generated package and local generation manifest. **This confirms the original version used for generation by archive identity**, even though the package does not directly store the original BeatSaver SHA-1. Backend6364 confirmed the raw inputs and original ZIP at 20:50 ET; source audio lead is 0.3 seconds, applied once by generation. This survey reads chart data only and makes no lead edits.
- No approved cached-map list/raw-input access for another ~20 maps was supplied during this quick pass. C19 was asked to relay backend owner6364's exact read-only access. No guessed endpoints, generation/pick requests, credentials, cache writes, browsers, audio decoding or builds were used. Further corpus collection remains pending that access.

## Reproduce and checks

Run from `.vr-height-dec3` (all downloads/scripts remain in ignored `.tmp/bsgen-direction-survey/`):

```sh
curl --fail-with-body --max-time 30 -sS -D .tmp/bsgen-direction-survey/304ea-package.headers https://api.aerobeat-workouts.com/v1/maps/beatsaver/304ea/package -o .tmp/bsgen-direction-survey/304ea-package.json
curl --fail-with-body --max-time 30 -sS https://api.beatsaver.com/maps/id/304ea -o .tmp/bsgen-direction-survey/304ea-beatsaver.json
node -e "const fs=require('fs'),z=require('zlib');fs.writeFileSync('.tmp/bsgen-direction-survey/304ea-package-decoded.json',z.gunzipSync(fs.readFileSync('.tmp/bsgen-direction-survey/304ea-package.json')))"
node .tmp/bsgen-direction-survey/count.mjs
```

Actual count command passed: raw/package hash equality, normalized source hash equality, original archive hash calculation, 1,049 generated notes, exact supplied nine-direction reference, valid directions 0–8, and conservation of notes under all three tally definitions. Data-only/source-level evidence; screenshot/build/installed acceptance is not applicable. Companion `2026-12-03-bsgen-direction-survey.csv` stores both actual charts, explicit version status, direction counts/percentages and theoretical family counts. No product source or other documentation changed. Push is withheld pending C19's conflict confirmation.
