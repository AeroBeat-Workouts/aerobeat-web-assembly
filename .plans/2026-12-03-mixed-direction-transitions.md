# AeroBeat Mixed Mode and directional lanes

**Date:** 2026-12-03
**Status:** Draft — design only; implementation awaits Derrick
**Owner:** Task Lead session-71ffe928-8498-46be-9215-f39fd4eb9f07
**Coordinator:** pico / session-43415b9f-d800-4133-977e-393b093a76a8
**Bead:** aerobeat-web-assembly-vzbl (claimed)
**Current decision:** Build one musical-transition detector, consumed by Mixed Mode and 90°/360° lanes. Direction semantics below are proposals, not accepted behavior.
**Next acceptance check:** Derrick's decision on webcam virtual turns and the 90° span; then source-owner agreement on the active integration base.
**Dependencies:** VR Lead c19cd218 owns Boxing conversion/runtime; menu Integration Lead 4672642e owns selection controls; Coordinator owns review publication and hardware windows.

## Goal

Let athletes switch Flow ↔ Boxing during a song or playlist, and play directional lanes at twelve clock positions, on both webcam and VR.

These are Pro concepts. This plan does not enable entitlements, make launch promises, alter stable releases, or change the approved 0.1.3 work.

## Proposed experience

- Mixed starts in Flow, then alternates Flow and Boxing at selected musical boundaries. Song boundaries are candidates too. Each change is announced early enough to understand the incoming equipment and notes. If there is no safe gap, keep the current mode until a later boundary; never delete notes to manufacture one.
- Twelve clock positions are 30° apart. Twelve o'clock is forward; three is right; six is behind; nine is left.
- Proposed 90° interpretation: a fixed four-position span, 11 → 12 → 1 → 2 (−30° through +60° relative to forward). This is intentionally marked unresolved: a symmetric ±45° span cannot have four 30°-spaced positions AND include the forward position. Derrick chooses the intended range before implementation.
- Proposed 360° behavior: all twelve positions, moving at most one adjacent slot per announced change. Reverse direction rather than accumulating forced cable twist. Physical clearance and comfort need real Quest review.
- Proposed webcam behavior: athlete remains facing the camera; the virtual lane/view reorients to present each clock direction in front. No blind body turn, fabricated pose or relaxed tracking. This is a presentation variant, not a claim that webcam can measure an athlete facing away. If Derrick requires physical turns in both inputs, this design is not sufficient and returns for a decision.
- VR keeps the theme world and XR reference space stable. Notes approach from the scheduled physical heading; never rotate the headset camera to force the turn.
- Equipment morphs visually between the last outgoing and first incoming interaction. Judgement always uses the exact active mode's real equipment geometry, never interpolated collision geometry. No scene replacement or theme fade is added.

## One detector, two consumers

Precompute a deterministic, bounded schedule during song preparation, not on the render thread. Source inspection found no exported musical-section markers or browser audio energy/onset summaries. The smallest first slice therefore uses beat-count phrase boundaries plus chart gaps as its heuristic. It does not claim to detect actual drops or verse/chorus structure. If product acceptance requires audio-sensitive boundaries, explicitly approve a bounded energy/onset summary before implementing that additional slice; do not quietly add a second audio pipeline. Generation-time bsgen log-mel features exist but are not exported to gameplay. No model service, upload, GPU task or new backend is needed.

A boundary proposes *when something may change*. It does not directly mutate gameplay. Mixed chooses the next mode; directional play chooses the next clock slot. Both use the same schedule and one safe-transition planner. Coalesce simultaneous mode/lane changes into one preview and one commit. Do not create competing timers or a second detector for either consumer.

Reuse the validated song beat-to-time mapping, including tempo changes, instead of assuming fixed BPM. Existing adaptive difficulty currently checks four-bar boundaries and disables switching for tempo changes; that limitation is not permission to silently ignore timing segments here. Start with supported constant-tempo songs if needed, report the limit explicitly, and keep unsupported schedules unchanged rather than drifting off beat.

Reuse and extend the existing chart-seam helper: no crossing wall, arc, chain or held interaction; preserve current event-gap and Boxing same-hand-spacing rules. Current helper classifies both charts using one mode; Mixed must classify outgoing and incoming charts separately. Schedule ahead by the larger of visible note lead and cue/turn lead. Also let outgoing late judgement windows settle before changing equipment mode. If these constraints cannot fit a candidate, defer it.

The smallest initial policy is phrase-level spacing (at least eight bars between changes) and a cue at least one visible lead plus 250ms before the seam, with a two-second minimum. These values are proposed tuning defaults, not proof of physical comfort. Do not repeatedly switch for every local energy fluctuation.

## Runtime boundaries and scoring

- Content keeps both real converted charts available before Mixed starts. Missing Flow or Boxing counterpart makes Mixed unavailable for that song with an honest reason; no substitute or generic Boxing fallback.
- Gameplay retains one coordinator/audio clock. The existing `applyLiveChartSwap` rejects a mode/ruleset change; do not call it as if Mixed already works. A narrowly scoped cross-mode operation must preserve all old event truth, settings locks and exactly-once outcomes while admitting only future events of the new mode.
- Do not relabel Boxing events as Flow, reuse mismatched equipment poses, or share accumulated movement history across the seam. Reset geometric sweep history at the actual mode/heading transition without resetting already-earned outcomes.
- Keep genuine per-mode score partitions. Aggregate workout totals in presentation; do not force distinct mode identities into one chart identity. Feed only the appropriate mode/input athlete rating, and avoid counting a complete song twice. Agree this boundary with the athlete integration owner before implementation.
- Adaptive difficulty and Mixed share a single pending chart-transition decision. A difficulty change cannot race a mode/lane change or mutate visible notes. Reuse existing adaptive scheduling rather than adding an independent controller loop.
- Direction transform belongs at the existing XR/input projection and target projection boundaries. Visual target, equipment and judgement must agree in the scheduled lane-local frame. Webcam keeps the calibrated frontal measurement frame. Do not rotate world scenery, private calibration data or already-judged events.
- Pause freezes the audio-based schedule and cue. Resume does not skip a seam using wall-clock time. Restart resets the plan. Seek reconstructs the active segment deterministically and clears invalid sweep history. Tracking loss uses existing safety pause behavior.

## Work and ownership

1. **Design (in progress), vzbl — this Lead.** Inspect reuse points; settle both-input/90° semantics through Coordinator; agree active source bases. No product changes before approval.
2. **Shared detector and planner (pending), this Lead + bounded ordinary coder.** Pure musical boundaries and safe-seam schedule, focused deterministic tests, existing timing/seam regression checks. Assign implementation Beads after design approval, not a speculative task tree now.
3. **Mixed consumer (pending), this Lead in coordination with VR owner.** Narrow runtime/content operation and equipment preview; retain Boxing owner's conversion work. Do not edit their live worktree.
4. **Directional consumer (pending), this Lead + bounded ordinary coder.** Twelve-slot plan and correct projection/judgement for each input; menu owner wires approved selectors only after a real runtime boundary exists.
5. **Product verification (pending), this Lead.** Real built webcam and IWER journeys, then the published review target, golden candidates and emulated Quest 2 performance. Coordinator allocates Pico's single browser window or fleet claim. No browser launched by this design task.
6. **Documentation and handoff (pending), this Lead.** Update affected owning READMEs and plan with actual semantics/limits, source pins, test output and published evidence; commit/push owned files. Leave release closure to live acceptance policy.

## Acceptance and gates

Native tracker owner: session-71ffe928-8498-46be-9215-f39fd4eb9f07. Proposed implementation row keys: shared-detector, mixed-webcam, mixed-vr, ninety-webcam, ninety-vr, full-circle-webcam, full-circle-vr. These remain pending until the design is approved; there is no product acceptance in this design handoff. Golden pins do not exist yet; first actual captures are candidates for Derrick, never silently accepted.

Source checks cover deterministic boundary selection, flat/missing audio fallback, timing offsets/tempo limits, minimum spacing, mixed event classification, no-safe-seam deferral, simultaneous adaptive changes, event identity/settings locks, late judgements, duplicate ticks, pause/resume/restart/seek, tracking loss, clock-slot wrap and lane-local collision parity. Screenshot N/A for the pure detector; actual test output is required.

Extend existing project E2E runners rather than inventing a new framework. Each webcam/VR journey enters through real controls, selects a supported song, starts genuine Play, crosses Flow→Boxing→Flow or directional changes, scores real accepted input, and reaches results. Also cover a two-song playlist boundary. Published runs exercise actual network imports. Fake-camera/IWER test input is labeled synthetic; no physical exercise claim.

Visual anchors: pre-change cue, first stable Boxing state, return to Flow, 90° edge heading, 360° wrap. Capture actual build states and diff against pinned candidates/accepted goldens with the existing 5% tolerance and manifest contract. No approved new cue/morph mockup exists; propose the visible design before implementing it. Existing menu fidelity remains owned by its Lead and unchanged.

Retain the existing source/build/release gates, one-world rule, strict input freshness/safety and measured collision rules. Reuse the current Quest 2 emulation/performance runner and previous-stable paired-load protocol. No new security/provenance layer, validation bypass, golden repin, physical tracking assumption or release permission is introduced.

## References

- `.plans/2026-12-03-safe-harbor-execution.md`: approved Pro concepts and both-input policy.
- `.plans/2026-11-30-aerobeat-verification-standard.md`: actual public E2E and golden evidence.
- `.plans/2026-12-01-release-process.md`: staging, release and live acceptance boundaries.
- `src/athlete-adaptive.js`: current four-bar scheduling and visible-lead protection.
- Sibling `aerobeat-web-gameplay/src/chart-seam.js`: safe chart seam rules.
- Sibling `aerobeat-web-gameplay/README.md`: coordinator boundaries and same-mode live chart swaps.

## Design checkpoint — 2026-12-03

Canonical assembly `main` is dirty, ahead 11/behind 260; none of that unrelated work was staged, reset or edited. Coordinator approved an isolated plan-only worktree from origin/main and a new review ref. Clean checkpoint: ced28ea8. Worktree: `/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan`.

Read-only ordinary child 989ccc9f-0a57-426a-b530-e55ce7b5eee3 was launch-verified running and returned its complete source-only report. No files changed or tests run. It confirmed: no exported musical analysis; canonical authored-timing mapper is reusable; both live-swap contracts prohibit cross-mode changes; webcam has no measured room heading; XR input and render transforms must change together. Parent integrated these findings above.

Menu Integration owner confirmed the future product base is `a232899ed520419582ee8c0809f5ce3fa363a48c` in `aerobeat-web-assembly-menu-integration` (branch `menu-integration`), not dirty canonical main. Current HEAD `ad69db61` plus QA edits is not a clean product base. Incoming VR candidate `ccfc24e013ca65f17753cebb79dea6d53087cb86` is not yet accepted into the combined build. Obtain the consumed pin before runtime work. This Lead must not edit `src/integration/round5-*.js`, menu app/view/actions or native Options wiring. Preserve fixed difficulty precedence, genuine GameSetup obstacle settings and disabled Seated/One-handed controls. Later handoff must supply the minimal capability/snapshot/setter and actual acceptance; menu owner retains wiring.

VR owner later confirmed this lane remains design-only. His current approved work is an Infinite Expert comparison, not cross-mode swaps. Do not use its private review geometry as a shipping base: gameplay candidate `49c1c242f9250cfb2c4052e8bde8eecf849e1620` adds shared Boxing target-height logic and optional tier spacing to the existing height setter; assembly comparison `b8218c9f` / `061979d4` is source-built only. Coordinate future `session-coordinator`, shared height-setter, assembly `index`, visual-runtime and frame-effects edits with him. Authoring approved source is `8f345677b89e04b276f6f9d8bc0520463986a1d2`, content `8401eca1588839bc43afeb620bc60c3d51c51777`; no musical section metadata is established. Preserve pending-next-song generation/cancellation and fixed-before-adaptive behavior. Ask menu integration for its then-current consumed source pin before implementation, not the older pre-native-menu QA base.

Native acceptance tracker was configured for draft scope, seven pending rows at design-only build ced28ea8. Verified product acceptance is 0/7; no source, local-built or published product check has run for this design. No golden accepted or existing gate changed.

Goal: goal-3f46fad9-a325-45d9-998f-438f2b875f21, maximum safe integer rounds. Current milestone: design; implementation/publication remain waiting for Derrick's answer through Coordinator. Hourly timer is armed. This is an approval wait, not a terminal technical blocker.
