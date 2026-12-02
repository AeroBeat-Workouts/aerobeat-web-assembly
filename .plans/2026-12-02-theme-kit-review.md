# Theme pilots: Derrick's flat-review fixes

Status: APPROVED requests relayed by Coordinator session-43415b9f on December 2, 2026, 15:03 ET. This is a bounded addendum to `.plans/2026-12-01-theme-kit.md`, not a new theme production plan.
Owner: theme-kit Lead session-92c70166. Shared menu runtime remains the menu themes Lead's source ownership.

## Current decision and next check

Implement Winter's observed snowfall and panel-layout fixes. Add shared preview camera rotation through the menu owner. Mock New Year's alternatives, but **do not choose or replace its production effect before Derrick picks**.

The current public copies are pinned to assembly `75f4d78`. Public E2Es are running on them during the explicitly allocated spark-b software window 15:00–15:55, own stop 15:50. Keep those public folders unchanged during that run. Prepare new sources independently; republish only the two pilot folders after testing and a coherent handoff. No 0.1.2 release-tuple change.

## Tasks

1. **Shared preview camera rotation — qemk.** Right-button drag and touch drag look around on every theme-demo page, like Aero. Reuse the existing drag-look behavior rather than copying a camera controller into every theme. Preserve menu target precedence, toy interactions, and XR head tracking. Coordinate with the menu themes owner. Check actual Winter and New Year's public pages: rotate through the panorama; ordinary target clicks/taps and snow drawing must still work.
2. **Winter snowfall cutoff — umps.** Extend the effect or fade its distant boundary smoothly. The snow and drawing themselves were praised. Keep their appearance and Quest budgets; no panorama regeneration. Worker owns scenery/shader files only. Parent updates the manifest after the independent art edit lands. Inspect actual flat playback at north and oblique headings.
3. **Winter panel padding — j4jm.** Use consistent inner padding. Exercise every panel type with common two-row text and retain all real demo text. Deliberate ellipses remain allowed for extreme fixtures. Worker owns art and focused fixtures; parent updates the kit checklist and manifest. Check real flat/VR panels and the reusable padding/two-row rule. Do not update golden baselines to erase the change.
4. **New Year's interaction proposals — zzjy.** Make two or three distinct, visible mock options suited to water and the city skyline at night. Keep the successful sky-click fireworks. Candidates may include warm floating lanterns, sparkler trails and small water-surface firework bursts. Label each clearly, show its interaction, and briefly explain the tradeoff. These are proposals, not approved design truth. Derrick picks before product implementation.
5. **Documentation and targeted publish.** Update kit rules and source READMEs for new behavior. Rebuild the two self-contained review copies from coherent pins, include camera runtime/model assets, and ask the bsgen publisher to sync only the two folders. Report real public screenshots/tests and give Derrick the revised links and mock choices.

## Live workers

Launched December 2 at15:05; native registry verified all three running. Snow coder `0d60c06e-52e1-4079-b67b-70f2e6f63fca`; art/padding coder `7e163694-f8b6-4dc3-9dcf-3ca2afd43712`; New Year's proposal coder `71a72571-a975-4950-8f6d-e96c59b73d13`. Public QA worker `53e7d6b0-0a1b-4ad3-a3a9-7e842eb92869` has the separate software slot. Shared-look ownership question sent to menu Lead session-f68f86c2; do not start a second runtime editor.

## Acceptance and source ownership

The live acceptance matrix stays in Lead session-92c70166's native tracker. Existing holiday rows remain unapproved; this addendum adds the observed review requirements without counting the already published candidates as acceptance. Source tests are not public or headset passes. Goldens remain candidates until Derrick accepts them.

Winter art and snowfall workers must not both rewrite `theme.json`; parent reconciles its asset hashes and download totals once. No pico browsers and no cookie authority. Shared Spark work is software-only and uses the assigned window; no worker makes a competing claim.

UI fidelity: New Year's options are **unapproved proposals**, not fidelity references. Existing pilot designs retain their parent-plan status. Record Derrick's selected option as the new design reference before production replacement.
