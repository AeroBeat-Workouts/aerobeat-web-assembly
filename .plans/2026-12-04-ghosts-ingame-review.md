# Playable Ghost A review on Quest

Status: **technical delivery complete**, December4,2026. Bead `aerobeat-web-assembly-xke31`. Lead pico/session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Human Quest review remains `aerobeat-web-assembly-kx9vq`.

## Outcome

Open **https://www.aerobeat-workouts.com/review/ghosts/** and choose **Play in-game ghost review**. The original design board is preserved. The link opens the normal game with Bad Hatter and genuinely recorded design-A ghosts for Flow and Boxing.

On Quest: **VR → Enter VR → Continue → Bad Hatter → Flow or Boxing → Play**, then normal calibration. Keep default settings; use a fresh profile if existing settings differ. Full instructions: `docs/ghosts-ingame-review.md`.

All four required technical acceptance rows pass in this Lead's native tracker: `ingame-flow`, `ingame-boxing`, `review-isolation`, `published-review`. Current build `ghosts-ingame-a1107ed5`. The first three have actual local-built Spark proof; publication has actual installed HTTPS proof. This is not human aesthetic acceptance, physical Quest testing, hardware performance proof or public-game-root promotion.

## Scope and decisions

Derrick09:13 approved one song, both modes, existing `eaf4d05` renderer/arm-clipping fix, normal scene/theme and existing numeric store/readers/song-clock playback. No new runtime UI, developer labels, scene changes, auth/tier override, automatic Start or XR/calibration bypass. The ordinary BeatSaver browser import supplies audio; no master audio is hosted.

Derrick10:13 added a clear entry on the EXISTING Ghosts review page, preserving its content. SourceOps6364 published only the frozen `review/ghosts-ingame/` game and one link on `review/ghosts/`. Public game root and other reviews are unchanged. The review-only catalog fills the normal daily/three recommendation slots with the one approved song; no replacement menu was built.

## Frozen delivery

- Product source `a1107ed548e56f6c217166227b1f8845f071f563`, pushed on `ghosts-xke31-ingame-review`.
- Archive `.tmp/ghosts-ingame-hosted-frozen.tar.gz`, SHA256 `b4be6143f735ff0c20553f7e3fe19fc551dc75cc0bd198452191782cc71f68bb`.
- Published index SHA256 `36387658f279e38dfac7824cafd2f8db8eca9640f257d692a4dc274f89057f30`.
- Publisher proof `cd33a7a71fb9024cddbbe0aaf718a7ed57260ac9`, SourceOps Bead33pft closed: actual93files/aliases match archive bytes; correct MIME/no-cache and narrow invalidation completed. Existing landing preserved except one link line. No audio/old0d/root/other-prefix upload.
- Later commits add QA/docs/evidence only; they do not rebuild those product bytes. Untracked dist/archive are intentionally retained.

## Actual validation and repaired findings

Focused source31PASS/0FAIL/1browser-only IndexedDB skip; final build1447modules/PASS, including the actual normal-app/private-catalog import-graph assertion. Existing unrelated `check:imports` failure in previously committed sibling-source QA helper is recorded, not called green or weakened.

Corrected normal-host local and private Spark Flow/Boxing each14checks/0errors. Actual installed HTTPS Spark: visible existing-page link ACTUALLY clicked to the review, then Flow/Boxing14checks/0errors. Ordinary native Setup/VR/Continue/menu/mode/Play/T-pose, advancing genuine ghost, full mannequin/tools and stable manual pause. Actual full images inspected. Evidence: `design/ghosts/evidence/ingame-review-hosted-local-r2/`, `ingame-review-hosted-spark/`, `ingame-review-installed/`. Hashes/source checks alone were never installed acceptance.

Genuine complete recordings unchanged: Flow99750; Boxing141600/193judgements/2919frames,176seconds. Whole Boxing lifecycle recheck154PASS; original useful recording and earlier later runner-only menu-interception failure retained truthfully.

Original product0d/archive40ab was NOT published. Its Spark XR12PASS is separate from its normal-host visualFAIL: ready screenshot exposed standalone fps/Test/tuning controls. Corrected entry uses existing `integration.html` / `src/integration/app.js`, normal control retirement, theme and hosted Play; no hiding CSS or replacement menu. The first corrected-host local attempt then found missed private catalog interception and a test assuming Home instead of fresh Setup. Private resolver now runs before Vite resolution and checks its ACTUAL compiled binding. The driver uses native input, never route/input-guard mutation. Original failures remain under `ingame-review-spark/` and `ingame-review-hosted-local/`.

## Hardware closed cleanly

Center reserved NEW spark-c December4 **10:30–11:00 ET**, CPU0–7/up8GiB/**gpu=false**, one contained SwiftShader/IWER context at a time. Corrected readiness and old cleanup/actual release were complete before the new request. C4 owned/assigned claim `5d7ba6a1751542e7b33f019b0aa1ca15`, independently verified live10:31:25. No work before10:30. Full own8GiB/swap0 cgroup and all96 startup-thread masks0–7 proved BEFORE context.

Exact r2 service stopped10:50:42; launcher130 is expected explicit SIGINT stop, not a test failure. Independent cleanup10:51:09 PASS: unit inactive; all10known PIDs/descendants, profiles, private control endpoint,37240/37241 listeners and owned GPU subprocesses absent. Before/after/cleanup copied locally. `[spark-c done]` delivered to C4 and Center; **C4 actually released10:52:57**, before compute10:55/release11:00. No further off-machine work. Own launcher/tunnel/local server stopped; relevant jobs and workers collected. Only own launcher/metadata retained remotely, no running work/profile/listener. Old claim/root were separately cleaned/released and never reused.

## Fidelity and human follow-up

Complete `.ui-fidelity/evidence/ghosts-ingame-a1107ed5/` packet: pinned reference, full actuals, diffs/metrics, side-by-side, native token parity and explicit residuals. Parent inspected full Flow/Boxing, normal ready screens, installed entry/game and comparison packet. **FREEFORM GO WITH FOLLOW-UPS for private review only**: complete body/tools, no arm clipping observed. Thin cyan contrast over bright Aqua and possible foreground-note overlap remain human Quest judgment. Reference SVG rendered on Pico; actual Play on contained Spark, both1440x1200 DPR1. Whole-frame difference is advisory/noncommensurate, not a mannequin similarity or same-host pixel claim.

ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly
    files: [design/ghosts/index.html, design/ghosts/ghost-board.svg]
    approved: 2026-12-03
    revision: 2
    commit: a0994ad9
  viewports:
    desktop: { width: 1440, height: 1200 }
  states:
    - state: ghost-playing-flow
      tier: freeform
      mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }
      drive: actual recorded XR ghost in real hosted Play
    - state: ghost-playing-boxing
      tier: freeform
      mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }
      drive: actual recorded XR ghost in real hosted Play
  human_gate: Derrick reviews the private in-engine Quest build before any promotion

## Handoff

No further engineering is queued. C4/Derrick review the existing-page playable entry on physical Quest and record accept/fix in `aerobeat-web-assembly-kx9vq` before promotion. That existing Bead also preserves the deferred leaderboard-label reference correction. A stale scheduled-wait reminder for rejected0d/10:00 is not a new assignment. No claim, browser/server or worker is needed for the human review.
