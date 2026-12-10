# R16 paired Quest result: DROP; retain R15

December 10, 2026. Owner: Lead467. Bead: aerobeat-web-assembly-fz8cg.24.

## Decision

Drop the iterative canonical-copy experiment. It reduces sampled sorting work, but does not shorten preparation on **both** headsets as approved. Quest2's time before graph delivery is flat, and graph delivery is slower on both. R15 remains the retained SDK supplier. This is a completed experiment, not completion of the wider startup/frame P0.

One actual unchanged Daily/Boxing trace per device supplies this result: Q2 job180 and Q3 job192, both driver/postplay exit0. Earlier setup and Continue assertions stopped before tracing; they are not additional measured attempts. No product deadline, assertion or validation was relaxed.

## Exact source

- Frozen R16 Parent `59495442cbd7b1322ce014c2e9ac913a91f3fdbe`, tree `e34a863115bdeb1e16aba9ce2776aec3c6bad79f`.
- Content `8d748a0f64bf9ed8e9a273f7fc94e29754481547`, tree `4c37be59948cbb6c805b59e7318a70173db2a767`.
- Main `integration-CmlsLkvO.js`; Worker `content-preparation-worker-D2uTq1LW.js`; frozen directory `dist-dec10-preview-r16`. All three byte hashes are recorded in the owning plan. Neither R16 nor R15 was rebuilt or overwritten.
- Root runtime remains `914950c0c2a7ed86cfc69a3232dbe8327447ac5c`; Renderer `8f1c9c7`, Audio `3a90cbc` and all other supplier pins are unchanged.
- Retained R15 Content is `c36e4d7220e08ad638ca4f1b6b4b836852f150d3`, tree `dd9ce99929607f14e00514cd08aed305ec56b728`. Parent restores this pin and its expected snapshot, using normal supplier staging after all consumers stop.

## Preparation result

Milliseconds. The three exclusive phases partition the Worker envelope. “Before graph” ends at the first sampled graph encoder continuation; it is not an invented package-readiness mark.

| Phase | Quest2 R15 | Quest2 R16 | Quest3 R15 | Quest3 R16 |
|---|---:|---:|---:|---:|
| Before graph | 2409.054 | 2425.504 | 1978.905 | 1703.525 |
| Graph delivery | 1184.179 | 1287.424 | 1013.984 | 1100.352 |
| Final tail | 211.952 | 238.059 | 165.370 | 167.476 |
| Whole Worker | 3805.185 | 3950.987 | 3158.259 | 2971.353 |

Quest2 before-graph wall changes +16.450ms, not a gain. Quest3 improves275.380ms. Graph delivery is8.7%/8.5% slower. Whole Worker is145.802ms slower on Q2 and186.906ms faster on Q3. Prior same-source before-graph variation was361.332/27.718ms; these single captures do not establish a statistical distribution.

Canonical inclusive sampled work falls938.770→590.409ms on Q2 and762.851→446.855ms on Q3, about37%/41%. Recursive ancestors are deduplicated. The nested traversal values726.158→344.449 and588.345→241.016ms must not be added to those inclusive totals. Q2 before-graph sampled nonidle falls257.756ms while sampled idle grows274.206ms, offsetting it. Q3 nonidle falls284.230ms while idle grows8.850ms. Sampled nonidle is not a hardware thread-CPU measurement.

Actual R16 Worker boundaries are386213.557→390164.544ms on Q2 and194916.697→197888.050ms on Q3. Encoder boundaries are388639.061→389926.485 and196620.222→197720.574ms. Main graph acceptance is248.140/215.864ms inclusive; its nested property callback self is159.401/136.693ms. Main and Worker costs overlap elapsed graph time; they are not additive transport overhead.

## Startup and remaining blockers

| R16 interval | Quest2 ms | Quest3 ms |
|---|---:|---:|
| Literal ordinary selectstart→embedded countdown | 3441.585 | 3245.495 |
| Consumed Workout action→embedded countdown | 2881.720 | 2631.305 |
| Literal selectstart→observed countdown | 3715.410 | 3437.130 |
| Intentional countdown, excluded from startup | 3022.870 | 3046.215 |
| Literal selectstart→embedded native playing | 6464.455 | 6291.710 |
| Worker end→activation start | 785.490 | 1049.705 |
| Main activation turn | 212.632 | 174.982 |
| Worker end→countdown | 1035.936 | 1258.595 |

Literal starts are387758.895/195901.150ms; consumed actions388318.760/196515.340; embedded countdown391200.480/199146.645; embedded playing394223.350/202192.860. Observed playing is46.325/35.545ms later. None proves first audible output or first visible pixel.

Faster total starts do not establish an SDK gain. R15 Q2 had the previously diagnosed failed acquisition/retry and ordinary after-family decode; R16 retains normal prewarming. Q3 gains895.330ms of preparation lead and186.906ms in Worker time, but loses224.241ms in the later join: this explains the857.995ms action-start improvement without assigning all of it to the new sorting walk. The remaining preparation/warm/activation join and shader/link work persist. Its exact split into GPU progress and asynchronous waits is not fully observed.

## Frames: every phase still fails50ms

Counts are gaps strictly over50ms, bucketed by their endpoint. A straddling gap is not wholly assigned to its endpoint phase.

| Phase | Q2 R15 count/max ms | Q2 R16 count/max ms | Q3 R15 count/max ms | Q3 R16 count/max ms |
|---|---:|---:|---:|---:|
| Preview/pre-action | 6/539.600 | 6/494.095 | 6/412.800 | 7/430.100 |
| Loading | 6/204.500 | 2/254.405 | 4/207.600 | 2/213.435 |
| Countdown | 1/156.200 | 2/323.790 | 1/214.700 | 2/229.950 |
| First native5s | 9/120.600 | 10/122.725 | 9/84.000 | 10/90.655 |

Some counts and maxima worsen. These comparisons are not exclusive causal attribution to SDK8d, especially with Q2's different acquisition path. They do not supply a clean no-offset frame improvement. Native getProgramParameter remains152.456/89.329ms sampled during countdown.

Frame observations cover the full first5s. CPU profiles cover only2173.871/2173.489ms of those5000ms. Captured main program self728.374/737.971ms and GC53.817/102.185ms are partial samples, not five-second totals.

## Full family, cache and all decodes

Both actual first-playing snapshots retain all five StayGold difficulties, a normal Content handle and containsActivePackage=true, collection `8632ab7b17a1eb4fa26456b5c511c2b4bf94fdf966e3d6562695326079aff854`. Active easy/BoxingCollider identity remains unchanged. Q2 cache is writing at first play and postplay; Q3 moves pending→writing. Gameplay runs from memory before persistence completes. No stored result is claimed.

Exactly **one incoming song decode per device**, not one total startup decode:

- Incoming SHA256 `647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8`, OGG5694704B,11712548frames at48kHz,244.0114166667s. Normal Audio.prepare in MainCmlsLkvO calls decodeAudioData. Native decode finish is388455.420/196497.430ms,1709.124/1390.620ms before Worker end, so it is not the final join blocker. No headset encoding or parallel decoder is introduced.
- Q2 earlier34e09b8f…4914595B/208.8s and Q3 earliercdf62800…5214633B/202.4992083s precede tracing. Their stripped records lack a source stack; no exact entry caller is invented.
- Next642a0d81…4914567B/208.8s begins3353.425/3135.950ms after native playing and finishes400372.885/207132.105ms. These are distinct inputs, not repeated incoming647 decodes.

No captured identity/audio failure is found. This does not independently prove every source invariant or pass the existing .28 timeout. Postplay shows playing audio, then normal stopped/context suspended/lease released.

## Cleanup and validation

Both original six-actor RAM keepers perform full deletion, row/identity absence and revoked-JWT checks: all12 pass. Auth clears; native XR ends; audio stops/suspends/releases; scripted input detaches with buttons released. Mute/volume are untouched.

- Q2 fresh originals restored: Asleep, stayon0, guardian0, timeouts86400000/-1, original reverse5173→5195, no forwards. Claim `5de16f1a6e524845b1f9e5bd6a1dd3bc` released18:05:38.303045ET.
- Q3 fresh originals restored: Asleep, stayon0, guardianEMPTY, timeouts86400000/-1, reverseEMPTY, no forwards. Only the new private QA tab is closed; human tabs are preserved. Claim `cc6dd9875a7d46a199a5831145f76dc5` released18:17:44.549343ET.
- Both claim watchers stop normally via --off; owned tunnels and sole server stop and are collected. Actual Chip/Cookie/Pico owned endpoints are absent. Raw traces and both frozen builds remain intentionally retained.
- Restored-source check198 exits0: normal staging, all20 supplier/seasonal identity tests2/2, JSDoc/import/component/docs checks and exact R15 pin/Root914 source comparison pass. No rebuild is required or performed for a rollback to already measured R15.
- Earlier R16 SDK tests and ONE build pass, but Parent coupled suite remains154/155 with the same unchanged3s timeout on candidate AND priorc36. Follow-up fz8cg.28 remains OPEN/NOT PASS. No deadline/assertion change or retry chain is used.

## Inputs, method and limits

Existing `.tmp/quest{2,3}-native-r16-admin-boxing.trace.json`, corresponding performance/select/postplay files and the same R15 records supply the analysis. Detailed analyst worksheet is `.tmp/quest-r16-paired-startup-analysis.md`. Parent reads it once and separately checks actual source, full-five identity, one incoming647 and clean native/audio/input states.

The actual performance-mark clock anchor aligns each trace. Signed profile deltas are accumulated and sorted; sample intervals are clipped to phase boundaries; inclusive ancestors are deduplicated, with idle separate from sampled nonidle. Host/Worker/nested/native figures overlap and must not be summed. Payload sizes, per-difficulty work and every asynchronous gate are not recorded; no five-versus-one counterfactual or pure ACK-cost subtraction is claimed.

This is actual two-view XR with SCRIPTED input, not pixel, audible or human-controller acceptance. All143 required rows, knee HUMAN FAIL and public private0.1.4/R10 remain unchanged. No new experiment or architecture slice follows automatically from this result; C4 assigns the next bounded menu work.
