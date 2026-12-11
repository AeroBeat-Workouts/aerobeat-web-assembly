# VR obstacle collision feedback

Date:2026-12-10. Status:DESIGN APPROVED — implementation HOLD.
Bead:aerobeat-web-assembly-60uom. Lead:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc. Coordinator:C4/session-43415b9f-d800-4133-977e-393b093a76a8.

**Current decision:** C4 reviewed planning commit3fffb352 and approved all three design choices on Dec10 at21:48ET: C19 owns the minimal existing-SFX-bus collision-cue API; highlight is brief on entry using existing contactPulseProgress; conservative visual/rumble/audio starting values below are approved subject to headset QA. No design questions remain. This is NOT an implementation release.
**Dependency:** keep gameplay44bcfcd and rendererf6 frozen until467 finishes R18b runtime QA and C4 explicitly releases the implementation hold. Do not infer release from design approval or a compiler/source pass.
**Next acceptance check:** after explicit release, use the genuine normal hosted VR Play path to collide with and exit a real authored obstacle. Observe both eyes, both controllers and sound; then check a clean dodge. No replacement preview or synthetic collision is normal-game acceptance.
**Owners:** C19 owns this plan and the assigned Root, renderer and minimal audio-cue implementation;467 owns Root integration/build windows; C4 owns approval and physical-device QA windows. No implementation, builds or browser/device jobs are launched while held.

## Goal and scope

Make actual obstacle contact unmistakable in WebXR without moving the athlete's camera, obstructing central vision, or changing collision judgement, score, rating or timing. Preserve the existing webcam feedback.

Apply to supported VR Flow and Boxing obstacle collisions, including supported knee variants and Mixed mode segments. This is head/nose-obstacle contact, not ordinary note hits, bombs or fabricated tracking-loss contact. No new settings page, effects framework, second renderer/camera/XR session, paid asset, remote download or public deployment is proposed.

## Read-only findings

- Root src/index.js4987–5032 already projects actual hazard events and normalizes gameplay.hazardContact `{active,sinceMs,releasedAtMs}`. It deliberately uses the real episode release rather than stretching contact until an old retained outcome expires.
- Root src/gameplay-frame-effects.js449–490 mixes wall and bomb events into a retained visual list. New obstacle sound/haptics must distinguish obstacle contact; do not dispatch everything in this list as a wall.
- Root src/session-render-projection.js186–188 already projects actual first-contact event IDs into per-target contactPulseProgress. Renderer src/gameplay-scene-model.js379–387 applies this to the obstacle wall. Reuse it for a short entry highlight instead of judging collisions a second time.
- Renderer src/renderer-facade.js1700–1746 has a persistent clip-space hazard quad with a shared envelope. Its native stereo submission, viewport handling and world-bounds culling need inspection at the affected VR boundary after unfreeze. Do not assume a camera-attached replacement is necessary or claim its exact failure was reproduced by this planning pass.
- Root src/xr-hit-haptics.js only translates new successful note judgements. Renderer pulseXrHaptics already supports handed pulse/playEffect with unsupported-controller fallback. Add obstacle dispatch separately; preserve note-hit routing.
- Audio src/audio-service.js18–24 and946–981 reserves an existing SFX gain bus, but has no inspected public one-shot cue API. Root src/audio-mix-coordinator.js already owns music/SFX volume. A distinct collision cue therefore needs a small audio-owner API, not access to a private context or another AudioContext.

Root has unrelated dirty plan, E2E and account-fixture files plus existing outputs. This work will commit only this new plan. No source, supplier pin, package/lock or existing QA file is changed.

## Approved initial presentation — execute only after unfreeze

### Stereo visual and obstacle highlight

First reuse/fix the existing hazard envelope and persistent render object through the normal native stereo path. Prefer the smallest supported per-eye viewport/culling correction. Only use camera-relative geometry if the existing quad cannot meet the requirement. No DOM overlay, secondary app or XR-specific camera shake.

Provide a symmetric, head-locked peripheral tint in both eyes, with a clear center, smooth entry and short release. It follows the actual active episode, not the retained outcome lifetime. No full-screen flash, zoom, forced head movement, opaque face panel, stereo disparity or rapid strobe. Reduced-motion behavior is a steady low-opacity edge while inside, not an oscillation. Preserve webcam tuning separately.

C4-approved conservative starting values, subject to real headset QA: outer-edge opacity cap0.20, central50% of view width clear, entry80ms/release200ms, modulation at most1Hz. Confirm visibility/readability and comfort on a real headset; these values do not prove comfort or medical safety.

Briefly highlight the actual contacted obstacle using existing event-ID/contactPulseProgress data. Do not highlight nearby uncontacted obstacles or leak material changes across pooled walls. The proposed requirement is an entry highlight; continuous per-obstacle occupancy highlighting would need a separate decision because public hazardContact exposes aggregate occupancy, not active obstacle IDs. Do not invent a parallel collision detector to obtain those IDs.

### Both-controller haptics

Use the existing public pulseXrHaptics for left and right on real obstacle entry, then bounded short reminders only while the actual episode is active. Proposed starting values:50ms/intensity0.45 on entry,30ms/intensity0.20 no more often than every300ms while inside. No per-frame rumble, timer backlog or replay of retained historical outcomes.

Keep a small assembly-owned episode/cooldown state, scoped to the current session/generation. Dispatch after native gameplay advancement, not from both independent render paths. Deduplicate entry when both episode state and a new outcome describe the same contact; preserve very brief swept contact that enters and exits within one advance. Unsupported actuators, one missing controller and hand tracking degrade without errors. No new global haptic arbitration framework; preserve successful-note feedback.

### Distinct collision sound

Propose one short, soft low thud on real entry, not a repeated tone while inside. Use the existing audio service/context and SFX gain bus, respecting mute/SFX volume, autoplay, media lease, visibility and pause. Do not alter music volume, source bytes, song clock or playback scheduling. Pre-create/decode any small local sound outside the collision frame; no network or allocation-heavy generation on contact.

Prefer a small locally generated sound over an unapproved asset dependency; its timbre and bounded one-shot API need the audio owner's review. Cap overlapping voices and entry replay, but do not substitute a note-hit sound or suppress distinct genuine collision episodes indefinitely. No bypass of browser activation rules.

### Lifecycle and gameplay invariants

Avoided/disabled obstacles, tracking loss, menus, paused/stopped/completed sessions and non-Play previews must not generate real collision feedback. Clear episode/cooldown/audio state on seek/restart, session generation change, stop/destroy and XR end; visual release must not remain stuck. No pending haptic/sound jobs should resume after re-entry. Preserve genuine contact outcomes, one wall rating input, no false note Miss, note tiers and exact gameplay height behavior. Flat/webcam appearance and note-hit haptics remain unchanged.

## Implementation order after explicit unfreeze

1. C19/467 reconcile the then-current Root baseline and record the approved supplier edits. Confirm audio API owner and the tuning/highlight decisions. Do not reset or overwrite other lanes.
2. One bounded renderer worker repairs/reuses native stereo edge feedback and existing obstacle highlight, with focused renderer regression coverage. No visual redesign beyond approved feedback.
3. Parent implements the small Root episode dispatch/haptic path while the assigned audio owner adds the bounded one-shot cue on the existing SFX bus. Shared Root regions are serialized with467; independent supplier work may run in parallel only after release.
4. Run relevant existing tests, normal supplier intake/build and one genuine hosted VR collision/dodge journey early. Reuse project E2E/capture tools; do not commission another proof framework or audit chain.
5. C4 assigns physical Quest QA for actual two-controller rumble, audible cue and comfort/readability. Record limitations honestly; emulated actuator calls do not prove felt vibration or comfort.
6. Update Root/renderer/audio README/API notes affected by the change, commit/push exact owned files, hand467 exact pins and ALLSTOP, then await the agreed actual QA result. Do not publish.

## Validation and live acceptance

Use existing Root test/xr-hit-haptics.test.js, scripts/validate-0.0.55-hazard-contact-state.js, scripts/validate-0.0.58-boxing-vignette-pixels.js, scripts/validate-session-render-projection.js and relevant normal renderer/build-staging tests. Extend focused cases for new episode/cooldown/audio behavior and both-eye submission. Preserve renderer validate-renderer-facade.js/full npm test and gameplay's existing obstacle/rating/height/tier checks; rerun gameplay only if it actually changes. Audio owner runs its existing lifecycle/mix suite plus the new cue test. Existing flat pixel scripts are regression coverage, not stereo acceptance.

Required functional cases: entry, sustained inside, exit/re-entry, overlap, brief swept contact, clean dodge, disabled obstacles, tracking loss, seek/pause/end/destroy, missing actuators, SFX mute and unchanged note/score/rating behavior. Real native stereo captures must show both eyes and readable center during head turns; pair them with actual contact state, sound and actuator results. A screenshot alone proves neither sound nor haptics. Physical headset QA must confirm actual rumble/audio and assess comfort; automation is not a human comfort verdict.

Live acceptance owner:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc, linked to60uom. Planned required row keys: vr-obstacle-stereo-feedback, vr-obstacle-dual-haptics, vr-obstacle-collision-audio, vr-obstacle-feedback-lifecycle, vr-obstacle-feedback-comfort. Rows remain pending; no implementation/build/runtime result exists for this feature. Keep prior R18b/runtime rows and their evidence separate. ui_fidelity: no approved mockup exists; do not invent a golden or claim parity. C4 approved the initial functional appearance/tuning on Dec10; capture real states for headset QA after unfreeze.

## Approved decisions — C4 Dec10 21:48ET

1. **Audio ownership:** C19 implements a minimal public service-owned collision one-shot API on the existing SFX bus. No second AudioContext or private-context access.
2. **Highlight duration:** brief actual-event entry highlight using existing event-ID/contactPulseProgress. Continuous individual obstacle highlighting is NOT required. Do not add an active-ID gameplay API or duplicate collision detection.
3. **Comfort tuning:** peripheral opacity≤0.20 / modulation≤1Hz, clear center and smooth release, steady reduced-motion edge; dual rumble50ms/0.45 on entry then30ms/0.20 at≥300ms intervals; a soft short entry-only thud. Values remain subject to real headset QA. No new settings screen or camera movement.

C4 explicitly reaffirmed the R18b implementation/build/browser/device hold. These answers close the design questions but do not unfreeze product work.

## Planning result / precise resume point

Read-only source inspection complete; original plan pushed as docs-only3fffb352. All three design decisions are now approved and C19 owns the audio extension. Bead60uom remains in progress with implementation held; all five feature acceptance rows remain pending. Only this plan changes in the approval-record commit. Await C4's explicit R18b unfreeze; then confirm the current Root/supplier baseline with467 and start implementation step1. Do not start source edits, builds, browser/device work or worker subagents before release.
