# Stable HUD counterfactual: real UI pass, timing still fails

The approved HUD change preserves DOM nodes, but it did not clear kpb9's whole-run frame limit. This is a local-built emulated Quest check, not physical Quest or installed-release acceptance. No canonical SDK or public release was changed.

## Exact product and check

- Consumer:02219025679a9f46a5101294a49a1be682ecc58e.
- ONLY changed producer:UI3622204d10d6541be1c4d4ca133d223723239e16, pushed qa/kpb9-stable-hud. CanonicalUI remains efa45a60b708c8f1d27207e8017f2ab31ed11955.
- New immutable build:dist-kpb9-stable-hud, fingerprintda3c5e4fe4bb34b68ea5e9197b0b0c322827254ea7ac6d5e0753eaa74c9db654. Resetting ONLY the UI source label reproduced baseline714e63536412e42cd73d1fe693d4282130c35048f883d668853bc58550664e72 before building. All other18 producer labels and their selected source roots are unchanged. Actual1424module build passed.
- Product delta:15lines in AeroFlowHud.render; keep initial markup/styles byte-identical, update only changed text/ring fields, no whole subtree replacement. Existing renderer/prefetch/audio/chart/scoring code unchanged.
- Existing runner, daily155→849a, Quest2/IWER, CPU4, normal motion, software Chromium. No screenshots, capture barriers, clock overrides, masks or changed thresholds in the natural window. Native task-profile categories unchanged from the previous real diagnostic.
- Actual case launched14:41:33 ET and driver settled14:47:17.551. Existing owner had absolute14:59 stop under Center's14:35–15:00 window.

## Actual results

| Check | Actual | Result |
|---|---|---|
| Whole first-live-song/preparation window |82862.4→325225ms;2442intervals; max337.1ms, next250.1ms |FAIL250ms |
| Music AudioClock EOF→completed matching advancing PLAYING |5320.1–5397.8ms |PASS5500ms |
| Complete inclusive boundary |82intervals;126.6ms maximum |PASS250ms |
| World/XR/calibration, requested maps, next-family warm/current-N identity |Original real guards passed |PASS |
| Existing HUD identity/value/lifecycle regression |All11booleans true |PASS on actual compiled component |

Overall existing runner:11/12 steps, FAIL. The new337.1ms task has not yet been attributed; this result does not prove the old native235ms leaf is unchanged or identify a new cause. No favorable retry was run.

The actual UI producer regression body was extracted without changing its assertions and evaluated against the compiled component only after the fixed native endpoint. It started325846.1ms,621.1ms after325225ms, and finished325855.5ms. It checks stable element/style/SVG identity; score-only writes; repeated/unrelated no-op snapshots; fractional ring and threshold writes;12explicit value cases; exact updated-vs-fresh initial markup; disconnected updates; reconnect/no-op reconnect; reset. Its JSON is included here. It does not mutate the active song graph or feed the timing predicate.

The optional hook is absent by default. Existing22timing/export/relative-visual tests, script parser, actual regression-body extraction/parser and diff check passed before launching. Six UI source checks and package dry-run passed in the producer. Full standalone browser-suite/npmcheck was not run; this was the focused real-component check plus actual composed flow.

## Visual and resource status

No new paired visual case was launched: the primary natural gate failed, and insufficient time remained to finish the phase400 capture before the absolute stop. Old714e6353 visuals2.06%/1.69% are retained only for that older artifact, not relabeled as UI362 evidence. No required visual gate was removed or weakened. The new candidate is not integration-cleared.

Known owner/browser/controller2163818/2163923/2164075 and their groups, plus actual ports5173/36915, were independently absent14:52:41.965 ET. Native claim3823391ede4a45e3acbbdbcd096890b8 was released14:58:27.114 ET after all copies completed; reminder63 deleted. Centercomplete6351b40f, precisioncorrection02e44487: delivery timestamp is not independently proven before15:00 (runtime aftertool15:00:07), while resources were returned14:58:27. No browser/server/controller/transfer/claim remains and no work after release.

Original profile, actual UI result, owner manifest and logs belong beside this note. Raw trace is intentionally outside Git at local/remote .tmp/stable-hud-natural-1435/advance-trace.json; local copy98 finished and was collected with exit0 before14:58:13. Coordinator43415 at14:58 explicitly stopped further SwiftShader spike chasing and authorized handing the transition+HUD candidate to Integration467 for0.1.3. Handoff53c280d2 sent; minimalpickup/full19tuple against currenta232 is being prepared separately, without altering their active capture. No further rawtrace diagnosis is planned; kpb9 awaits Derrick's real-Quest decision without a silently changed gate. Next approved product slice is the Infinite three-choice Quest comparison, Beadhjsk, after this HUD counterfactual; kpb9 itself stays open.
