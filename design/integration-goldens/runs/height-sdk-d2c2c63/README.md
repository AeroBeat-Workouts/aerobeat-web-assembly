# Combined VR height + content SDK — local-built PASS

The approved VR Boxing fix lowers target contact to the upper chest and removes the final approach bounce. Flow, webcam/flat configuration, the separate SkyPrelude and production height-offset controls are unchanged. This candidate also actually compiles the approved cooperative-validation content SDK, not merely a changed pin label.

## Actual tested build

- Assembly menu-integration `d2c2c63`; compiled game `index-BYkssqVe.js`.
- Height source2b489c3/6541c00/0101ff2/be503d4 integrated as ce1142c/827de37/50d1600/a13e91b.
- SDK273bd9537f6669c9585ae075c833d3e3bf180167, repin65dded6→bd5ef06. Existing pin archive and source-label branches now both include web-content; no shared producer/dependency checkout changed.
- The normal integration UI also builds: `integration-Cc5E_1Cx.js`. Its full menu journeys were NOT rerun here.

Coordinator approved compiling the existing index.html through the unchanged integration review config and its guards. This is local-built component proof, NOT a signed release build or public main-game acceptance. The ordinary signed config still stops on pre-existing web-contracts provenance drift (Beadxlxu). No gate/pin/asset check was removed to hide it.

## Observed results

Actual Spark-c CPU0–3/SwiftShader/IWER run01:33–01:37 ET, Dec3 2026: **63/63 combined existing Boxing+Flow steps PASS**. Both journeys use their normal Bad Hatter1dcf4 fixture, not Infinite. Real conversion, normal VR/T-pose, contact geometry, before-beat no-bounce, actual scoring/haptics, pause/resume/recalibration and exit are in `run.log`. `metrics.json` records zero page errors/CSP violations and all eight existing visual comparisons passing at unchanged5%. The menu uses its existing strict1280×720 comparison (3.03%); the seven immersive captures use their existing loose160×90 comparisons (maximum3.54%). No new masks, baselines or thresholds.

Parent viewed actual Boxing and Flow PNGs. The legacy filename `vr-boxing-playing.png` is a paused review frame after real scoring (HUD1800); it is not a claim that its screenshot alone proves an advancing clock. The log proves actual playing/hits. Flow's HUD capture shows real score100.

The accepted runner is VR's1d5495f version of `scripts/e2e-vr-visual-test.mjs`, reused through a temporary own-repo symlink with Node `--preserve-symlinks-main`, keeping output and references in this repository. Existing journeys `boxing,play`, explicit `--browser-ws` and correct `--build-id=menu-integration-d2c2c63-index-BYkssqVe`. The actual reverse-forwarded index bytes were compared with this compiled index before the run. No --dev, old --local bundle, fake package, camera or credentials.

First true-SDK runtime96b07b7/index-6tJe858o also passed63/63 and eight visuals. Its SDK source-label metadata needed the final correction above; its first-pass evidence is kept separately, not relabeled. Final Node245/245 (zero skips), three static checks and both actual build paths passed. SDK producer tests are VR's separate evidence, not claimed rerun here.

## Separate public review proof and limits

Sibling `height-0p6d-public-d272ab7` contains own actual PUBLIC8/8 for d272ab7/index-CwBl0KWr. Exact Infinite304ea/Standard Expert, before-beat348.95ms drawn=judged/bounce0, contact1.314530m, saved+1 unchanged/effective0. It is a different artifact from this combined candidate. Physical Quest comfort remains Derrick's. Full250ms transition criterion is NOT passed or remeasured by these checks; kpb9/vendor work remains open. No render-only RPC experiment, deployment, frozen0.1.2 or held menu ports changed.

Cleanup complete EARLY01:38: own verified launcherPID2806598 closed gracefully (job555 exit0), both SSH forwards and local preview stopped; local19469/19470 and remote19470/19471 listeners absent. Center informed before01:45. Retained runtime unchanged; inactive task-specific launcher/PID retained only. Stop verification: the agreed affected checks have passed.
