# Cold VR zero-MediaPipe request regression

Approved bounded assignment December9 11:14, from Derrick/C4's10:46 requirement. Parent plan .plans/2026-12-08-daily-quest-p0.md; parent Bead aerobeat-web-assembly-fz8cg; claimed child aerobeat-web-assembly-raru4. Owner a841a042-9424-4e8c-8318-91e274d87cd0. First Bead create hit a transient shared Dolt lock; retry succeeded.

## Decision and next real check

Keep the existing VR preview-views feature scenario and recorder. Add one BrowserContext request observer immediately after context creation, before any page creation/navigation. Context events cover page and worker requests without assuming request.frame(). Match MediaPipe/tasks-vision/vision bundle/WASM/pose model/provider URLs. Record bounded safe host/path URLs and resource types, with exact match count even after detail truncation. Never retain URL credentials, query, fragment, headers or tokens.

The existing preview-views row must show zero requests from cold context creation through genuine native setup, same-account returning reload/calibration, first Workout and advancing real audio. Persist the same observation in existing row/native diagnostics. Other actual webcam paths may record requests but must not assert zero. No new cases/framework/dashboard/gates.

Existing flat first-vertical/account/workout mode explicitly chooses the webcam path (camera:true and native Use camera). Mouse/touch describes menu interaction, not a 2D controller source. Inspect existing controls invocation; report any missing genuine2D controller proof rather than forge Root input or relabel a webcam case. Actual webcam functionality remains separately required.

Real Quest deleted/multisample framebuffer failures are known, but IWER does not emulate opaque XR MSAA. Existing per-run console errors already fail noErrors; do not add a fabricated graphics proof or new GL gate. Record the physical/MSAA gap.

## Work and custody

1. Complete: one20-line exported observer, one cold-context hook, existing Preview row zero assertion after advancing audio, and existing native diagnostics persistence. Detail cap100 with exact match count/truncated, safe URL cap512. Row fields mediaPipeRequests {count,requests:[{url,resourceType}],truncated} and mediaPipeRequestScope. Native JSON has mediaPipeRequests and explicit graphicsCoverage gap. No new CLI flag or case. Existing preview-views invocation is unchanged.
2. Complete: verified ordinary child9d610136-362a-4d17-b6aa-6c32bbe2a7ee changed only test/integration-round5-account-capture-driver.test.js. Added worker/frame-less signatures/case variants, host/path matching/redaction, exact137/cap100 protocol checks, early-context ordering and actual extracted Preview closure with one forbidden request arriving only during audio advancement. The existing zero-request branch still passes. Its stale first-occurrence source check was corrected to inspect the assertion specifically, preserving early failure evidence persistence.
3. Complete: final node --test --test-reporter=dot test/integration-round5-account-capture-driver.test.js test/round5-capture-observation.test.mjs:95/95 PASS (driver81/media14), exit0. Three Node syntax checks, owned diff check and explicit diff review PASS. Next commit/push only owned3files plus this plan, then release custody to Parent. Actual candidate/browser result remains pending Parent, not implied by these source protocol tests.

Input-path inspection confirms no existing genuine2D-controller full native journey: round5/workout-entitlements flat sets camera:true and selects setup-webcam→allow-camera→real CV frames; --round5-input=mouse|touch controls menu gestures only. The separate controls journey tests hidden gameplay controls and does not prove actual2D controller source/setup. Thus no new zero assertion is applied to flat/webcam or controls, and 2D-controller proof is an explicit gap. Actual webcam functional proof remains required. Existing noErrors already captures/fails per-run console errors, including known GL signatures when emitted; no additional graphics gate or fake IWER MSAA verdict was introduced.

No product/CLI/pins/cloud/build/browser/hardware actions in this lane. Parent205 is already running loaded old source; disk changes do not alter that process. Source tests cannot establish real zero-request or physical graphics acceptance.
