# Theme pilots: Derrick's flat-review fixes

Status: APPROVED requests relayed by Coordinator session-43415b9f on December 2, 2026, 15:03 ET. This is a bounded addendum to `.plans/2026-12-01-theme-kit.md`, not a new theme production plan.
Owner: theme-kit Lead session-92c70166. Shared menu runtime remains the menu themes Lead's source ownership.

## Current decision and next check

Implement Winter's observed snowfall and panel-layout fixes. Add shared preview camera rotation through the menu owner. Mock New Year's alternatives, but **do not choose or replace its production effect before Derrick picks**.

The old public copies (`75f4d78`) completed both corrected full E2Es: Winter 28/28 and New Year's 27/27. The publisher freeze cleared at15:34. These passes predate the review fixes and do not validate them.

A revised two-folder review is prepared at `3c5690589d74b83712f9a74fc6701ec6868d7a01` on `review/theme-demo-pilots`. Publishing is held for the corrected padding fixture rerun; the New Year's mock browser check has passed. The explicit spark-b extension ends at16:25 ET, with our own stop at16:20. Only the two pilot folders may be synced. New Year's options are nested inside `new-years/options/`. No 0.1.2 release-tuple change.

## Tasks

1. **Shared preview camera rotation — qemk.** Right-button drag and touch drag look around on every theme-demo page, like Aero. Reuse the existing drag-look behavior rather than copying a camera controller into every theme. Preserve menu target precedence, toy interactions, and XR head tracking. Coordinate with the menu themes owner. Check actual Winter and New Year's public pages: rotate through the panorama; ordinary target clicks/taps and snow drawing must still work.
2. **Winter snowfall cutoff — umps.** Extend the effect or fade its distant boundary smoothly. The snow and drawing themselves were praised. Keep their appearance and Quest budgets; no panorama regeneration. Worker owns scenery/shader files only. Parent updates the manifest after the independent art edit lands. Inspect actual flat playback at north and oblique headings.
3. **Winter panel padding — j4jm.** Use consistent inner padding. Exercise every panel type with common two-row text and retain all real demo text. Deliberate ellipses remain allowed for extreme fixtures. Worker owns art and focused fixtures; parent updates the kit checklist and manifest. Check real flat/VR panels and the reusable padding/two-row rule. Do not update golden baselines to erase the change.
4. **New Year's interaction proposals — zzjy.** Make two or three distinct, visible mock options suited to water and the city skyline at night. Keep the successful sky-click fireworks. Candidates may include warm floating lanterns, sparkler trails and small water-surface firework bursts. Label each clearly, show its interaction, and briefly explain the tradeoff. These are proposals, not approved design truth. Derrick picks before product implementation.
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

Next, in order: rerun the corrected Winter padding fixture; obtain the publisher's targeted two-folder result; run the prepared real public Winter/NY look, drawing, launch and XR checks. Inspect oblique snow views. Run the existing scene textcheck for the8px inset and fixture integration if time allows. Optional Aero/Aqua/chooser checks follow the mandatory pilots. Stop and collect our processes/results by16:20; report cleanup to the Center before16:25. Actual headset/performance, refreshed candidate goldens and Derrick's design approvals remain outstanding.

## Acceptance and source ownership

The live acceptance matrix stays in Lead session-92c70166's native tracker. Existing holiday rows remain unapproved; this addendum adds the observed review requirements without counting the already published candidates as acceptance. Source tests are not public or headset passes. Goldens remain candidates until Derrick accepts them.

Winter art and snowfall workers must not both rewrite `theme.json`; parent reconciles its asset hashes and download totals once. No pico browsers and no cookie authority. Shared Spark work is software-only and uses the assigned window; no worker makes a competing claim.

UI fidelity: New Year's options are **unapproved proposals**, not fidelity references. Existing pilot designs retain their parent-plan status. Record Derrick's selected option as the new design reference before production replacement.
