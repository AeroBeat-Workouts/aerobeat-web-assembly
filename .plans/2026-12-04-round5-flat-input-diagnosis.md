# Flat replay: recorded hands select Settings before the Issue click

## Exact observed failure

The original guest flat Flow/mouse first-vertical case on product9d782df1, driverd347f2cb, testHEAD7632afeb failed27/28 in45seconds. The exact failing assertion was `round5-first-vertical native part issue-back is ready`. The driver exited1 at08:17:25. It never reached Play, calibration, Between, Pause or Results; none is certified by this attempt.

Returned evidence is `.tmp/013-flat30-capture.log` and `.tmp/integration-e2e/local-20261204-131639/round5-flat-flow-mouse-native.json`, `metrics.json`, `failure-round5-first-vertical.png`. Parent read all34 log lines, the relevant native input records and source paths, and viewed the actual1600x1000 failure PNG. It shows Settings with two genuine wrist markers near the bottom Settings strip.

## Expected behavior

The genuine mouse selects Issue in the current Preview. Native `issue-back` becomes ready. The original case then exercises Back and all four website handoffs before Options and explicit Play. Real production camera/CV, all native guards and the one-world lifetime must remain intact. Input preparation must not fabricate poses/readiness or substitute a hidden navigation action.

## Execution path

1. The case starts at Setup, acquires the actual recorded fake camera through native Webcam/Allow camera, and observes video readyState4 and5 real CV poses.
2. Native Continue reaches Home with content and the same app/camera/rig/root/theme/game. Native Daily reaches Preview. Flow selection and canonical Issue identifiers pass.
3. `src/menu/webcam.js:91–108` continuously supplies camera wrists. Moving the mouse does not move these wrists. Both input paths remain active.
4. Actual native Settings arming starts26.406s. At26.892s the Settings part is live, fully shown and unblocked. At26.986s `strip-settings#0:32` is consumed and route becomes `settings` (native JSON lines4436–4506). Earlier blocked consumptions at23.628s are not substituted for this causal unblocked event.
5. The intended real mouse pointerdown happens later,27.050s, at the correct Issue coordinates(1310,160), but route is already Settings (lines724–766). No issue-back exists there. The guard correctly fails.
6. The Settings source action explicitly calls `showRound5('settings')`; the Issue action independently calls `showRound5('issue')` (`src/integration/app.js:476,571–572`). This returned attempt does not demonstrate a broken Issue handler.

## Most likely root cause

The full-motion recorded input recipe allows real camera wrists to dwell on the global Settings control while the mouse traverses Preview. The immediate causal transition is directly observed, not inferred from the final route. The default recorded-file generation in `scripts/e2e-integration.mjs:163–168` includes `crop=608:240:32:0,pad=640:360:0:120:black`: the video is moved downward. Its actual tracked markers cover the lower strip. The failure belongs to the same simultaneous-input class as AUTH27, not an entitlement or absent-camera failure.

## Alternatives

- Incorrect mouse target: contradicted by the projected native Issue hit and trusted pointer coordinates; Settings was selected before pointerdown.
- Issue renderer/website failure: no chooser or website action was reached. Source actions are distinct, and prior genuine guest IWER exercised this flow. Do not claim a new chooser regression from this trace.
- Missing camera/CV: contradicted by actual production video and5 poses, plus the autonomous native hand selection.
- CPU admission: all72 owned threads were verified8–15, group16GiB/swap0, immediately before context at08:16:39.157230. Post-context affinity/performance remains unmeasured.

## Why the earlier correction did not prevent this

AUTH28 used a separate genuine0.8-second neutral reframe86bd5d62 for account-only captures and passed172/172. Flat30 deliberately used the normal13.8-second motion recording81485812 needed for gameplay calibration. The neutral account clip was not claimed suitable for a full workout. No new correction or blind retry of this flat failure has occurred. Do not weaken the Issue guard, rush around dwell, disable camera wrists through state writes or import next-release gesture behavior.

## Unknowns

A full-motion genuine reframe that keeps wrists clear of menu controls while preserving full-body/T-pose and gameplay movement has not yet been selected or exercised. An offline frame/decode review can establish real recording provenance and retained motion, not actual CV/calibration acceptance. A new approved single original guest case must establish those facts. Final camera matrices and continuous CPU behavior were not measured.

## Minimal reproduction

The returned flat30 attempt already supplies the reproduction: actual normal recorded camera, native Setup→Home→Daily→Flow, then mouse Issue while the recorded wrists dwell on Settings. Do not spend another browser run merely to repeat the known transition.

## Proposed verification and recommended smallest correction

Prepare one input-only real full-motion reframe candidate, not a product/driver/default/SDK/guard change. Preserve the complete actor motion/T-pose, output640x360/yuv420p/15fps, and inspect real frames plus full decode. Obtain C4's routine approval and a NEW Center GO/C4 native assignment before any remote transfer or browser. Re-run the existing original guest flat first-vertical case once. It must pass Issue/Options/explicit Play with real production CV, actual calibration, natural Between/Pause/Resume/Results/Home and strict errors. No forced route, camera stop, synthetic/frozen pose, timer readiness or alternate acceptance runner. Existing Input Settings returns to Webcam/VR Setup; it supplies no observed Mouse-only choice, so do not invent one.

## Resource return before analysis

C4 actual native claim367b1c2f3c504564afe87df1ced8f904 was assigned for the NEW08:15–08:40 window. Owner345 used the existing absolute Node/helper and normal recording; both original remote hashes matched. Invocation5723ef5d21064611a9513ba1f72b893c. Both all-thread checks passed before any context; final08:16:39.157230. Exact automatic unit stop0 and normal ControlExit0 ran08:17:25. Jobs345expected143/347expected255(controlExit0)/348exit1 are collected. Independent NEWSSH08:18:18.096915 proved all six exact PIDs2585478/2585497/2585499/2585500/2585516/2585521, group and profiles absent; inactive/dead/MainPID0; remote43037/5173 refused111. Local08:18:18.129622 proved43931/5301 refused111 and qa30 absent. C4 ACTUALLY released08:19:10 and cancelled fallback. First product-log read08:19:38, after release. No resource, token, retry or continuing GO remains.

## Debugging record

Problem: Original flat first vertical leaves Preview before Issue selection.
Observed symptom:27/28FAIL45s; issue-back absent; actual Settings failure image.
Root cause: Real recorded camera wrists consume Settings at26.986s before Issue mouse pointerdown27.050s.
Evidence: Returned native arming/consume/route and trusted pointer timeline; real PNG; webcam/chrome/Issue source actions.
Failed approaches: No flat correction attempted; successful account-only neutral clip was intentionally not reused for gameplay.
Corrective action: Propose one genuine full-motion input reframe; retain product and original guards.
Verification test: One existing original guest flat first-vertical with real CV/calibration and all required downstream flow under NEW approval/GO/assignment.
Related components: scripts/e2e-integration.mjs; src/menu/webcam.js; src/integration/app.js; owning Round5 plan.
Remaining uncertainty: Candidate selection and actual full-motion CV/calibration remain unproven.

## Flat31: lower-strip conflict cleared, upper Account chip selected instead

### Failure and expected behavior

The original frozen guest case on product9d78/driverd347/testb1d5f9a5 now passes42/43 checks in53seconds. It reaches genuine video readyState4/CV4poses, Home, Preview, Flow, Issue Back and the offensive canonical website handoff with no opener/token/form submission. It fails `native part issue-broken is ready` on the next chooser visit. No Play, calibration, Between or Results is certified. The unchanged case should remain in Preview, select Issue and then the broken-content category.

### Actual causal evidence and execution path

Parent first read the full47-line `.tmp/013-flat31-capture.log` after08:59:16, AFTER C4's ACTUAL owner release08:58:17. Returned directory `.tmp/integration-e2e/local-20261204-135436/`; parent read metrics and the native timeline and viewed the actual1600x1000 failure PNG, SHA6f1b5c16e8677db2d078cfe96d08dd9d970f9953ff5d528b3514b574089ae0f6. The image shows Account with tracked wrists around(1433,123)/(1541,125), not Settings or the Issue chooser.

Native JSON lines6785–6865 show an unblocked/live/fully shown `account-chip#0:81` arming from34.8713s, then consumed35.435s with route becoming Account. The camera hover slots identify Issue and Account, with no ray. Trusted mouse moves to the genuine Issue target at35.421s; pointerdown35.617s is later and already sees Account (lines1570–1601). The new camera selection therefore precedes the intended mouse action. `src/integration/app.js:477–481` explicitly wires the account summary to `showAccountPlace()`. The video drives camera wrists continuously as described above.

### Diagnosis, alternatives and failed approach

The input-only f68f reframe resolved the observed bottom Settings interference far enough to pass the previously failing Issue Back and an actual website handoff. It moved raised wrists into the upper Account chip, causing a second simultaneous-input conflict. This is directly observed, not a newly inferred Issue handler or auth defect. Correct mouse coordinates and successful first chooser/Back/offensive handoff contradict a general Issue handler failure. Actual camera/CV frames contradict absent-camera failure. All owned threads/memory passed both admission checks; this is not an observed CPU admission failure. This attempt does not prove gameplay suitability.

The prepared full-motion image occupied y32–248 of360 pixels. Avoiding only the bottom strip was insufficient: the entire raised-to-lowered wrist range must also clear the upper Account chip and other right-side interactive controls. Six sampled source phases were a preparation check, not an actual native landmark bound or menu acceptance. No reference, assertion, source, default, SDK or product guard was changed to excuse this failure. There was no retry or hidden camera stop.

### Remaining uncertainty and discriminating next check

A further candidate must be derived against BOTH upper and lower native chrome bounds, not guessed from the final pose alone. Retain every original temporal phase and all available actor pixels; never manufacture missing feet/fingertips, clone poses, insert a neutral prefix or bypass real CV/calibration. A smaller uniformly scaled actor/right-side placement may clear the controls but could reduce CV accuracy or fail genuine calibration. Offline pixel bounds cannot certify production landmarks. Only a separately approved new original case can establish that boundary. No further candidate or code change has been made yet.

Independent approved fidelity work also found that original11-playlist requires Premium, while the returned Preview images are guests. These pairs are INVALID, not product FAIL. The minimal separate capture is genuine paid Daily→Preview before Play in both modes using the proven account-neutral input and existing account case/observation mechanism. Such later work must not add contexts to the completed flat31 GO or silently change its frozen driver.

### Resource return and operational correction

C4's NEW actual LIVE claimaf5e2b1fa2ec4100be3891aa33675862 (owner43415, aerobeat16GiB/gpu=false, created13:50:43Z) was assigned for Center's08:50–09:15 window. Its full receipt arrived08:51:41; only then and after08:50 did the owned clip transfer/start run. The copied f68f clip and existing helper4852 remote hashes both passed. Exact unitflat31/invocation7f7de3b1418d43f6bb931ee0594d5b07. Both all-PID/all-thread8–15 plus16GiB/swap0 checks passed before the original driver was admitted08:54:35.844240, before latest08:55.

Driver372 exited1. Exact automatic unit stop0 and ordinary qa31 ControlExit0 completed08:55:29. Jobs364expected143/370expected255(controlExit0)/372exit1 were collected. First independent check correctly found all six PIDs/group absent but stopped because it over-specifically expected inactive/dead; the helper actually exits143 and leaves terminal failed/failed/MainPID0. A fresh complete NEWSSH check08:57:17.365975 proved exact PIDs2594470/2594482/2594484/2594485/2594501/2594506, exact group and all owned profiles absent; terminal failed/failed/MainPID0/Result=exit-code/ExecMainStatus143 retained honestly; remote41061/5173 refused111. Local57:17.404968 proved43931/5301 refused111 and qa31 absent. No failed-state reset or running-resource waiver was used. Done went to C4+Center08:58:10; C4 ACTUALLY released08:58:17/cancelled fallback BEFORE first product read after08:59:16. No process, token, resource, continuing GO or retry remains; the new owned71MB recording/cache is intentionally retained.

### Compact debugging record

Problem: Full-motion camera input interrupts the original flat mouse journey.
Observed symptom:42/43FAIL53s; issue-broken absent; actual Account failure image.
Root cause: Genuine camera Account consumption35.435s before Issue mouse pointerdown35.617s.
Evidence: Actual PNG, full capture/metrics and native arming/consumption/trusted pointer timeline, actual account action source.
Failed approach: f68f cleared lower strip but raised wrists reached upper Account control.
Smallest proposed correction: One input-only reframe whose full motion clears BOTH chrome bounds, with unchanged original CV/calibration/flow guards; approval and actual new case still required.
Separate next fidelity step: Correct paid Preview pair via existing account capture, never guest-to-Premium fabrication.
Unknowns: Further candidate geometry, real CV reliability and actual gameplay calibration remain unproven.
