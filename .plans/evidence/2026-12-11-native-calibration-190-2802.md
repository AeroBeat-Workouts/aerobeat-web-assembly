# Build 190 native calibration check: useful partial result

Owner: Lead2802, `session-2802d279-c831-48b0-9e5f-df80b7b550d6`. Parent: Lead467, `session-4672642e-3b18-4eaa-b364-1df9269fb221`. Bead: `aerobeat-web-assembly-0ruxr.20`.

## Decision

The single authorized actual run **fails 16/17** because the requested 60 ms test pulse lasted 303.6 ms. The unchanged 40–80 ms guard correctly stopped the run. This is a failed test stimulus, not a new product requirement or demonstrated dwell defect. No further browser run or source fix followed.

The run does genuinely measure a fresh XR profile, move the right controller into its normal pointing pose, and consume Continue into Home before release. Real XR pictures show no legacy white world Exit VR behind the footer in the captured calibration and Home views. These are narrow IWER/local-built observations, not release or physical-device acceptance.

## Exact build and execution

- Built source: `190ff7b682d8cf9152c870b4128275592a7b67cc`; actual metadata `190ff7b6+`. Selected UI `a8682cc`, Input `862f506`, Renderer `af66d00`, Audio `07a8773`, content `c36e4d7`.
- Unchanged driver: `36c20eb0d47119dc438cc931de5f103d73d638ea`. Local and remote script SHA256: `a49dc3dcc6e5649d5f638a2d3321a2c888264ccc261b53f442c157681c1953bb`.
- HTML: 2197 B, SHA256 `1691eb000b78e0ba247402087a05911d5eca26081a634171b704af5b9c7e4496`.
- `assets/integration-BNlybX7k.js`: 4608122 B, SHA256 `983d71f51de29a4ca554ba7cbfbcee35407796f92488f2d1c9d59a61d6c44ea6`.
- Copied hashes matched before and after the run. Actual request evidence loads that entry. The new dist is retained separately at SparkA `/home/derrick/aerobeat-release/qa-rc5-2802-20261211/build190/dist`; earlier dist/logs remain intact.
- Existing IWER: `/home/derrick/aerobeat-release/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js`, 384266 B, SHA256 `79fb12295642d3cbab36b28a2a4ba8b4a48a5053ce70057da2f249b67daa9780`. The existing `AEROBEAT_IWER` override was explicitly supplied; no install or source change.
- Command: `node scripts/e2e-integration.mjs http://localhost:5173/integration.html --journey=round5-first-vertical --round5-mode=vr --round5-play-mode=flow --round5-input=mouse --native-brief-menu`.
- One software-rendered browser under existing claim `9d6d3c884b794213b7f2ac4db4d375f2`. Unit `aerobeat-190-2802-p0-1717.service`: CPU affinity/AllowedCPUs 8–15, CPUQuota 800%, MemoryMax 16 GiB, RuntimeMax 900 s. Runtime 14.411 s, CPU time 58.655 s. No performance acceptance inferred.

## Actual observations

A fresh unsigned guest starts pending/unmeasured. Official left/right xr-standard squeeze events produce the measured, fresh/current T-pose profile. Its calibration ID survives squeeze release. At the actual Continue hover, the trace remains measured/fresh/tracking true.

The actual right source 1 presses `enter-vr#18` at 11180.8 ms. Native same-target consumption and Home are recorded at 11286.6 ms, with `rayPressed:true`, `armingTargetId:null`, flash 1 and the part removing. The existing attempt latch correctly records `consumed:true,input:ray`; retirement or route alone was not used as proof. The selectstart observer already sees Home. Release is requested at 11484.4 ms; actual selectend follows at 11488.8 ms. This does not establish fixed response latency or a valid brief pulse.

Exact measured geometry survives into final Home: arm span 1.6185840566 m, shoulder height 1.3982906191 m, eye-to-shoulder 0.2017094047 m, span measurement `both`. After owner cancellation, freshness/tracking are honestly false and calibration ID null. The final input model is uncalibrated/calibration_required while the owner retains measured geometry and graphCurrent. **Home input readiness and downstream workout use of that geometry are not proven.** This boundary needs the next authorized normal flow; the artifacts alone do not diagnose geometry loss.

Separate visibility evidence:
- Real left-eye calibration PNGs and decoded Home movie frame show no legacy white world Exit VR rectangle/text behind the footer in these views. This is not exhaustive head-angle or golden fidelity coverage.
- The final DOM snapshot reports one shadow-root helper labeled Enter VR: hidden, display none, visibility hidden, 0×0, cssVisibleCount 0, bodyHosted false. DOM hiding is not the proof of world-rendered button absence.
- The existing captures do not serialize the legacy `m.exitVr.enabled`/target-disabled scalar itself. No direct live scalar assertion is claimed.

The request ledger contains no POST, picks/conversion or model request. Error arrays are empty. Ordinary guest catalog GETs occurred. No actors, authentication, cloud administration, workout start, callback/route/readiness injection, threshold change, build or SDK restaging occurred.

## Retained evidence and independent review

Actual artifact directory: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/integration-e2e/public-20261211-221811/`.

- `native-brief-menu.json`: SHA256 `76aa8fd5df414a3eb5f87b8fbce2e228cd8e411bdf8b69b8901dcc4476d0d420`.
- `round5-vr-flow-mouse-native.json`: actual native states, attempt latch, squeeze observations and final DOM/body snapshot.
- `round5-vr-flow-mouse-setup-vr-left-eye.png`: real XR completed-calibration image, SHA256 `db037a626c51ff3792f857c5a2737565ed5c88d1ca4d6e4e92093edbfeab1b8d`.
- `native-brief-menu.webm`: SHA256 `2fd95be452211e1c559bdd59e46f19a261d07504da19e33b8f36ab1f09dcf82d`. Video only; no audio/listening claim. Media metadata counts 24 captures, but 21 frames decode. Delivery reports `spawn ffmpeg ENOENT`; the raw movie remains usable for sampled progression, not precise timing or full-journey proof.
- `review190-movie-home.png`: actual decoded Home frame, SHA256 `a212dce11d559c721fe8bf7f7e7758af74c71b7cd4d7ad52d5a173b3acf20a7e`. `review190-movie-contact.png` shows decoded progression. Generic failure PNG is black, not Home proof.
- Full log: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration/.tmp/190-2802-actual/run190.log`.

Fresh reviewer `987c9b9d-a305-40cb-af31-0d96d94ace2b` inspected the actual JSON/metrics/native trace, both real XR PNGs and all decoded movie frames. It confirms the narrow observations and unchanged failure. It flags the input-readiness boundary and missing coverage above; no source fix was authorized. No concrete unnecessary product complexity was established. The reviewer launched no browser/API/hardware work and is finished.

## Cleanup and next check

Job `bash-2` exited 1 and was collected. Browser owner 1564305/browser 1564321 and earlier preflight PIDs 1512954/1512970 are absent. Both exact owned units were stopped/reset after their failure facts were recorded; ports 5173/9333 are empty. No bridge was started. Spark base repo remains clean on release/0.1.2, ahead 14; frozen RC4/server603 were untouched. Claim release remains Parent's responsibility. Actual evidence, separate old/new dist and owned launchers are retained; failed oversized temporary archives were removed.

Library/held-transfer were never reached. Both-arms-down retention, local saved-profile skip, Recalibrate/Back, Webcam, physical Quest, downstream readiness/gameplay, physical MSAA/deleted-framebuffer behavior and full acceptance remain unproved. Parent owns the next authorized affected-flow check. Obtain a genuinely in-window stimulus through the existing input path without weakening thresholds if brief/held coverage is still required; do not infer it from this run.
