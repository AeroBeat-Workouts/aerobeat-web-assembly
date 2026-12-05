# Proposal: music-led straight-punch heights

Status: **APPROVED by C4 at19:39ET, queued AFTER knee QA.** Derrick's change supersedes the rare-accent limit below: make height changes frequent at energy/section shifts and local intensity rises, cap consecutive same-height straights, and retain the existing ±.40 envelope/reach/row-family/timing/safety. He will judge in play. No height code changed yet. Original proposal receipt b34e52c4-3cd1-4972-8bb8-66386ec41509. Owner: C19, reporting to C4. Bead: `aerobeat-web-assembly-4x3av`; original Flow dependency `aerobeat-web-assembly-cj4yw.8` is closed.

## Recommendation and decision

Follow Derrick's December 4, 18:30 ET direction: use the **existing exported song analysis**, not a repeating beat-grid pattern. Combine acoustic section/energy changes with nearby measured energy to make occasional low/high straight calls among middle-height straights. Reuse the same analysis that already feeds knee and other musical-cue planning. No new digital signal processing (DSP), analysis run, paid API or regenerated chart is needed for this proposal.

C4/Derrick's remaining choice is whether to approve this conservative energy-led rule for a bounded implementation/design look, or adjust how often it accents. This is not implementation approval. The previous grid recommendation is withdrawn; pitch is not proposed.

## What actually exists

- The CPU analyzer exports `bsgen.musical-analysis`, schemaVersion 1, algorithmVersion `1.0.0`. `energy.bins[]` has `start`/`end` timing, `rmsRelative` and `peakRelative`, normalized relative to the song's peak root-mean-square (RMS) energy. These are coarse local energy summaries, not per-note attack strengths.
- `sections[]` has `id`, `start`, `end`, `strength`, `confidence`, `reasons`. Reasons can identify sustained RMS increase/decrease or spectral-band change. A spectral change alone does not mean higher energy. `drops[]` has `id`, timing, `strength`, `confidence`, `reasons`. Scores are heuristics, not calibrated probabilities; sections are not verse/chorus labels.
- Timing carries `sourceSeconds`, `chartSeconds`, `beat`. The service exports this at `audioManifest.musicalAnalysis` in raw and converted output, adding the manifest's audio lead exactly once. Service-exported beats remain null; compare existing chart time in seconds, not guessed bars or meter.
- Actual retained **15e09** data was checked: 212.91 seconds, 128 energy bins, 20 sections, 3 drops (44, 101.5, 184.5 chart-seconds), zero lead, null beats. Its original analysis equals the exported manifest analysis. Recursively counting timing objects gives **299 points**, not 284. The older 304ea integration note reports 284; that is a different song. No `analysisPoints` array exists in the checked 15e09 schema.
- There is no exported melodic pitch/contour, per-note intensity/onset series, semantic phrase label or per-bin confidence. Internal band/onset calculations are not additional exported fields. Derive local comparisons only from the available energy bins.

## Simple deterministic proposed rule

1. Preserve the existing row-based **family selection** first: straight stays straight; hooks and uppercuts are unchanged. Height is a separate straight-placement decision, never a reinterpretation of the source row.
2. Middle is the default. Look up the energy bin and acoustic section at each existing straight's chart time. Use song-relative lower/upper energy thirds as simple low/high bands; compare neighboring bins to distinguish a local fall/rise from a steady plateau. These bands are proposed policy derived from `rmsRelative`, not analyzer fields.
3. Nominate at most one existing straight per energy bin: high on a local rise into the upper band, low on a local fall into the lower band. A sustained energy section change or drop can nominate the first straight in its containing bin, but the measured energy direction must agree; a spectral-only boundary is not automatically high. Ties, flat energy and no eligible straight mean no accent. Never move a punch toward a detected change or queue a missed accent.
4. Return other straights to middle rather than holding an entire loud/quiet section at one height. This gives energy-linked local variation instead of long same-height runs or forced alternation. Constant audio may correctly produce no variation. Fix threshold/tie details once in the approved policy so identical inputs reproduce identical heights.
5. Apply low/middle/high only inside the existing ±0.40 world-unit envelope and calibrated reach. Require adjacent same-hand targets to be at most one tier apart, including the return to middle. If the accent or return is unsafe, retain the current safe middle placement; never introduce a direct low↔high jump or remove an existing demand to make room.

Preserve family choice, source rows/lineage, hand, lateral lane, timing, event ordering, speed behavior, spacing, obstacle checks, reach and current Seated/One-handed restrictions. An accent must pass the existing placement checks at the actual selected tier, not only the old middle position. Preserve scoring/contact rules and **draw = judge**: render and judge the same resolved height, not a visual offset. Missing analysis leaves ordinary safe middle straights; malformed inputs still follow existing rejection, not a bypass. ±0.40 WU is an approved constraint, not measured comfort acceptance.

## Integration gap and ownership

The artifact/export is available; analysis itself is not missing. However, the inspected ordinary browser conversion Worker has a closed manifest/options list with no musical-analysis input. Its converter's straight `spatialTarget` also fixes the final row despite balanced target-row selection. Do not claim the current BeatSaver/local import path already consumes these signals or that the knee planner already handles heights.

After C4's design choice, C19 should coordinate the **bsgen/API generator owner** (existing service musical-analysis/export hook; integration plan names API Lead6364 under Coordinator43415) and **content-authoring owner** (existing public musical planner/converter) to reuse the aligned manifest at the owned authoring boundary. Request the selected song's retained `audio-manifest.json`/converted bundle with matching source/audio and lead when a particular import has no annotation; do not synthesize fields, silently analyze it, regenerate it or activate a new default recipe. Legacy unannotated imports stay unchanged. Decide the smallest transport/placement change with those owners only after approval; no new sidecar/service is recommended here.

## Checked source pointers

Paths are absolute; line ranges describe the inspected files on December 4.

- Analyzer: `/home/derrick/.dsh/projects/aerobeat/.mixed-audio-analyzer/bsgen/musical_analysis.py` lines 41–109, 162–170, 215–228; checkout HEAD `261aef3ba8d1fe95ded771258b006e6e90090dcf`. Its README lines 57–81 describes the initial experimental analyzer, not the later service export.
- Export and alignment: `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/README.md` lines 215–243; `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/src/pipeline/musical-analysis.js` lines 12–53; `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/src/pipeline/generate.js` lines 94–99, 122–153.
- Existing consumer: `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/src/pipeline/musical-variants.js` lines 75–102 passes the same aligned analysis to the public knee/global planners. `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/aqda6-frozen/authoring/src/musical-variant-planner.js` lines 119–180 consumes drops for knees with full hand reservations; it does not consume energy bins for heights.
- Actual data: `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/tc8x4-positive-15e09/original-analysis.json`, `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/tc8x4-positive-15e09/audio-manifest.json`, `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/tc8x4-positive-15e09/summary.json`. Summary pins service `07bf9e9`, authoring `dcdc470`, analyzer `261aef3`; these are retained artifact pins, not a release claim.
- Integration status/owner: `/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.plans/archive/2026-12-04-knee-planner-generator-integration.md` lines 3–9, 18–26, 75–77 distinguishes source completion, actual 304ea data and deployment/physical holds.
- Conversion boundary: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content-authoring/README.md` lines 5–23; `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content-authoring/src/worker-protocol.js` lines 111–126; `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content-authoring/src/converter.js` lines 327–335, 598, 686–688. Family and placement must remain separate.

## Next acceptance and scope

Parent sends this revised proposal to C4 first. After approval only: authoring/generator owners choose the smallest boundary change, add deterministic energy/flat/missing-data and safety regressions, then exercise a normal built straight section for visible/judged agreement. Human comfort and musical quality remain actual checks, not claims from data inspection. Update affected owner docs with that implementation; no README edit is needed for this proposal-only pass.

This pass changes **only this plan**. No renderer/authoring implementation, browser, remote work, hardware claim, new analysis, regeneration, publication, commit or push. Validation is source/artifact inspection and proposal diff review, not product acceptance.
