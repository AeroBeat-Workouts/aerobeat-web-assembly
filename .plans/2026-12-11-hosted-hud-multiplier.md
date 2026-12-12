# Native multiplier fact for the shared Playing HUD

Approved bounded `.35` source-data slice. Parent session-4672642e-3b18-4eaa-b364-1df9269fb221 owns the Bead and supplier contract. Field handed to UI92 through Parent: `multiplier: string|null`.

Native `getHostedGameplayHudSnapshot` uses the same already uniquely verified partition as score/combo. A known finite native combo is formatted only by existing production `comboMultiplierLabel`, also used by legacy/native rendering. Unknown combo, missing current owner or ambiguous partitions yields null. The original combo remains an integer count; no new formula or score policy is introduced. Live chart swaps keep their genuine carried score/combo owner.

`flatGameView` passes the nullable fact; `playingModel` passes the nonempty formatted string unchanged. No presenter body, geometry, Preview model, supplier pin, scoring behavior, audio, calibration, mode or Ghost change. Existing UI8f may ignore this additive fact until the approved supplier cohort is integrated.

Tests extract the actual production formatter (no copied formula), cover zero/x1, native tiers, unknown/ambiguous ownership and real public-Gameplay carry, and verify app/model passthrough separately from the unchanged combo count.

Validation: `node --test test/hosted-gameplay-hud.test.js test/integration-round5-host.test.js test/integration-gameplay-v2.test.js` passes174/174 with zero failures/skips/cancellations. `npm run check`, affected JavaScript syntax and diff whitespace pass. The check command's browser-console phase explicitly skips browser execution; source guards pass. Log: `/tmp/aerobeat-p035-multiplier.log`.

Source-only validation and commit are the deliverable. Parent still owes the new public supplier, real webcam/VR captures and fresh review; no final design approval or product completion is claimed. No browser, device, actor, model, configuration, build or SDK staging is authorized or performed in this slice.
