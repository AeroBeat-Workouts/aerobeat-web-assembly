# VR entry and playtest findings

In progress. Owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6. Approved by bb75. Goal cap: Maximum safe integer. Latest base 7751b173, private UI pin 1128c9a1 per 467. Guest local candidate only. No release. Next: check the unmeasured entry and gameplay paths, then exercise on Chip under bb75's serialized browser claim.

## phcpz — why did the game slow down outside the play area?

This could be the headset taking over, not a fixed WebXR speed limit. [Meta](https://developers.meta.com/vr/essentials/horizon-os-passthrough/) says the headset can show the real world near the boundary. [WebXR](https://www.w3.org/TR/webxr/#dom-xrvisibilitystate-visible-blurred) lets the browser send fewer frames when the game is visible but no longer has focus (`visible-blurred`). It stops sending frames when hidden. Neither promises a particular frame rate or says every boundary crossing triggers that state. A system menu can also take focus. We cannot confirm the cause from the playtest alone.

AeroBeat listens for the web page becoming hidden and can pause then (`src/index.js:672,3024,4991–5024`). It checks headset focus for stick pause input (3629), but does not listen for the XR session's own visibility change to pause. The page can stay visible while the headset takes focus.

Proposal only: compare headset session visibility events and frame intervals against the reported slowdown on a real Quest. If confirmed, pause play and audio on session focus loss. When rendering is possible, show “Return to your play area” for a boundary interruption, or a neutral pause if the cause is unknown. Let the athlete resume when focus returns. This protects the workout; it cannot force the headset to run faster. No implementation without Derrick's decision.

Research child 1d9314b8-8ec7-453c-a402-89285eafebd8 verified running then completed: checked official boundary guidance and WebXR callback rules, no guaranteed transition.

Independent reviewer 8692714f-714d-46da-a991-9523e0192d97 (verified running, completed) checked report, sources and code. No changes requested. Research delivered and closed (#1919). Derrick clarified at 7:13 AM ET that the slowdown was in the menus during playtester setup, not gameplay. Rebuilding the boundary and re-entering restored normal speed. No change requested.

## gu1uj — prevent a silent wait

#1920: Derrick requires measurement before Home. No Skip. Both automatic entry and top-nav Calibrate must continue automatically after saving. The earlier Skip experiment was removed. Native worker fedb5233-bd44-45f4-b68e-f162f2621e4c and journey worker c64b193b-3183-40a8-8057-b0d3d377e449 were verified running and completed. Parent owns menu and build. Mandatory candidate built and staged on Chip. 289 focused source tests passed, including Home recovery. The broader Next, navigation, calibration facade and continuation suites had the same 91 failing tests out of 354 on the unchanged baseline and candidate (including missing test dependencies and fixtures). Next: run the Guest journey under the shared lock, then inspect and independently review the captures.

Observed: “after entering vr the calibration screen did not appear.” Expected: offer setup before Home and from navigation, never block VR playlist startup on a measurement.

Trace: `src/integration/app.js` routes incomplete Home to setup (1518), but `closeCalibrationForPlay` (1928) independently rejects missing completion or mismatched input for both launch paths. Even when the menu thinks setup finished, `src/index.js` only carries a body for the same XR session (4280); missing geometry falls through to a held pose and `calibration_required` (4926–4934). A stale completion or missing retained body can therefore strand the athlete behind loading. Alternatives: a saved profile may fail to restore or the active XR entry may not start setup. The exact playtest history is unknown. Prior automatic return and watcher fixes covered genuine measurements, not missing ones.

Repro/check: Guest → VR, observe actual setup before grips, measure and reach Home automatically. Repeat from top nav. At Daily Preview deliberately remove the live native body only (fault injection, not a setup bypass). Play with relaxed arms. Check session, live tracking, unchanged saved profile and advancing song time, not a route alone. Use the existing head-based rig for hosted VR when no measured body exists, without saving an estimate as measured. Preserve webcam, Pause, current tracking and safety checks. Review the entry path before deciding the smallest UI change.

Tasks: trace/diagnose; fix integration and native startup with focused regression tests; update README and existing IWER journey; capture stills and WebM on cookie under `/home/derrick/aerobeat-review/vr-calibration-softlock/`; independent review and topic handoff. Tracker keys preshell, nav, loading, play (four local-built functional rows in owner session). No new design reference. See verification standard Nov 30 and release process Dec 1. Installed acceptance remains with integration.
