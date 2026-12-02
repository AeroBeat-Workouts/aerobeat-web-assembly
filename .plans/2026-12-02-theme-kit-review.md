# Theme pilots: Derrick's flat-review fixes

Status: APPROVED requests relayed by Coordinator session-43415b9f on December 2, 2026, 15:03 ET. This is a bounded addendum to `.plans/2026-12-01-theme-kit.md`, not a new theme production plan.
Owner: theme-kit Lead session-92c70166. Shared menu runtime remains the menu themes Lead's source ownership.

## Current decision and next check

Derrick selected **New Year's option B, sparkler writing**, relayed by the Coordinator at16:10 ET. Implement that interaction in place of the Aqua-like ambient bubbles/rings, keeping sky-click fireworks and menu precedence. The selection does not approve the whole theme or its performance.

Derrick also clarified that Winter's sharp boundary is the **drawn snow trail**, not falling flakes: his hand outline ends at the finite draw surface near the bottom of the view. Fade that boundary smoothly or extend it across the visible floor. The first snowfall extension is not evidence for this newly clarified requirement. The two independent source workers now own these effect changes; the parent owns manifest reconciliation and publication.

The old public copies (`75f4d78`) completed both corrected full E2Es: Winter 28/28 and New Year's 27/27. The publisher freeze cleared at15:34. These passes predate the review fixes and do not validate them.

**Latest product state (17:43):** Winter's smooth trail boundary and shared preview look are published and their affected HTTPS checks pass. New Year's connected-glow patch `faa643b` is live in `14e6f78` from17:27:02. Both actual LOCAL and fresh HTTPS runs pass4/4 native checks:96live points, genuine release/fade/menu precedence and zero errors. The Lead opened the actual public PNG: the gold line bridges the old gaps. Required freeform actual/reference/diff/metric/token-N/A/residual artifacts are in `results/public14e-glow/fidelity.md`; advisory ROI diff23.082%, RMSE0.21359, not a5% exact-tier verdict. Finding5igm is closed. Whole-theme approval remains open.

**Latest QA and next decision (18:34):** The full New Year's LOCAL-BUILT contrast inventory now passes:154exact configurations,1,974measurements and no failures. The Lead independently checked the complete roster and thresholds. The full corrected public picker39 test passes every flow/API check and all8viewport/DPR cases, with0.00px worst wrist alignment. ROOT's completed original native mouse/touch observations meet the actual API contract; the diagnostic incorrectly required an unrotated `looking` flag while asserting rotation. Raw failed checks remain intact. A corrected mouse rerun passes; its touch continuation was stopped by the guard, not called a full machine pass. See the recorded-flow assessment below. Whole-theme, camera, manual-layout and real-performance gates remain open.

**No active Spark allocation:** The17:55–18:30 window is returned. All jobs343/346/347/352 are collected; actual inspection18:24:30 found no live owned Node/browser processes. Center received the return report18:26, before18:30. No GPU, extra core or parallel browser was used. No further remote tests may start without a new grant. Only the two pilot folders were published; the latest patch changed two New Year's files. No model/root/tuple changes. Earlier allocations/results below are history, not current permission.

## Tasks

1. **Shared preview camera rotation — qemk.** Right-button drag and touch drag look around on every theme-demo page, like Aero. Reuse the existing drag-look behavior rather than copying a camera controller into every theme. Preserve menu target precedence, toy interactions, and XR head tracking. Coordinate with the menu themes owner. Check actual Winter and New Year's public pages: rotate through the panorama; ordinary target clicks/taps and snow drawing must still work.
2. **Winter drawn-trail cutoff — umps, clarified16:10.** Fade the finite stroke texture's boundary into plain snow, or extend the drawable floor. Keep the interior hand drawing and resource budget. Worker owns shader/source checks; parent reconciles the manifest. Check real flat far/side edges and VR near/side edges. The earlier far-particle extension is retained but does not fulfill this clarified task.
3. **Winter panel padding — j4jm.** Use consistent inner padding. Exercise every panel type with common two-row text and retain all real demo text. Deliberate ellipses remain allowed for extreme fixtures. Worker owns art and focused fixtures; parent updates the kit checklist and manifest. Check real flat/VR panels and the reusable padding/two-row rule. Do not update golden baselines to erase the change.
4. **New Year's selected interaction — g7sc, following completed zzjy.** Three proposals were delivered and passed20/20 actual public checks. Derrick chose option B at16:10. Implement white-to-gold-to-ember sparkler writing, roughly2s lifetime and a quick-tap star burst. Remove the Aqua-like ambient balloons/ripples, not the menu's backing panels. Keep sky-click fireworks and target precedence. Delivered source30a5435 passed actual shader/mouse/touch/XR checks; input-only fixture0ea0af1 and glow-only refinementfaa643b are also validated at their affected boundaries. Public14e has the approved connected glow; g7sc and5igm are closed. No whole-theme design or performance acceptance is implied.
5. **Documentation and targeted publish.** Update kit rules and source READMEs for new behavior. Rebuild the two self-contained review copies from coherent pins, include camera runtime/model assets, and ask the bsgen publisher to sync only the two folders. Report real public screenshots/tests and give Derrick the revised links and mock choices.

## Live workers

The snow, art, proposal and kit-doc workers have delivered their source changes. Art worker `7e163694-f8b6-4dc3-9dcf-3ca2afd43712` also delivered a fixture-only correction after the first real canvas run. QA worker `53e7d6b0-0a1b-4ad3-a3a9-7e842eb92869` owns the serialized software checks. Menu Lead session-f68f86c2 owns the shared controller and supplied the focused public look/XR scripts; its separate QA worker must not start a competing browser.

## Verified results and exact continuation (15:53 ET)

- **Original public review:** actual HTTPS Winter 28/28 and New Year's 27/27 pass. The runner is corrected `c295f45`; served index, manifest and runtime bytes matched `75f4d78`. Results are in `.review/spark-b-2026-12-02/public-75f4d78/results/` in the project root.
- **Camera:** the real public production CV service ran and moving wrists aligned at0px. Neither recorded-camera test selected a pilot target. Winter also produced29 rather than the required30 poses. These gates remain failed, without waivers. The recording was made for Aqua; the target-hold miss is not an established product bug.
- **New Year's earlier return failure:** source `1b9fa41` flow and XR both passed. The balloon returned enabled and poppable after4.40 menu seconds,8.71 wall seconds and44 frames. The earlier8-wall-second assertion was too short on software rendering; product timing was not changed. The obsolete public bug warning was removed from the prepared copy, while the candidate/unapproved notice remains.
- **Revised Winter canvas:** the first real run correctly rejected the action fixture because “Winter Evening” fitted one title row. This was not a clipping defect. Fixture-only `1c0a0c4e990f8db75e817bc89550443f70350ed7` uses “Winter Evening Collection” for all four actions. Strict two-title-row and two-subtitle-row assertions are unchanged. The focused real rerun passed75 cases at15:59, checking32px inset, no common/demo cuts or overlaps and unchanged1.5x sampling. Results are in `newbatch-5779bb1/results/padding1c0a0c4/`.
- **New Year's proposals:** source `878f8b3`, integrated on main at `4b23685`, offers wish lanterns, sparkler writing and harbour fountains. Actual Chromium passed20/20 interaction checks with no errors. Browser screenshots are under `.review/spark-b-2026-12-02/newbatch-5779bb1/results/mock-options/`. No production option is chosen.
- **Kit rules:** pipeline main `33a3b72` calls the existing Winter `checkPadding()` helper, rather than requiring another fixture protocol. It keeps25 checklist lines. Art checks use32 design-px padding; the separate scene check uses an8 design-px inset. Every text label and icon, including every labelled round bubble, must have the theme's own backing inside the element. White is Aqua's style, not a universal colour. Contracts `8eaa01e` documents this; its full `npm test` passed.

Prepared review source: Winter product/art/snow/caller `319dbc7` (the later `1c0a0c4` changes only its test fixture), New Year's `4b9b731`, and clean assembly `fce36ee` containing shared helper `f60130b`. Both camera runtime/model sets are present. The public artifact is `3c56905`.

Continuation updated16:23: corrected padding75 cases and public proposal20/20 checks have passed. Actual scene textcheck found no overflow/off-panel text and426 boxes clear of the8px inset; its sole dropped-copy finding was Play misidentified as a Playlist prefix. Matcher fix `2d6fef0` passes83 unit tests and needs the focused real rerun.

The shared controller's actual native missing-query failure was fixed by `c4d8cb5`. On public `194dd1d`, all four required Winter/NY flat-look and XR executions now fully pass: native rotation, resets, target precedence, crossing guards, Winter mouse/touch drawing and fade, NY sky launch without drag-launch, and XR offset/headtracking/exit. QA corrected its scenery origin to require the actual canvas—the old NY point hit an HTML banner—and serialized only needed surface flags instead of a circular entity. No product workaround or assertion was removed. Earlier failed/incomplete logs remain preserved. Actual native Winter north/NE/NW frames were captured, but are not proof of the new drawn-trail fix. The old16:20 guard cleaned up; new work uses the explicit16:55 Center allocation, ownstop16:50.

**Published and checked:** both new-effect folders are live as `09c2fd1cec366e78a5f96f6b5b41132216d593a6` from16:53:18ET. Sources are Winter38ea106, NY30a5435 and runtime/tooling2d6fef0. Actual HTTPS New Year's checks pass9/9; Winter boundary checks pass4/4, with zero errors. The source builds additionally pass full NY tracked-XR and6Winter flat/VR/interior strokes. NY's old336px/25-roundtrip mouse fixture aged out its barely22possible points; input-only0ea0af1 preserves all assertions/lifetime/clock and passes the full flow with71live points. g7sc and umps are closed; this is not whole-theme approval.

The Lead opened the public writing and boundary images. Required freeform B artifacts are in `.review/spark-b-2026-12-02/newbatch-5779bb1/results/public09c-B-fresh/`: `fidelity.md`, actual released-writing/sky-park PNG, advisory ROI diff and metric. Advisory diff13.506%, normalized RMSE0.17016; exact typography/spacing/radius tokens are not applicable to this concept. Actual glow is visibly beaded rather than the mock's connected line. That below-tier visual difference is recorded in **5igm** for Derrick's decision, not hidden or called an exact match. Existing menu backing and sky fireworks remain. No golden was rebased.

Center explicitly extended the SAME3software-only spark-b cores at16:44 through17:15ET; final ownstop17:10, guard17:09:30. QA53 completed the corrected actual LOCAL-BUILT Winter38 textcheck: checklist23/24/25 allPASS,134demo/169longtexts with0overflow/dropped/floating,426scene boxes clear8px and75/75artpadding cases (13assertedtwo-row cases,32px inset). This is not HTTPS text measurement. Aqua/picker are explicitly deferred. All jobs are collected; actual owned-process inspection17:07:19 found no live Node/browser tests, and Center was notified at17:08. No more remote work is authorized by this finished slot. Actual results are in `results/public09c-visible/`, `results/public09c-winter-edges/`, `results/effects0ea-test-flow.log` and `results/textcheck2d-winter38/`. The native acceptance tracker currently has10/16required passes (62%); it is not a claim of new-release completion. Physical-headset/performance, remaining contrast/goldens, gallery/gameplay integration and Derrick's full-theme approval remain open.

**Next bounded continuation, approved17:14:** Coordinator directed fixing5igm's beaded glow into a connected trail and delegated booking the remaining Aqua/picker and NYcontrast checks. Spark Center explicitly granted a NEW17:20–17:50ET window, spark-b, software-only3cores/singlebrowser, reusing the owned scratch. Ownstop17:45; report complete by17:50. Coder71 is preparing the smallest shader glow-width change locally; no remote work before17:20. QA53 will check that actual render, Aqua/picker and NYcontrast serially, then targeted publication/affected public smoke. Real performance waits for Quest2 or3080 through Derrick's playtest; it is not inferred from software results.

## Acceptance and source ownership

The live acceptance matrix stays in Lead session-92c70166's native tracker. Existing holiday rows remain unapproved; this addendum adds the observed review requirements without counting the already published candidates as acceptance. Source tests are not public or headset passes. Goldens remain candidates until Derrick accepts them.

Winter art and snowfall workers must not both rewrite `theme.json`; parent reconciles its asset hashes and download totals once. No pico browsers and no cookie authority. Shared Spark work is software-only and uses the assigned window; no worker makes a competing claim.

## UI fidelity: selected sparkler concept

Derrick approved option B's interaction concept, relayed16:10 ET on December2. The mock's controls, captions and dashed menu outlines are diagnostic UI, not a production-screen design. Options A and C remain unselected. The new effect has implementation freedom in the real3D scene; this does not approve the rest of the theme.

```yaml
ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly
    files: [design/theme-demo/new-years-options/index.html, design/theme-demo/new-years-options/background.jpg]
    approved: 2026-12-02
    revision: 1
    source: 878f8b3, option B; 155b5a5 only qualifies unmeasured hardware cost
  viewports:
    desktop: {width: 1600, height: 1000}
  states:
    - state: sparkler-writing
      tier: freeform
      mockup: {file: design/theme-demo/new-years-options/index.html, anchor: '#c, option B'}
      drive: Native drag below skyline, release, observe white-to-gold-to-ember fade; tap for star burst; retain sky fireworks and target precedence.
      selectors: {effect_canvas: canvas}
  real_app:
    build: New Year's theme source; actual rebuilt review candidate, not the2D proposal page
  human_gate: Before declaring the theme approved; publishing review candidates remains authorized.
```

Capture the selected mock and actual effect on the same host at the canonical viewport. Keep the source/reference/real screenshots, an advisory diff and metric, a parity table explicitly marking non-applicable freeform tokens, and residual differences. Do not claim a fidelity verdict without that artifact set. Existing full-theme golden and performance gates remain unchanged.

## 17:46 checkpoint and next execution window

Evidence root: `/home/derrick/.dsh/projects/aerobeat/.review/spark-b-2026-12-02/newbatch-5779bb1/`. Short `results/…` references are relative to that directory.

The17:20 window is finished. Every owned job325/327/329/335/338/339 is collected; actual Spark inspection17:42:04 found no live owned Node/browser/server processes. Center was informed17:43. No GPU or extra browser/core was used.

- Actual public14e connected-writing4/4 passes;5igm closed. Complete freeform artifact set is `results/public14e-glow/`. SourceFAA and public14e are pinned separately, not conflated.
- Actual Aqua mode passes15assertions (17loglines), including full360° native RMB, touch, reset and crossing-target guards. The earlier wrong Aero-mode runner on Aqua is preserved as a fixture mismatch, not called a product regression.
- Picker615 remains unwaived FAIL/incomplete: stale13-target expectation versus legitimate14, followed by180s cap after3/8viewport cases. Menu owner fixed ONLY the fixture in39aca963: exact14NAME roster including always-registered disabled/offscreen ExitVR; every old assertion retained. Corrected full real rerun is still required.
- NY contrast is INCOMPLETE:42flat configurations,24distinct text lines,0observed fails, worst9.50:1 against4.5. No VR or icon coverage; cancellation143 is not a text-contrast defect. Retained partial data/captures are in `results/nyfaa-contrast-full/`.
- Actual LOCALNY textcheck exits0 with23PASS /24MANUAL /25PASS, not three passes.93demo/98long texts,0overflow/dropped/floating,21proper ellipses; every text has its own opaque canvas backing. No NY padding helper exists, so common two-row/art inset and icons remain manual/unmeasured. Preview/no-UI differs1.4/255 versus139.5withmenu. Source result: `results/nyfaa-textcheck2d/run.log`.

Center explicitly granted the NEXT window17:55–18:30ET: spark-b, software-only3cores5–7, SINGLEbrowser. Ownstop18:25, hardguard18:24:30; complete report by18:30. No remote work before17:55. QA53 should run the existing full NY154-configuration contrast FIRST, with enough time for all flat+VR states, then full corrected picker39aca963 with360–480s budget and all8viewport/DPR cases. Do not repeat completed glow/textcheck/Aqua tests. Existing captured states can support manual review; do not add an unrequested NY padding abstraction merely to turn MANUAL green. Real performance waits for Derrick's Quest2/3080 playtest.

Native acceptance belongs to Lead session92c70166. Updated functional evidence belongs to `newyear-theme-build` and `preview-drag-look`; remaining tool/performance evidence belongs to `pipeline-tools`; latest writing evidence is in `ny-sparkler-writing`. The tracker, not this plan, owns live percentages. Whole-theme/golden/gallery/human gates remain open.

## 18:34 results and exact continuation

- **Contrast:** The900s run stopped at152/154, with no measured failure. Its raw124timeout and partial data remain in `results/window1755-contrast/`. The unchanged tool then ran only the two missing VR More skies, each nonempty, exit0. `results/window1755-contrast-missing2/combined-contrast.json` holds all154unique configurations and1,974measurements, with no missing or unexpected case. The Lead independently asserted the exact2views×11states×7skies roster and every recorded minimum against4.5:1. Worst first-percentile ratio is4.976010:1; the more conservative absolute minimum is4.888587:1. This is sourceFAA/runtime2d LOCAL-BUILT, not HTTPS or physical performance.
- **Picker:** `results/window1755-picker/run.log` has46lines, ending PASSED/exit0. The Lead read them all and opened the actual public Aqua PNG. All8viewport/DPR cases pass with0.00px worst wrist alignment. Exact14target names, disabled/offscreen ExitVR, real ray API, switching, holds/rest gate, persistence/reload/fallback, listener stability and single canvas all pass. This does not prove production camera-only selection.
- **ROOT native gestures:** The original completed actual HTTPS run records both RMB and touch at yaw6.4°/pitch0.48°, unchanged home/theme, both resets0/0 and no errors. Two checks failed because the new probe incorrectly required `!looking` while requiring nonzero yaw. The actual getter is `Boolean(yaw || pitch)`. The Lead read the source getter, full recorded native sequence and raw states, then independently asserted the correct semantics. `results/window1755-root-look/assessment.md` records that product-behavior disposition. Raw failures are untouched. A fresh corrected run passes RMB/reset, then reaches the guard during touch; its124result is retained in `results/window1755-root-look-corrected/` and is NOT called a full machine pass. No synthetic state or replacement result was injected. Existing actual touch observations are sufficient for the functional assessment; no new slot is requested solely to change the diagnostic exit label.
- **Manual sample:** `results/window1755-contrast-missing2/manual-review.md` lists the actual flat/VR home, preview, Library, More and selected samples opened by the Lead. Back/Play icons and text have filled backing; empty decorative glass stays clear. This does not clear every long-content/padding variant. NY checklist24 remains MANUAL and icons are not included in the numeric text-contrast measurement. Do not invent a new padding abstraction to turn that status green.
- **Cleanup:** Jobs343/346/347/352 are collected, including the final124. Actual inspection18:24:30 found no live owned Node/browser processes. Center received the complete return18:26. Cleanup reminder43 was removed after actual cleanup. No parent jobs or live QA workers remain; cached models and scoped test artifacts are intentionally retained.

**Next:** Send this settled milestone to the assigned Coordinator and menu owner. The requested review fixes and their affected functional checks are delivered. Keep whole-theme, camera/physical-performance, remaining manual checks, goldens and gallery/gameplay approval distinct. Do not reopen completed source work or repeat full contrast/picker merely because a diagnostic fixture was wrong. If the Coordinator requires a fresh complete ROOT machine run, the corrected existing probe is ready for a newly granted short slot. Non-blocking decision `g93i` records the observed legacy Aqua footer backing question. No measured contrast failure is claimed. Any legacy Aqua appearance change needs separate review; do not silently extend this Winter/NY styling slice.
