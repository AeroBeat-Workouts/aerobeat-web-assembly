# AeroBeat musical detection, Mixed Mode and directional lanes

**Date:** 2026-12-03
**Revision:** 5 — published cue candidate, verified transport pickup, approved upper-body knee phases
**Status:** V3 is public-browser verified; Derrick's design decision and assembled feature acceptance remain pending (0/6). Non-UI coordinatorf5eec26, Backend2 packaging62e9561+52ec2fec and transport authoring261303a/content6a33554 are source-ready, not installed gameplay.
**Active owners:** Combined Mixed/typed-knee SDK0ee1fc28ee287647ee317ade21bcb441986c34fd is pushed/clean; full check+unit chain PASS, including37 hand/Mixed regressions. Parent actual loaded-v2 boundary PASS6 normal/VR hand profiles plus one joint Mixed/normal/knee/score/seek case. No calibration/device/fresh-music claim; feature0/6. C4-approved vzbl.1.2 source slice is complete; C19/467 received the pin for AFTER0.1.3. C19 owns assembled Start/calibration/render lifecycle;06 modifiers;467 menu/frame. Generator aqda6 stays6364's queue after cost-proof/IAM, initial duration tuning C19. Saved playable v2 fixture7eb641e6 now includes retained genuine29s music; its notes/analysis remain synthetic. C19 has the bytes for normal browser QA. Current0.1.3 and human cue-design holds remain unchanged.
**Owner:** Task Lead session-71ffe928-8498-46be-9215-f39fd4eb9f07
**Coordinator:** pico / session-43415b9f-d800-4133-977e-393b093a76a8
**Beads:** aerobeat-web-assembly-vzbl (feature),87nja (analyzer),dtsy4 (variant planner); claimed
**Current decision:** Proper backend audio analysis feeds deterministic baked plans shared by Mixed, VR lanes and VR knees. No per-athlete runtime detection.
**Next acceptance check:** Existing owners integrate actual v2 generation, C19's resolved_content_event v3/normal knee_drop_upper_body_v1 scoring and06f3 modifiers, then menu/frame and real-equipment journeys after0.1.3. Source knee/export checks are complete; exact pins/order are in authoring .plans/2026-12-04-musical-knee-phases.md. Canonical actions are knee_drop_left/right, calibrated_upper_reach endpoints and explicit hands/full absolute phases; no old leg-knee remap or invented authoredBeat. The final HTTP browser check ran AFTER the reserved01:00–20 replay and passed at01:20; no browser/server remains. Cue design review remains for the morning before runtime cue UI. Retained304ea still only proves5bindings and0safe cuts under TEST policy, not real switching. Musical review, assembled journeys and physical acceptance remain pending; no rollout approval is inferred.
**Dependencies:** Backend2e5a42381 delivered original audio export and v1 generator/schema packaging62e9561+52ec2fec. C4 routed the new annotation-v2 knee generator hook to bsgen6364dc40 at01:32, with initial phase-duration config/tuning from C19; aqda6 is queued after separate cost-proof work. C19 owns normal content/resolved-action/judgement/scoring;06f3 modifiers;4672642e menu selection. C4 owns design decisions and hardware allocation. Singleton knee profiles alone do not change global input anchors; only global One-hand does. Its existing whole-demand retention must cover the combined normal+knee stream, because source planning does not rewrite normal notes.

## Approved direction and input policy

- Mixed Mode is Pro and must work on webcam AND VR.
- Directional modes are Pro and **VR only**. Neither 90° nor 360° appears anywhere in webcam controls. Do not build virtual webcam turning or imply webcam can measure an athlete facing away.
- Twelve clock positions are 30° apart: twelve is forward, three right, six behind, nine left.
- Product option **90°** means the clock range **10 → 11 → 12 → 1 → 2**, centred on twelve, exactly as Derrick selected. The literal clock endpoints are authoritative (geometrically −60° through +60°); do not substitute ±45° or the superseded asymmetric range to make the label arithmetic fit.
- **360°** uses all twelve positions and moves one adjacent 30° step per cue. Physical comfort/clearance and cable handling require Quest review; no physical acceptance is inferred from IWER.
- VR keeps one theme world/XR reference space. Notes approach from scheduled headings; do not force-turn the headset camera or rotate scenery. Equipment preview/morph never changes judged geometry between modes.

These decisions supersede the earlier both-input directional proposal. They do not change the current0.1.3 pickup, stable release, entitlement enforcement or other official modes.

## Audio-analysis slice comes first

Chart gaps alone are NOT musical detection and are not an acceptable first implementation of Mixed. No phrase-only fallback is presented as proper section/drop analysis. Existing athlete-score “sections” are performance buckets, not musical sections.

Run the shared analyzer at generation time over the song's actual decoded audio. Reuse the generator's existing log-mel/tempo inputs where suitable. Derive an energy envelope, positive spectral/energy change (onsets), low-frequency build/release evidence, and sustained feature changes for section boundaries. Rank drops from a preceding build or quieter section followed by a sustained energy/onset increase; a single loud transient must not by itself become a drop. Beat alignment and chart gaps refine usable placements AFTER audio detection; they cannot manufacture musical evidence.

Keep the first implementation understandable: numerical signal processing and deterministic thresholds/smoothing, using existing licensed dependencies/features. Do not add model training, remote inference, browser audio feature extraction or a second detector. Record the exact algorithm/version and parameters with the generated result. Same source audio and analysis version produce the same ordered records, independent of athlete, input device, browser cadence or performance rating.

Silence, constant-energy and insufficient-evidence songs may yield no useful transition/drop. They remain playable in their existing mode; do not force a switch or label fixed bars as detected drops. Missing old annotations require explicit regeneration/unsupported capability, not runtime guessing. Do not rewrite existing stored songs or deploy a backend migration under this design task.

### Proposed shared export (contract pending owners)

One song-level analysis record holds version, song timing identity, ordered section boundaries, normalized energy summaries and drop candidates. Each boundary/drop has a stable identity, audio time, canonical beat location when representable, strength/confidence and its audio-derived reason. Do not persist PCM, large spectral matrices or per-athlete decisions in chart metadata.

Generation then bakes consumer-specific events linked to those source candidates:

1. **Mixed:** mode segments with a safe cut and cue time, selected from detected musical changes.
2. **VR directions:** heading/cue events for each requested clock-range variant.
3. **VR knees:** drop-associated knee opportunities/placements with the VR owner's minimum preparation lead, exclusions and density rules.

VR owner agreed this shared-record/separate-consumer split. His knee requirements are original-audio drop time AND authored beat, confidence, and explicit mapping through bsgen's lead-in to chart time. Future baked knees need stable ID, two-hand requirement, preparation/grab start, descent start and arrival near the drop. Minimum lead is real preparation duration, not a tempo-independent beat count. Reserve the whole activity/recovery interval against punches, guards, lane changes and Mixed switches; only place knees inside Boxing segments. Exact durations, bands, one-handed/seated policy and gesture rules remain in his later knee plan (after Infinite), not guessed here. He intends existing hand inputs/reachable torso bands, not new knee/body tracking; his consumer input policy remains owned there.

Agree actual field names, package schema/version and owning generator hook with bsgen before coding. Do not add unrecognized fields to strict authored packages or independently relax validators. Timing uses the existing canonical tempo/stop mapping rather than constant-BPM arithmetic. Safe generation must accommodate preparation time and actual chart events while preserving source musical placement; if it cannot, skip that candidate.

Baked content is identical for every athlete for the same variant. Runtime reads it; it does not detect new musical boundaries, change headings based on rating, or insert knees dynamically. Existing difficulty selection can still choose an authored variant, but may not produce athlete-specific transition schedules. Agree cross-difficulty alignment with bsgen so an adaptive switch cannot move an announced transition.

## Consumers, only after detector validation

**Mixed:** Start in Flow, then alternate real Flow/Boxing segments at baked musical transitions. Both real converted charts must exist. Preserve old event truth and exactly-once judgements; do not relabel one mode's notes as another's. Delay/omit an unsafe candidate during generation rather than deleting notes or switching over active spans/late judgements. Preview the incoming equipment early enough; judged equipment always uses the exact active mode. No blended collision shape.

**Directional lanes:** Bind target rendering and measured XR equipment to the same lane-local transform without rewriting calibration or rotating the world. Clear incompatible sweep history at an actual heading change, not already-earned outcomes. Read the baked heading schedule and cues directly.

**Knees:** VR Lead owns knee content/rules and physical review. This lane supplies the shared analysis and agreed annotation handoff, not a competing knee converter or new knee scoring rules.

**Scoring/lifecycle:** One coordinator and audio clock. The existing same-mode `applyLiveChartSwap` is not cross-mode support; add an explicitly agreed operation rather than silently weakening its rules. Preserve mode-specific partitions and run-locked equipment/settings. Aggregate workout presentation without counting a complete song twice. Coordinate athlete-rating handling separately. Mixed, adaptive difficulty and headings cannot race separate pending swaps or replace visible notes. Pause freezes the audio-timeline schedule; restart resets it; seek reconstructs the authored segment and clears incompatible motion history; tracking-loss safety stays unchanged.

## Execution and ownership

1. **Plan revision (complete), vzbl — this Lead.** Recorded16:32 decisions, revised native acceptance and sent Coordinator a short summary. Previous virtual-webcam and phrase-only designs are retired.
2. **Pure analyzer and service export (source-ready).** Analyzer261aef3 pushed, Spark11/11 tests and real MP3 diagnostic passed. Backend2f89d2bc exports `audioManifest.musicalAnalysis`; source/API pins handed to6364. Actual CPU original304ea analysis→real intake/converter/store/cache passed using matching historical generated-chart replay. Not new inference or live API acceptance.
3. **Detector/variant validation (partial).** Independently checked284timing points, each chart=source+0.3 once,12sections/4drops and5difficulties in genuine exported artifacts. Beat fields remain null until canonical authored timing is applied. Source controls cover silence/steady/transient negatives. Musical listening review and consumer-specific baking/shared-use acceptance remain pending; native shared-detector row has partial local-built evidence but no pass.
4. **Pure variant planner (source-ready), generation/runtime integration (next).** Bead dtsy4, authoring bfb6fef pushed `review/musical-variant-planner`, isolated based500752 at `/home/derrick/.dsh/projects/aerobeat/.mixed-variant-planner`; subplan `.plans/2026-12-03-musical-variant-planner.md`. Worker12e7e71d result collected; parent reviewed/fixed coincident section/drop double-switch with regression. Focused assertions and source checks pass. Full old unit chain stops at missing pre-existing54510ZIP; remaining4scripts run separately/pass. Actual304ea metadata/common timing/12,585full-span reservations under explicit test-only policy yield0safe transitions for all3variants: correct omission, NOT working Mixed/turning. API `bakeMusicalVariantPlan` exported root/subpath, no converter/strict package mutation.6364 received source/API for generation/schema hook and production policy. C19 asked stable runtime base/seam; menu stays467-owned. Derrick19:05/19:10 superseded v1: a genuine 3D world-space cue behind the notes' peak spawn distance, Aqua=LARGE CIRCLE, NO TEXT, crossed-sabers↔gloves morph. Lane arrows point toward the new lane and move toward it/back repeatedly while visible. Stance uses proposed icon language, not an invented runtime schedule. Proposal2 `.plans/mockups/transition-cue-v2.html` is actual procedural WebGL, with10browser captures (morph frames, moving-arrow positions, stance and Winter/NewYearshape proposals). Zero page/console errors; live arrow motion checked. No image textures or humans/animals; theme-input colours only;96MiBbudget. Not the production renderer or VR acceptance. Human approval stays pending. Publisher6364 replaces v1 at the SAME review prefix; no secondserver. C19 confirms no stance trigger/state exists, so stance remains a manual illustration.
   **Shared directional frame (source-ready), e41r8.** C19 supplied stable built gameplay49c1c242f9250cfb2c4052e8bde8eecf849e1620 and renderer445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba; Infinite QA remains pending. He reserves Boxing/session-coordinator and existing assembly projection/equipment files and requests an exact proposed hook before shared edits. New pure modules are unreserved. Worker6a04916e result collected; parent reviewed, exported and validated the additive frame in `/home/derrick/.dsh/projects/aerobeat/.mixed-direction-frame`, base5b6e536, subplan `.plans/2026-12-03-directional-frame.md`. Contracts c5c1112 pushed `review/directional-frame`; focused12heading/pose/capsule assertions, existingcontractschecks and focusedTypeScript pass. Canonical equipment quaternion math preserves relativeY/calibration/identities. Exact API handed toC19; no actual render/input wiring yet. No forced headset/world rotation, shared seam edits or integrated-rendering claims. C4 retains cross-mode semantics/UI approval.
5. **Product acceptance (pending).** Actual webcam Mixed + IWER Mixed/directions, public review journeys, candidate goldens and Quest2-emulated performance. Test directional controls ABSENT on webcam, not disabled. VR knees keep their own owning acceptance lane.
6. **Documentation/handoff (pending).** Update affected generator/SDK/assembly READMEs, plan/Beads, exact pins/results/limits; commit and push owned changes. No release closure before required live acceptance.

## Acceptance and evidence

Native tracker owner: session-71ffe928-8498-46be-9215-f39fd4eb9f07. Revision2 row keys: shared-detector, mixed-webcam, mixed-vr, ninety-vr, full-circle-vr, webcam-direction-options-absent. Remove the two superseded webcam-direction-playing rows with scope-change reason: Derrick16:32 explicitly made directional modes VR-only. Product evidence is pending. No current source/build/public acceptance is claimed.

The shared-detector row requires real generator built-pipeline results, not just numeric unit fixtures. Check determinism, actual section/energy/drop outputs, silence/constant/transient negatives, audio/timing offsets and tempo handling, minimum preparation leads, no-safe-placement omission, stable annotation alignment across variants and unchanged legacy output when unselected. Screenshots N/A for numerical analysis; retain actual reports/test output and listening/review findings. Knee placement correctness remains VR-owned, with a contract smoke check in this lane.

Product E2E extends the existing runner: real selection/import/start, Flow→Boxing→Flow with correct equipment/scoring/results on webcam and IWER, all allowed90 headings and360 wrap, pause/resume/restart/seek/tracking loss and a two-song playlist boundary. Read genuine baked content, not injected schedules. Public journeys exercise real network dependencies. Fake camera/IWER evidence is explicitly synthetic, not physical comfort proof.

Visual anchors: pre-change cue, first Boxing state, return to Flow,90 edge headings,360 wrap, webcam menu without direction options. Actual screenshots and existing5% diffs against pinned candidates/accepted goldens remain required; first captures are candidates for Derrick. There is no approved new cue/morph mockup yet; agree visible design before implementing. Existing menu fidelity stays with its owner.

Retain existing source/build/release gates, one-world rule, strict input safety/freshness and measured collision geometry, current Quest2/performance and paired-load checks. No new proof framework, security layer, gate bypass, silent golden repin or deployment authority.

## References and source boundaries

- Coordinator43415 message16:32 on2026-12-03: authoritative revised clock/input/audio-first decisions.
- `.plans/2026-12-03-safe-harbor-execution.md`: broader product policy; this plan records the explicit directional exception.
- `.plans/2026-11-30-aerobeat-verification-standard.md` and `.plans/2026-12-01-release-process.md`: real public E2E, goldens and releases.
- `src/athlete-adaptive.js`: existing performance buckets/lead protection, NOT musical detection.
- Sibling `aerobeat-web-contracts/src/authored-timing.js`: canonical tempo/stop mapping.
- Sibling `aerobeat-web-gameplay/src/chart-seam.js`: existing event-gap/span rules; constant-BPM mapping and single-mode classification need deliberate extension.
- `gambit-bsgen/bsgen/lights.py`, `scripts/generate.py`: existing generation-time log-mel inputs; owning source/worktree to be confirmed by6364.

## Checkpoints

The canonical assembly tree was dirty/diverged; no unrelated files were staged/reset/edited. Coordinator approved isolated plan-only worktree `/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan`, from ced28ea8, pushed as `review/mixed-direction-plan`. Initial draftc44582ef, source-owner checkpoint827457a9. No code/build/browser was changed.

Read-only child989ccc9f-0a57-426a-b530-e55ce7b5eee3 finished/collected: canonical timing and seams reusable; no exported musical analysis; current live-swap contracts prohibit cross-mode; webcam has no measured room heading; XR input/render transforms must agree. No files changed/tests run.

Menu owner467 retains `src/integration/round5-*.js`, menu app/view/actions and native Options. Historical clean product basea232899ed520419582ee8c0809f5ce3fa363a48c; obtain the THEN-current consumed base before runtime work, not the old dirty main or pre-native-menu QA. Keep fixed-before-adaptive precedence and current disabled Seated/One-handed controls. Notify owner of VR-only direction controls; do not change current0.1.3.

VR owner retains conversion/runtime/knees, `session-coordinator`, shared height setter, assembly index/visual-runtime/frame-effects overlap. His private Infinite Expert source-built gameplay49c1c242 / assemblyb8218c9f/061979d4 is NOT a shipping base. Approved authoring pin8f345677/content8401eca at the first checkpoint; refresh consumed pins before implementation. Preserve pending-next-song generation/cancellation and fixed-before-adaptive behavior.

Goal goal-3f46fad9-a325-45d9-998f-438f2b875f21 remains active, maximum safe integer rounds.16:32 resolved the previous design questions. At16:45 Coordinator explicitly approved executing the pure analyzer/tests immediately in an isolated gambit-bsgen worktree, with Python on a Spark, no numpy installation on Pico. bsgen retains pipeline hookup. Isolated generator base227f711, worktree `/home/derrick/.dsh/projects/aerobeat/.mixed-audio-analyzer`, implementation Bead aerobeat-web-assembly-87nja claimed in assembly ledger because generator has no BeadsDB. Generator plan `.plans/2026-12-03-shared-musical-analysis.md`. Ordinary coder4c84b2e6-e183-4f84-870f-c9696c2c9dd8 owns additive analyzer/tests only and is launch-verified; parent owns docs, review and actual Spark testing. Spark Center granted spark-b17:00–17:30ET cores8–9/4GiB/CPU-only; native claim required, no workload before17:00. Existing read-only interpreter `/home/derrick/aerobeat-worker/.venv/bin/python` has numpy/scipy/soundfile; no environment mutation. Stop/check owned processes/release by17:30. Hourly timer remains armed. No consumer implementation or browser.

At17:03, returned claim e48d7eecd07a416f9621332db189ee38 early after verifying no exact owned analyzer Python processes remained. Center received completion. Interpreter/env untouched. Pure analyzer source261aef3 is pushed/clean; NumPy2.5.5/Python3.12.3 ran11tests in0.135s, all passed. Real soundfile0.14MP3 diagnostic decoded263.4304s stereo48kHz; original mono analysis twice byte-identical,15sections/4candidate drops at48/112/176/208s,0.1828s first run/33671JSONbytes. Musical accuracy is NOT human-reviewed; beat map absent so beat fields null. Private fixture/output retained in owned remote directory and local ignored testdata; raw audio not committed. bsgen received exact source/API/results for hookup. Overall acceptance remains0/6 pending, not a module-test-derived pass.

At17:05 bsgen6364 confirmed clean base227f711 and original-PCM contract. He owns service `src/pipeline/generate.js` hookup: original `audioPath` in `runClaimed` before `compute.run`; manifest/`stripSong` export after `parseAudioEdits`; alignment uses `manifest.edits.leadSeconds` exactly once (never pad twice). Cache identity/export remain his exclusive ownership. Reuse of adapter log-mel is not established and must not be claimed. At17:13 he routed hookup/export to Coordinator-assigned Backend Lead2 `session-e5a42381-4b4d-4ec5-acb8-1ba73ec55cdb`;6364 retains deploy/live AWS and IAM work. Sent new owner exact261aef3 source/API/actual test results and requested consumed pin, true generator→export proof with nonzero lead and versioned cache response. Analyzer is ready; wait for Backend2's consumed source and actual generator→baked-output proof before consumers, without taking over that source or claiming module tests satisfy pipeline acceptance.

## Verified combined source — Dec4 03:20 ET

Final gameplay0ee1fc28ee287647ee317ade21bcb441986c34fd is pushed clean at review/mixed-knee-coordinator. Runtime3e249fd is a true merge of0456578 and C19a75caa5. Source code is unchanged by the final test/documentation follow-up. Exact pinned content543b035, contracts5b6e536, hash60de87b and authoring1af797f remain in owned isolated copies.

Parent actual public conversion produced genuine normal/VR charts, then baked safe cues against all bound charts, exported/loaded AEROPKG1 v2 and used the normal composer/helper/scorer. Six hand-profile/ruleset cases passed:77 full activity intervals,19 ordinary retained each, cue3317ms, one hit/distinct identity/no duplicate or mutation. A joint Mixed case also passed:17 intervals, exact10s cut, inactive Flow-period knee unjudged, one23.317s Boxing knee and four ordinary hits, with clean bidirectional seeks. All input/audio/analysis/trails/equipment are synthetic; physical calibration and fresh generation are not proved.

`npm run check` and the complete `npm run test:unit` now PASS, including37 hand/Mixed tests. The previously failing old-leg fixture now asserts the approved rejection contract across three rulesets, retaining settings validation and actual body-grid checks. Its existing gate remains registered; the37 positives are now in the same normal chain. No forbidden leg behavior restored.

C4/C19/467 received the combined pin for AFTER0.1.3. Original parent .1/feature remain open; no release/UI/foreign-tree edit. Retain scratch scripts and QA trees while integration uses them. Next owned action is a changed generation, assembled/frame/equipment or cue-decision handback.

## Playable fixture supplied — Dec4 04:03 ET

C19 needed actual playable bytes for the normal Start/calibration/IWER regression. Reused the existing ignored19-event public exporter and retained304ea audio; no new framework. Final private artifact: `/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/loaded-knee-retained304ea-playable.aeropkg`, packageHash7eb641e61c5bc728eb99e568f06e50bd933548bdc2ac776954a757ce220bd932. Audio is a real29.000s clip,429500bytes, at `.tmp/loaded-knee-retained304ea-29s.ogg`. A first28s trim probed27.990204s; the uniquely named29s version keeps the final28s chart event inside playback. Prefer this final artifact, not the earlier generic loaded-knee-playable file.

Actual public conversion/export/binary-v2/frozen getter/normal composer/SDK0ee PASS6/6 with these audio bytes, exit0. Normal/VR charts retain19 ordinary notes; all3 profiles retain their safe3317ms cue and original explicit durations. Export automatically binds final audio/package bytes. The chart events and analysis are synthetic and NOT musically matched to the recording. FFprobe and Node boundaries passed; actual assembled browser decoding, calibration, physical/device and acoustic acceptance remain C19's work, not claimed here. C4/C19 received this concrete ready-for-QA handoff.

03:56 dependency read: generator aqda6 stillOPEN/unimplemented, queued after recording cost; human-only IAM9i5rc stillOPEN. No policy, role, paid action or ordering bypass. Feature remains0/6; current0.1.3 freeze unchanged.

```text
Problem: three incorrect assumptions in temporary boundary fixtures
Observed symptom: absent VR variant; undefined flat ordinary type; shared hits3 rather than knee-only1
Root cause: valid legacy package lacks VR; ordinary v3 retains authoredBeat; normal partition includes ordinary scores
Evidence: loaded rulesets; content-runtime.js:672–675; exact ordinary/knee judgement IDs
Failed approaches: original legacy input, flat-type discriminator and coarse-clock knee-only counter; no production patches
Corrective action: actual public conversion; actual cue-ID membership;50ms evidence and full normal score accounting
Verification test:6 normal/VR profile cases plus joint Mixed with4 ordinary hits and exactly1 knee, all PASS on runtime3e249fd
Related files/components: ignored .tmp/validate-loaded-knee-consumer.mjs and validate-loaded-mixed-knee.mjs; no field adapter or authored-beat rewrite
Remaining uncertainty: none for these source-fixture issues; original assembled feature acceptance stays0/6
```
