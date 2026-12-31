# Remove Seated play selection

Status: in progress
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733
Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1
Bead: aerobeat-web-assembly-x9vy5 / GitHub #2467
Dependency: aerobeat-web-assembly-iv6ki (fixture repairs supplied by 1916 as 5ef7817a0; included in this branch)
Branch: fix/06f3-remove-seated
Goal round cap: Maximum safe integer

## Current decision and next check
Derrick approved final installation at 4:44 PM ET through bb75: “since it's just removing a modifier that is easy to approve sight unseen.” The branch is restacked without conflict on publisher's portrait/full-grip parent 1b58f5fabef0cbc8bd4462f216a58a42c61d4818 (UI 2fccf3c6b02c15c044c522f3c8cb17660dc59ca9). Six suites rerun on that parent pass: 390 passing, zero failures, one optional skip; /tmp/06f3-grip-parent-six-suites.log. Earlier actual desktop/stereo evidence and fresh review remain attributed to the older local build, not relabeled as this build. Next: publisher builds/installs this queued branch, then native Latest Game desktop/stereo migration checks. Start nothing on Chip until bb75 releases the quiet window. Latest UI and physical Quest are not in this slice.

Derrick approved this slice December 27 through bb75. Full-grid single-hand behavior was separately approved at 4:44–4:48 PM ET and is tracked in content Bead aerobeat-web-content-umq and .06f3-full-grid-content/.plans/2026-12-27-full-grid-onehand.md. One-arm calibration remains proposal only. Backend3 confirmed Seated is a runtime-only transform: no backend generation jobs exist to stop, and no server chart objects need deletion.

## Tasks
1. Complete: established installed integration source, claimed x9vy5 and pushed plan checkpoint cc301483d before product edits.
2. Complete: researched single-hand column collapse and three calibration choices; proposals sent to bb75, no implementation. Research child 4e037b95 finished read-only.
3. Complete: removed Seated menu/request paths and normalized old choices to standard. Regression child 433b87cd committed six test suites as 3ee41cf49; parent committed product/docs e2f6e3bb1. Both pushed.
4. Complete: actual before/after desktop and stereo IWER captures, native local checks, pixel comparisons and fresh independent artifact review.
5. In progress: final grip-parent restack and source rerun complete; publisher handoff ready. Derrick approved installation. Await publisher install and Chip quiet-window release, then verify Latest Game, update records and close/push.

## Validation and gates
Use existing project tests and real integration build. Default visual tolerance is 5%; intended removal is the approved delta. Captures remain candidates, not approved goldens. Preserve native controls, scoring and clocks. No new proof framework or feature flags. Source checks are not installed acceptance. Physical Quest and live webcam body feel are not claimed by IWER checks.

Chip slot 1 is assigned by bb75 for builds/browser, one browser at a time and load below 5. At 4:43 PM ET bb75 began an approximately 45-minute quiet window for publisher installs: start nothing on Chip until bb75 explicitly ends it. Do not use Spark B. Slot 1 is reserved tomorrow 5:00–10:30 AM ET for 4a82.

Acceptance rows will be maintained by this session in acceptance_tracker: seated-client-local, seated-layout-local, seated-installed. Historical completed rows remain unchanged.

## References
- README.md
- .plans/2026-11-30-aerobeat-verification-standard.md
- aerobeat-docs/docs/architecture/generated-chart-service-api.md, December 12 decisions: server-owned chart processing and cached variants.
- Derrick December 27 decision: remove Seated because crowding blocks the view; seated athletes use standard charts and other modifiers with calibrated grid size.

## Documentation
Correct any affected user-facing Seated instructions. Record the behavior change and proposals in this plan. Backend service docs stay with Backend3; unrelated historical release records are not rewritten.

## Results
- Claimed x9vy5 with exact Lead session.
- Canonical assembly main has extensive foreign edits; isolated worktree protects them.
- Publisher supplied exact installed base and read-only Chip font27 supplier template. Isolated scratch: /mnt/dsh-volume/aerobeat-06f3-seated; no template writes, remotes or forwarded agent.
- Local Options suite passes 11/11. Exact pinned Chip dependencies installed successfully. Fixed six-suite run: 339 pass, 51 fail, 1 skipped. Original installed-base source/tests: 338 pass, the same 51 failures, 1 skipped. Failures are stale fixture bindings/expectations, not newly introduced by this patch. Follow-up iv6ki records them; full suite is NOT called green. Test child is checking the focused new assertions.
- Vite integration build of e2f6e3bb1 exits 0 after restoring exact fixed source. Dist: /mnt/dsh-volume/aerobeat-06f3-seated/game/aerobeat-web-assembly/dist-seated. Job bash-253 completed; no process remains active.
- Before capture bash-239 failed on a runner assertion: public preview snapshot does not expose lock state. Fixed runner inspects real native control locks. Replacement bash-242 passes desktop and genuine stereo IWER, errors empty, actual Seated row present. Parent opened both images. Retained /media/derrick/gambit-sdxc/aerobeat-06f3/seated-removal/before/. No physical Quest claim.
- Next command after bb75 releases quiet window: on Chip under shared flock/load<5, run qa-remove-seated-after.mjs with BUILD_DIR=game/aerobeat-web-assembly/dist-seated OUT=after, IWER_JS and CHROME as in before command. Do not run before explicit release.
- Both ordinary children finished. Hourly timer schedule-143 remains armed.
- Research: content runtime e447a7b maps one-hand targets into one column and mirrors opposite-hand placement. A future Flow fix must remove both geometry rewrites, preserve timing/direction and retain recovery thinning. Not implemented.
- Calibration proposals: explain existing selected-arm half-T; add a comfortable-reach sweep for athletes unable to extend; optionally reuse a compatible saved setup after live tracking validation. Fresh webcam selection currently still requires calibration. No new methods or comfort claims implemented.
- Tracker steward mirrored x9vy5 as GitHub #2467. Acceptance scope adds three required rows to the preserved 35 historical rows (38 total); own new rows pending.
- Test child compared all 51 failure diagnostic blocks against baseline: identical after excluding test titles/timing/source-line shifts and the intended seated expected delta. No new observed suite failure. Worker commit 85fe86435 corrects only changed case125's stale beatEffects:undefined expected property and case112's missing real helper plus unrelated scheduling/download spies. These local test repairs passed syntax/diff checks but runtime is pending quiet-window release. No broad fixture rewrite. Case112 provides no passing normal-Play proof until rerun.
- Quiet window was released at 3:59 PM ET. Jobs bash-292/294 were superseded and their exact remote queued flock processes terminated; collected outputs confirm cancellation before execution. Rebased job bash-317 later exited at the load guard before any tests/build/browser; absent output logs and observed Chip load 6.45 confirmed that phase.
- At 4:24 PM ET bb75 authorized bounded load polling after acquiring the lock: every 60 seconds, at most 45 minutes. Replacement build/capture job bash-331 uses that approach. No foreign processes were stopped.
- Pico six-suite job bash-334 exits 0: 390 pass, 0 fail, 1 existing optional skip, 391 tests. Used Node 22, sequential test concurrency, nice 19, systemd MemoryMax=256M/MemorySwapMax=0 and a read-only node_modules symlink to 1916's exact pinned .iv6ki tree. Retained /media/derrick/gambit-sdxc/aerobeat-06f3/seated-removal/rebased-six-suites.log. Rebase conflicts retain Seated:false, fixture beatEffects:true and explicit normal-Play completion/scheduling assertions.
- Job bash-331 exits 0: exact rebased Vite build and native desktop/stereo checks pass. Actual artifact build stamp is integration:0e7123b04127b4e1a49d1e346fb4fc66e9f578d3888e5c675fa45aec2a6a6481. Retained rebased-build.log and after-rebased/ screenshots/results under the same evidence root. Legacy Seated=true is seeded before boot; no Seated choice or saved key remains. No obstacles, No bombs and Early Spawn work; desktop reload preserves all three and unrelated paid controls remain locked. Media, POST and Workout are blocked, so this is menu proof, not playback proof.
- Parent opened actual after desktop/stereo PNGs and diff. Fresh independent reviewer c7944712-deca-4288-9e53-6854903dfb5c opened actual before/after PNGs, complete result JSON, diffs, runner and build/test logs: no actionable in-scope feedback. No edits or additional browser run. Actual stereo requires two views and a 1440x720 framebuffer.
- comparison/ contains diff images, side-by-side images and metrics.json. Raw changed pixels above intensity 16: desktop 12.586%, IWER 10.663%. The modifier editor intentionally reflows after removing Seated; before/after also differ in scroll position. Dynamic scenery/rays and version label differ. Selected unchanged header/side/navigation interiors are 0% changed in both modes. This supports preserved surrounding layout, not exhaustive full-frame 5% parity. Captures are candidate references, not human-approved goldens. bb75 has the explicit reflow explanation.
- Acceptance tracker at revision 809465 records two local x9vy5 rows passing and the installed row pending. The historical 35 rows remain unchanged. Do not treat 2/3 local-plus-installed slice progress as installed completion.
- Publisher handoff sent at 4:40 PM ET. bb75 permits queueing after portrait but requires Derrick's screenshot OK before final installation. Publisher now expects bwbkg ahead of x9vy5 as well; portrait proposed parent 8055996e546193bb114585185fdbe149da8db3fd/UI2fccf3c6b02c15c044c522f3c8cb17660dc59ca9 is therefore not final. No restack yet. Latest Game only; Latest UI remains held. Hourly timer remains armed. No browser/build job or ordinary child is running.
