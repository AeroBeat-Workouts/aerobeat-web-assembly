# Remembered one-handed calibration

Status: combined revised screenshots ready for Derrick; installation held. Current partial built evidence reviewed at 10:33 PM ET on December 27.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733
Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1
Bead: aerobeat-web-assembly-l13tb
External issue: https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/issues/2475

## Current decision and next check
December 27, 10:58 PM ET: Derrick requested centered Calibrate on return pose, centered Webcam setup, and Preparing Webcam... (three ASCII dots) on download-later. 4e22 owns these changes and refreshed captures; installation remains held. Shell execution recovered from a known existing directory: the earlier ENOENT was a missing checkout directory, not an absent launcher. The incomplete checkout was absent and unregistered. Created a lightweight isolated checkout at .review/06f3-center-tests, based on combined39b78ae85. Pushed focused test commit cfeeb5512 to test/06f3-centered-headings and handed it to 4e22. It inspects actual shared-header painted alignment and midpoint for webcam pose, tracking and headset across phone, desktop and XR. Bounded onboarding run47/50: the three new tests detect left alignment in the currently staged old UI supplier (calibration.js:167). Existing47 tests pass. This is a regression handoff, not a claim that the new candidate fails; 4e22 must rerun with the centered supplier staged. Evidence: /tmp/06f3-centered-headings.tap. No product source edited and no browser launched by this lane. At 10:59 PM ET, 4e22 reported integration as814f20c2a with UIcfa7149 and50/50 presenter tests passing after staging the sole changed UI file from its committed archive, compared with47/50 on the old supplier. This is owner-reported source proof, not independently inspected fresh-build acceptance. Next: inspect refreshed actual captures, including host-supplied Preparing Webcam... copy. Do not substitute a rewritten injected tracking fixture for host proof. Screenshot acceptance remains open.

December 27, 10:33 PM ET: reviewed the current combined Assembly 4a729ba47 / UI 9660116 / entry hStlLsr- handoff. Derrick's 9:44 PM ET revision adds the shared Calibrate heading and larger instructions below the pose; the 9:47 PM ET request extends the choices to VR and AR. All four center27 platform logs were read. Phone and desktop each report 9/9; emulated VR and AR each report 8/8. Inspected current delayed phone Right help, phone/desktop Left selection, VR Left help in both eyes, AR Right selection in both eyes and the phone fresh-Home transition. No actionable selector/layout mismatch found. The Home still is mid-fade, not settled visual Home proof; the runner's route assertion passes. Current supplied measurement journeys use LEFT only. RIGHT selection is visible, but RIGHT-only capture on this revision is not supplied; older both-hand evidence below is historical. Owner records fresh reviewer f14e26b9 inspecting 14 stills and four logs with no actionable changes. No additional preapproval gate is added. Await Derrick's combined screenshot decision, then one publisher installation and both-hand Latest journeys. No physical-device or performance pass. Native tracker references updated to the current revisions; calibration rows remain invalid/pending rather than falsely complete. Evidence root: /home/derrick/.dsh/projects/aerobeat/.review/webcam27/center27, with adjacent center27-phone/desktop/vr/ar.log. No browser started by this lane.

### Previous direct-toggle implementation checkpoint
Derrick's new feedback via bb75 at8:39 PM ET supersedes the cycling button: use three direct options labeled Two Handed, Left and Right, exactly one selected, with friendly hover descriptions. 4e22 owns combined visuals and captures. This lane owns only scripts/e2e-radio-local.mjs and test/integration-onboarding-v2.test.js in .review/webcam27/combo27 (fix/webcam27-combined); commit explicit paths and4e22 pushes. Keep selectHand(null|'left'|'right'), acknowledged selection, remembered choice and native waiting/saving locks. Stable keys: ob-hand-two, ob-hand-left, ob-hand-right; obLabel and obSelected expose actual state. Combined scoped commit83414b9d5 changes only those two files. Against staged UIe4d7219, all221/221 focused tests passed (facade/profile/app/onboarding; /tmp/06f3-direct-toggle.tap), plus syntax/diff checks. No hover shim needed. Direct Right→Left→Two selection, acknowledged state, friendly hover strings, phone/desktop/XR geometry and waiting/saving/completion guards are source-covered.4e22 owns push and actual native webcam/stereo/hover captures next; this lane started no browser. No installation yet. The prior cycling-button evidence below is historical, not acceptance of the new toggle.

The final candidate is Assembly ebf5de127 with UI58ac03d06f0613d7f3cfd51cc7a4059a78c98947 (tree7bfc528546b62e6a3b6a433babb2d185f9816880). All212 focused tests and34 actual local-built checks pass. Fresh reviewer d6a80c0d-e3d6-4a94-b26a-e517fb07676d inspected all8 JSON files and22 original PNGs, including both stereo eyes: GO, no actionable in-scope mismatch. The report was read in full. Desktop/stereo screenshots were sent to the Coordinator at8:27 PM ET on December27 (message c1a7bf81-90ed-4149-8532-c69e3e4f3467). Coordinator direction at8:27 PM ET: Derrick is reviewing only4e22's combined redesign/toggle candidate. Do not present or install a second candidate. Final ebf5/UI58 handoff sent to4e22 (message98442275-2315-4fa8-9d41-d4b557d357ec) for confirmation; refresh its screenshots only if a missing visible delta is found. Await combined screenshot approval, then one publisher installation and actual Latest verification. **Do not install before screenshot review.** Seated's sight-unseen permission does not apply.

## Approved behavior
Derrick approved this follow-on through the Coordinator at4:57 PM ET on December27,2026, after full-grid chart proof.
- Bottom navigation cycles Two-handed (default), One-handed Left and One-handed Right.
- Remember calibration choice independently of workout modifiers.
- Show the selected anatomical arm in prompt/art. Accept only the selected webcam arm or VR controller. Keep head/shoulders visible.
- Skip corner checks. Preserve full symmetric four-column reach; no lane collapse.
- Remember arm choice, not webcam readiness: capture fresh each webcam load, even with saved metrics.
- Preserve native Home, manual/restored navigation, saving locks and hosted song-change safety.
- Preserve the current integrated calibration screen. 4e22's separate held redesign is reference/combined-preview work, not a replacement supplier pin.

## Tasks and actual results
1. Complete: current integration parent restacked, native capture/storage/UI implemented and pushed. Initial candidate4c12fef55/UIc697 passed selected-arm webcam and stereo journeys.
2. Complete: fresh first review found the hand selector disappears after20seconds without pose progress. Actual built delayed reproduction010729 confirmed it. Fixed the existing common footer: Back stays left and hand choice uses the vacant right action slot after the stalled hint. Ordinary selector remains centered. No second footer or settings system.
3. Complete: final212/212 facade/profile/host/onboarding checks pass in /tmp/06f3-calibration-wait.tap. Timed regressions cover action/nonoverlap on desktop, portrait and landscape. Manual VR body/progress remains retained.
4. Actual journeys and fresh independent review complete: exact build integration-DKvCEa7N.js SHA256 ca021aa7dd978386482d3b76b96c3bb2432d83220212a4fa89aa62872f4813b1. bash-599 passed LEFT/RIGHT webcam9/9 each and LEFT/RIGHT genuine IWER stereo8/8 each. Webcam tests deliberately wait22seconds before native selection and prove fresh capture after saved-profile reload. VR uses only the chosen controller and compares full-span/four-cell width to raw native grip/viewer geometry with1mm tolerance. No music generated or fetched.
5. Final independent GO and screenshot handoff complete. At8:29 PM ET,4e22 directly diff-confirmed combined9a53b83e0/UI29f5a05 already includes finalebf5/UI58 stalled footer. Combined HEAD5001b26ae adds the adapted stereo/webcam runner (no Next, same tested copy) and hand README guidance. No visible delta, so no screenshot refresh or second candidate. Coordinator informed. Pending: Derrick's combined screenshot approval.
6. Pending after approval: publisher integration, actual installed Latest journeys, final docs/Beads/commit/push. Do not call source/local-built proof installed acceptance.

## Final evidence
Base: /mnt/dsh-volume/06f3-proof/calibration-artifacts/
- radio-local-20261228-011311: LEFT webcam; includes waiting-choice, native cycles, remembered choice, measured/Home and fresh capture after reload.
- radio-local-20261228-011423: RIGHT webcam, same coverage.
- radio-local-20261228-011536: LEFT IWER; genuine two-eye screenshots and chosen-controller-only capture.
- radio-local-20261228-011618: RIGHT IWER, same coverage.
- First review of old webcam candidate: /mnt/dsh-volume/06f3-proof/calibration-webcam-review.md. Do not treat it as final approval after correction.
- Final independent report target: /mnt/dsh-volume/06f3-proof/calibration-final-review.md.

These use simulated MediaPipe input and IWER emulation, not physical comfort/headset evidence or a performance pass. Still images are candidates, not human-approved goldens. No new visual redesign is requested.

## Dependencies and records
4e2252c4 owns the separate webcam redesign. Its combined private preview9a53b83e0/UI29f5a05 (entryCWTuGmoj) passed the delayed LEFT webcam9/9. Once that redesign lands, its owning integrator must remove calibrationRun()'s entry camera-continue press and both Home fallbacks, asserting their absence instead; the current pre-redesign branch still needs them. It received the exact delta, delayed screenshot and existing Y4M/runner recipe. Neither lane has installation approval.

Diagnostic records: .plans/2026-12-27-calibration-build-diagnosis.md (genuine supplier objects repaired); .plans/2026-12-27-calibration-stereo-diagnosis.md (device-origin versus native grip test assumption, no product change); .plans/2026-12-27-calibration-wait-diagnosis.md (demonstrated20second UI omission and fix).

The session's native acceptance tracker owns calibration-webcam, calibration-stereo and calibration-installed. Final local webcam/stereo rows2/2 pass with current exact-build evidence and fresh review (revision886971). Installed remains pending until the single approved combined publisher delivery and real Latest proof. The whole tracker includes historical assignments; its aggregate is not this slice's completion percentage. Fullgrid-webcam/fullgrid-stereo/fullgrid-installed already pass installed evidence, independently reviewed; Content Bead aerobeat-web-content-umq closed and final records pushed a7e4e65. Historical rows remain unchanged.

## References
- README.md and existing integration calibration/onboarding tests
- ../.06f3-full-grid-content/.plans/2026-12-27-full-grid-onehand.md
- 4e22 Beads aerobeat-web-assembly-thfqw and aerobeat-web-assembly-41lzj
