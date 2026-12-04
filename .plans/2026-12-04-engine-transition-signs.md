# Approved transition signs in the real Mixed engine

## Approval and scope

Derrick approved mockup v6 through Coordinator C4 at11:51 ET on Dec4. He requested a private, Quest-playable engine review in the normal scene and all three existing themes. A real Mixed song must trigger BOXING for Flow→Boxing, FLOW for Boxing→Flow, TURN LEFT, TURN RIGHT and SWITCH STANCE at their authored cue points. Retain the approved SVG art, unboxed outlined labels, motion and timing. Do not add developer labels, controls or a separate demonstration scene.

At11:59 C4 resolved content: use an existing approved real BeatSaver map/audio with a HAND-AUTHORED review Mixed sidecar. This is not generator output or fresh musical-detector acceptance. Include all five events and finish forward at12 before song end. Add the small typed timed action `stance_switch` with a target stance to the existing owned planner/transport; it is Boxing-only. Queue generator support later, without waiting for bsgen. No paid generation is authorised.

Owner: Task Lead71, session-71ffe928-8498-46be-9215-f39fd4eb9f07. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8. Parent Bead: aerobeat-web-assembly-vzbl.10. Original six product rows remain owned by this session; hand-authored review evidence must not silently satisfy fresh-generation or physical-device requirements.

## Pinned starting point and ownership

- Normal assembly040828c537dfb7fe025bf6829f9075975149f39b.
- Renderer1f41ed848798b73c40ba1f8fe963b4cb9ffd87cd; treeaf6bbf38cc04d0cb71134106abc8a066f3590490.
- Content29466239508c0d3cf668fc7769921908a31e0cb8; tree2161e696cde98ceb4a387b94fb129fd352c53b0a.
- Gameplayb8c7cc712f869a14003d56923feacbba7e870f8f; treeccde9eadb6ece5f8a48101ff6f3db22be9b6fd8f.
- Authoring uses our existing strict sidecar/forward-finish source; verify its exact current base before implementation. Preserve supported versions and closed negative cases. A versioned stance extension is preferable to weakening an existing closed decoder.
- Create OWN isolated lanes `.mixed-engine-assembly`, `.mixed-engine-renderer`, `.mixed-engine-content`, `.mixed-engine-authoring` under the AeroBeat project. Do not edit C19's staged candidate or live lanes. Source owner workers claim separate children before code and checkpoint their lane plans.

C19's current Flow-knee case FAILED because native rendered knee objects were missing, despite GP binding working. C19 owns that read-only triage. This review does not claim all-mode knee acceptance or repair it incidentally; normal Mixed sign playback must not require knee modifiers.

## Parallel delivery

1. Renderer worker: port the approved component into the actual normal world renderer, including theme frame, supplied paths, motion and outlined labels. Reuse one texture; place the sign behind notes in the authoritative lane frame. Consume the real playback clock, not wall-clock demo timers. Expose the smallest normal renderer timeline/configuration hook needed by assembly; agree its data shape early. Hide when no authored event is active. Pause, seek, restart and disposal must behave normally. Never rotate the athlete's head or the world.
2. Planner/transport worker: add closed typed Boxing-only stance actions with neutral target-stance names, preserve source versions/negative gates and full note retention, then carry them through the real package loader/getter. Create the authored review sidecar against the genuine approved map once its source is identified. Use safe existing gaps; do not delete ordinary notes or fabricate detector results. Record manual authorship in the plan/artifact. Keep end-forward12 and avoid overlapping incompatible cue windows.
3. Parent: integrate source pins and actual sidecars into an isolated normal assembly; bind true SDK mode/heading changes and stance cues to the same song clock. Build and exercise the real normal menu→song→gameplay path. No replacement server for DSH and no unrelated game/menu feature work.
4. Parent actual QA: exercise all five events, full retention, geometry/scoring continuity, pause/seek/restart, actual VR visibility, all three themes and existing performance checks. Capture the fidelity artifact set below. Request C4's Spark claim/window with `[claim-request]` only when the build is ready; do not use Spark GPU beside another recipe without that window.
5. After actual QA, hand the private build to publisher6364. It adds one clearly labelled Quest-playable engine-review link to the existing transition-cue page. No stable0.1.3 promotion or unrelated public prefixes. Independently verify the served build and report its URL to C4. Update plans/Beads, commit/push each owning repo and verify remote pins.

## UI Fidelity

**Latest scope clarification from C4, Dec4:** use the game's real existing Frutiger Aero/Aqua theme only. Winter/NewYear were mockup sign variants, not confirmed engine environments. One real theme over the real playfield is sufficient for this review. Do not invent environments or theme UI. The two other palettes remain explicitly untested in engine. This overrides earlier three-theme acceptance wording below; approved artwork/timing and five required states are unchanged.

```yaml
ui_fidelity:
  design_truth:
    repo: /home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan
    files: [.plans/mockups/transition-cue-v6.html, .plans/mockups/assets/derrick-v4/]
    approved: 2026-12-04
    revision: 6
    commit: 8a155b34addeed0f83d73dd136da327bb2fb1fff
  viewports:
    desktop: {width: 1440, height: 1300}
  states:
    - {state: Flow-to-Boxing, tier: structural, mockup: {file: .plans/mockups/transition-cue-v6.html, anchor: 'state=boxing&frame=.12'}}
    - {state: Boxing-to-Flow, tier: structural, mockup: {file: .plans/mockups/transition-cue-v6.html, anchor: 'state=flow&frame=.8'}}
    - {state: Turn-left, tier: structural, mockup: {file: .plans/mockups/transition-cue-v6.html, anchor: 'state=left&frame=.5'}}
    - {state: Turn-right, tier: structural, mockup: {file: .plans/mockups/transition-cue-v6.html, anchor: 'state=right&frame=.5'}}
    - {state: Switch-stance, tier: structural, mockup: {file: .plans/mockups/transition-cue-v6.html, anchor: 'state=stance&frame=.25'}}
  real_app:
    build: Normal assembly040828c5 plus isolated reviewed source pins, built by existing assembly tooling; normal scene and themes, then private HTTPS review URL.
  human_gate: none
```

Structural tier preserves the component hierarchy, frame shapes, art and pose. Token checks retain exact label text, SVG geometry and hex colours; document structural length tolerance ±1px and rendered Arial fallback. Approved defaults: Flow/Boxing2400ms full sequences, arrow600ms out/back, stance1000ms one-way; Boxing attack96ms and return480ms. World placement must be safe and readable in the real playfield; changing the prototype background to the real theme is an expected declared delta, not permission to redesign the sign. No physical headset or performance pass is implied by approval of v6.

Coverage inventory: five named states are visual anchors; the other two themes and intermediate poses are rule-covered by the same real renderer and captured representative worst-case long labels. True event dispatch, modes, headings, pause/seek/restart and target stance are interaction-covered by actual playback. Physical Quest is an explicit gap until actually exercised. Required artifact set: actual screenshots, per-token parity table, comparison images plus metric and tolerance, and an explicit residual-delta list. Mask only documented changing playfield/background regions, not the sign. Existing project Playwright/native Canvas tools are sufficient; no new framework or generic proof layer.

## Current checkpoint —15:40 ET

**The real VR game now starts with the genuine song. The five-sign review is not yet accepted or published.** SDK7a8d3a92 fixed the approved timing-field and manual-route contract. Assembly0d5cbdfc pins that fix plus final authoring7bf1625/contentf52a674 and renderer1f0a9c2d. Its actual normal private build passes (1380modules/2.21s). Native Start plays the original212.91s audio, loads all five windows and correctly locks the selected authored run.

The next actual-game failure is at a paused seek across the first Flow→Boxing cut. Old Flow equipment is retained while the new frame expects Boxing. Strict renderer validation stops the frame and leaves the sign stale. Worker c67 owns the smallest native bridge/cache correction and regression. Keep strict validation and the unchanged genuine package. Detailed evidence and causal path are in `.plans/evidence/2026-12-04-engine-native-start.md`.

The paused native screenshot has the normal pause panel over the sign. Waiting several frames after resuming also misses short live cues on the software-rendered browser. Parent is changing capture to read the actual completed XR frame during normal play, not hiding UI, changing cue durations or advancing a fake clock. Exact-phase native ink and live readability remain separate evidence. The first real BOXING ink comparison and actual frame colour measurement are underway; they are not a five-state verdict.

Spark preparation is ready but has NOT run. Its own scripts are under `.mixed-engine-review-71/spark-signs-71/`. Static parsing and read-only dependency/port preflight pass. At GO it freezes the final build and uses only the assigned CPUs8–15, one aggregate8GiB/8-core user unit, per-thread checks and exact own-run cleanup. Layouts retains CPUs0–7. C4's standing claim remains5fd664b3ec02442d828cc42286932fff; no per-run claim release or Center GO.

**Resume point:** collect c67's bridge correction, pin/build once, rerun the same actual native five-cue/lifecycle driver with completed-frame live captures, finish sign token/diff/delta evidence, then run the prepared Spark wrapper and hand the verified private artifact to publisher6364. Original six stay open; fresh aqda6 is source-complete but its real304ea output has zero cuts/knees, a safe negative rather than positive musical proof. Acceptance tracker is owned by this session, current tuple0d5cbdfc/7bf1625/f52a674/1f0/7a8/V6; no engine state is verified.

### Prior checkpoint —14:55 ET (historical)

Maintenance is finished: C4 confirmed pico healthy at13:47:55 and lifted the hold. The actual normal70294ccc startup and genuine304ea Hard library→Flow1107→VRStart both PASS under existing IWER, with original261.305s audio,31 live renderer objects and zero page/console/HTTP errors or warnings. These are baseline proof, not five-sign or physical Quest proof.

**Genuine input is complete.** The first successful approved sparse candidate is Burn The House Down — AJR, mapperSanicStudios,92BPM, BeatSaver15e09/version83257b769e0a8e00f607a88438ed6e4f1ae83b18, original StandardEasy. All533events across normalBoxing132/kneeBoxing132/VRBoxing132/Flow137 and original9,421,539audio bytes are retained exactly. Final hand-authored package `.mixed-engine-authoring/.tmp/engine-review-15e09-easy/hand-authored-review.aeropkg` is9,765,817bytes/SHAea298468fd5faba22d223eff8144b6dac387e7001a9e409b9b0e6471a6d8ddd3. Durable manual input is `fixtures/hand-authored-engine-review-15e09-easy.json` in authoring7bf1625d65e0e8396894aacb64148f811228f94f. Final content docs checkpointf52a6743c6717064afa7eacae32ce9cdf5ded55c; both preserve timing source e0078d0/d76cd9c exactly.

Actual approved windows, in song milliseconds: BOXING134230.435–136630.435; right-front stance138260.870–139260.870; LEFT139617.391–140217.391; RIGHT165052.174–165652.174; FLOW167165.217–169565.217. The12→11→12 route returns before plan end207000ms and before the actual decoded original audio212910ms. Fullspawn1304.348+nativeMAX(180,1000)late and1200ms global recovery guards pass; no chart rewrite or event deletion. Binary export/import/store/byte-identical export/getter/reload passes. No more source research is needed.

**Actual private build7670c466 is pushed and built.** New private-only bootstrap uses existing normal binary import/library/settings/next-run API; the normal menu and Start are unchanged. Normal builds never load it. New private CLI copies the genuine package and injects only that bootstrap. README and two source pins updated. Relevant15runtime tests and all four source convention checks PASS, including the corrected required `// @ts-check` header. Actual normal Vite build:1380modules/1.87s, entry assets/index-BGlvZWz1.js, own15-repo stage. Preview remains managed on127.0.0.1:4187.

**Actual native QA found an integration defect; no five-state pass.** Genuine import/Flow137/five-window timeline all work. Existing Play in VR fails before XR/audio because SDK8212's closed mode plan rejects the newly approved `cueDurationMs`. Its old four-cut/right-route heading validator also cannot admit the approved manual two-cut left/return route. Exact structured error, source causal chain and smallest fix are recorded in `.plans/evidence/2026-12-04-engine-native-start.md`. Worker c67 owns the bounded SDK/bridge regression correction; preserve old detector routes, closed negatives and full selected-event safety. Parent then repins/builds and reruns the same actual normal-game five-cue/lifecycle driver, not a replacement fixture.

**Spark access is ready.** C4 relayed Derrick's standing AeroBeat allocation: spark-d claim5fd664b3ec02442d828cc42286932fff, this lane CPUs8–15; Layouts0–7. No Center GO or claim-request is needed for the rest of this session. Keep the existing cgroup limits and exact per-run cleanup. Run actual in-engine QA after the local fix, then publisher6364 adds only the clearly labelled private review link. Winter/NewYear and physical Quest remain untested. Original six requirements remain separate; live tracker still records no verified engine signs.

Exact next action: collect c67's committed minimal SDK fix, update parent assembly fingerprints (including final authoring/content docs pins in the same necessary rebuild), build the same genuine private package, and rerun native Start/all five cue anchors, lane/mode cuts, held-body calibration and pause/seek/restart. Use approved anchors boxing.12/flow.8/arrows.5/stance.25, accounting for stance's one-way cosine clock. Capture real screenshots, native ink comparisons, token parity and residual deltas before a fidelity verdict; then Spark and private HTTPS verification.

### Prior checkpoint —13:33 ET (historical)

Product source is ready and pushed: assembly70294ccc31d686183dae27a8cbb077505b3d6974 (including parent pin commit0cc7a2c6), renderer1f0a9c2d8d872c71546861fa8f0862756564bf9c, SDK8212b7481482b6bedff38808c765d18330a469bc, authoring76d2b3e1318c6e135d9fa2a56c0cbb17859579b5 and contentc82990d68cb12485a2a083d3d0a3fc57b6d90267. Source checks pass, including56 affected runtime cases. The sole lane hook is `frame.gameplayLaneFrame={pivot,yawDegrees}`; all gameplay and signs turn together, never camera/head/world. Earlier `transitionLaneFrame` and cueTheme options were removed. Native default late demand is at least1000ms, not the180ms hit-window value.

The real normal build has been attempted, not yet accepted. First build bash-161 failed because owned staging omitted the existing MediaPipe dependency scope. Actual staged-versus-canonical module-resolution probes confirmed the cause. Diagnosis is in `.plans/evidence/2026-12-04-engine-build.md`. Existing scope linked in owned staging only; corrected actual build bash-3 PASSED exit0 against latest assembly70294ccc:1380modules,1.35s. All normal fingerprint and asset gates remained intact. Only existing PlayCanvas worker_threads/chunk-size warnings remain. No browser/device/five-event pass yet.

Genuine304ea Hard was fully converted with unchanged original audio and2750events across its four profiles. Full Flow1107 plus normal Boxing475 has no1000ms safe gap; even hypothetical late0 gives at most1500ms, below a2400ms mode cue. A Boxing-only placement cannot prove actual two-variant Mixed. At13:19 C4 APPROVED choosing a genuinely sparse Easy/Normal real chart from the existing curated BeatSaver catalog, with original audio/natural gaps and no chart rewrite. Worker311 owns this next content step; record the chosen song/map key here. It also owns minimal explicit v3 per-plan timing: mode2400ms, turn600ms, stance1000ms, old v1/v2 unchanged. Do not encode600ms metadata for a2400ms animation or weaken full demand guards.

Next: finish actual normal build; obtain genuine five-event package; exercise normal binary import→persisted library→Start, actual modes/headings/gear/geometry/scoring and lifecycle, capture five-state fidelity on real Aqua, then request C4 Spark window. Publisher6364 adds a clearly labelled private engine link on the existing review page only after QA. Original six requirements remain separate. Live tracker owner/session and all11required keys are unchanged; latest revision244666. V6 public proof and21captures are committed/pushed53ee0e16; parent.9 is closed. No production/root promotion or paid generation.

### Service restart checkpoint —13:41 ET

C4 requested a checkpoint before the13:40–13:55 DSH service restart and no new long jobs until its confirmation. Actual build is complete. Local compiled preview reported127.0.0.1:4187 and was stopped (bash-5 collected, killed); no browser was launched. The temporary normal startup script `.tmp/normal-engine-boot-70294ccc.mjs` passes Node syntax check but has NOT run. Worker311's current turn was interrupted to prevent queued long work during restart; its only remaining tracked edit is its own `.plans/2026-12-04-engine-stance.md`, preserved on disk. Content is clean. Do not stage or discard that worker edit. All completed implementation pins above are already pushed.

Resume only after C4 confirms restart complete: restart owned preview using `../node_modules/.bin/vite preview --host 127.0.0.1 --port 4187 --strictPort` from staged assembly; run actual normal startup helper; resume311 with the latest approved sparse-chart/per-type timing instructions, ignoring superseded304ea/180ms questions. Keep this same goal and ownership.

### Earlier checkpoint —12:31 ET (superseded source pins below)

Parent.10 is claimed. Pre-code plan82756b51 is pushed. The isolated normal assembly starts atc060a4a8 (0408 plus this plan). V6 source/public QA is complete:8a155b34,30,764bytes, exact published bytes; all eight public/local world comparisons have0 changed pixels out of1,041,760 each. Parent.9 is complete; source/art history remains unchanged.

- Renderer60 owns `.mixed-engine-renderer`, source Bead aerobeat-web-renderer-sve. First coherent source05aa6922c8d1b17b9387b30a7dcee639f9ad3d1a/tree9c34c7fce1ddd2c8559a408c354a04399e411362 pushed review/mixed-engine-cues. Real renderer component, original assets and source checks pass; browser/GPU visibility is NOT yet proven. Early API `setTransitionCueTimeline(cues,{theme,durations})`, cues `{id,kind,startMs,endMs,targetStance}`; renderer neutral targets use underscores. Follow-up now adds the actual gameplay-lane transform required below, not just the sign transform.
- Runtime c67 owns `.mixed-engine-assembly` actual code and optional OWN `.mixed-engine-gameplay` fromb8; Bead vzbl.10.1 claimed. No Mixed/ninety native selection exists in0408, so add narrow explicit next-run `setAuthoredTransitionSelection({packageId,mode:'mixed',direction:'ninety'})`, null clears, locked during runs, no menu changes or automatic enabling for ordinary songs. SDK needs real heading-plan state, same-clock prospective lane calibration and collider-history discontinuity at cuts without mutating committed body calibration. Renderer must transform notes/track/equipment consistently while backgrounds, head and XR rig remain fixed. Sign-only turns do not satisfy this review. Parent owns build fingerprints and actual QA, not overlapping runtime source edits.
- Sidecar311 owns `.mixed-engine-authoring` fromdcdc470 (4bade ancestor/df569finish12) and `.mixed-engine-content`2946623; source Beads authoring2l0/content4ia, plansf416a00/20ddba0 pushed. Its own codec child handles content. Explicit annotations3/planner3.0.0 adds typed `stanceActions` with hyphenated neutral targets, authoredBeat/startTimeMs/endTimeMs and full1000ms Boxing span. Preserve actual outer metadata version and closed1/2 support. Existing immutable getMusicalVariants remains the getter. Generator support is deferred in authoring-adu, no bsgen changes/spend.

C19 verified a separately approved real comparison source, not the synthetic knee fixture lineage: BeatSaver304ea/cdc4954fd328c760e246da7d43e26a6a22157978, Infinite(SonicForcesOST),140BPM, mapperOneSpookyBoi. Read-only original archive `/home/derrick/.dsh/projects/aerobeat/.vr-authoring-comparison-dec3/.tmp/comparison/304ea.zip`, SHA25636a2183ab3b978dc7e10054f9b655f893f881eceb8efbea57f52bf685be47a7a. It contains intact StandardHard/Expert/ExpertPlus and song.egg7,579,555B/SHAedfef7d578fa78cb8e2f66504f2086c1d4dda09df2b1e49e48c3f9985a4fa76c. This source was approved/published for Boxing comparison. Copy only to owned lanes. Review sidecar must preserve the full chosen real difficulty; do not use synthetic knee notes or imply its different audio came from this map. Old all-difficulty304ea reservations yielded0safe cues; try genuine selected chart gaps, never manufacture a pass by culling notes. An independently converted4858 chart also lacked enough safe windows; it is not completed review content.

Live matrix owner session-71ffe928-8498-46be-9215-f39fd4eb9f07, current revision242015: original keys shared-detector/mixed-webcam/mixed-vr/ninety-vr/full-circle-vr/webcam-direction-options-absent retained unchanged. Added required local-built golden keys engine-boxing/engine-flow/engine-turn-left/engine-turn-right/engine-stance. Counts are tool-calculated, currently0/11 overall; original requirements0/6 and engine states0/5. Do not duplicate live results here.

NEXT: renderer completes actual lane hook; runtime binds both real plans and native calibration/geometry; sidecar codec and real authored input converge. Parent builds the affected normal application immediately on coherent source pins, runs actual five-event/three-theme/fidelity/lifecycle checks, then requests C4 Spark claim/window. C19 has separate source-only Flow-knee patch0d254f1e and actual QA in progress; do not overwrite its lane or claim it passed. Fresh aqda6 remains ordered behind cost work and is unrelated to the hand-authored review.
