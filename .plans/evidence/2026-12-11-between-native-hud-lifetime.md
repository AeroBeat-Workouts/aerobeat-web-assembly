# Shared Between native score HUD suppression

Owner: a6f7a0b1 under Parent467; Bead0ruxr.9. Approved: existing Root index/test/evidence only; no app/runtime/hands/C19. Existing read-only debug: .tmp/hosted-between-legacy-hud-debug.md.

## Before-edit diagnosis

Observed human webcam Between/Up next shows old Combo/Score/Multiplier overlay. Source maps those labels to native aero-flow-hud (.flow-hud), not C19 XR world HUD. Root feeds native score continuously. CSS forces display:flex!important and hides it only with data-hosted-native-hud-hidden or calibration class. Shared integration requests suppression, but releaseHostedVr resets the transient hide attribute and HUD visibility, and playInHosted/playInHostedVr reset them on attach. Between can outlive the renderer host; the DOM score presenter does not share that lifetime. This source-demonstrated mismatch explains why host cleanup can uncover the legacy DOM overlay. Actual browser computed style still belongs to2802's new-artifact check.

Expected: shared integration owns score presentation in Playing/Between/menu. Native standalone score HUD and shared/native readiness/loading must remain unchanged. Existing data-integration-hosted marker already declares integration ownership independently of short-lived hosted renderer handles.

Alternatives: C19 world overlay or stale artifact could resemble score HUD; actual DOM/computed-style sample distinguishes them. Do not edit another renderer or add fallback UI. Existing29 source tests pass but deliberately expect host release to restore standalone defaults; they omit the integration marker lifetime.

## Smallest correction

Extend the EXISTING native score-HUD hide CSS selector with :host([data-integration-hosted]) .flow-hud. Integration ownership then suppresses only that legacy DOM score presenter through park/release/reattach, regardless of transient hosted hide flag. No new state, flag, lifecycle helper or changes to native cleanup defaults are needed. Existing readiness checklist/loading, renderer signs/feedback, actual shared HUD and standalone (no integration marker) are not targeted. This is simpler and narrower than retaining renderer-host suppression flags across multiple cleanup/attach paths.

## Verification

Added2D/VR release/Between/next-attach coverage using actual Root methods and existing integration marker, with the exact scoped CSS contract. Hosted HUD31 plus recording9 and pause8 =48/48 PASS; JSDoc/import/component checks, node --check src/index.js and git diff --check PASS. No source lifecycle methods changed: existing standalone release/attach/default-visibility tests remain green. These are source-only checks. Parent rebuild then2802 samples Between game integration marker, transient hidden marker, hosted handle absence, aero-flow-hud DOM text and computed display:none. Do not call source tests browser acceptance.

Debug record: Problem=legacy native score HUD reappears on shared Between. Evidence=human symptom + native CSS and host-release/attach reset path. Cause=DOM shared ownership outlives native host flags. Prior approaches=no fix attempted. Correction=existing integration marker added to existing score-only hide rule. Remaining uncertainty=actual computed DOM proof on new artifact.
