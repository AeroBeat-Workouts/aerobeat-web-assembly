# VR obstacle collision feedback

Date:2026-12-10. Status:DRAFT — planning only; implementation HOLD.
Bead:aerobeat-web-assembly-60uom. Lead:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc. Coordinator:C4/session-43415b9f-d800-4133-977e-393b093a76a8.

**Current decision:** Derrick approved adding peripheral VR collision feedback, obstacle highlight, both-controller rumble and a distinct collision sound. C4 explicitly authorizes read-only inspection and a pushed plan now, NOT implementation yet.
**Dependency:** keep gameplay44bcfcd and rendererf6 frozen until467 finishes R18b runtime QA and C4 explicitly releases the implementation hold. Do not infer release from a compiler/source pass.
**Next acceptance check:** after that release and the decisions below, use the genuine normal hosted VR Play path to collide with and exit a real authored obstacle. Observe both eyes, both controllers and sound; then check a clean dodge. No replacement preview or synthetic collision is normal-game acceptance.
**Owners:** C19 owns this plan and assigned implementation;467 owns Root integration/build windows; C4 owns approval, supplier assignment and physical-device QA windows. Audio supplier ownership must be confirmed. No workers, builds or browser/device jobs are launched for this planning slice.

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

## Proposed presentation — approve before implementation

### Stereo visual and obstacle highlight

First reuse/fix the existing hazard envelope and persistent render object through the normal native stereo path. Prefer the smallest supported per-eye viewport/culling correction. Only use camera-relative geometry if the existing quad cannot meet the requirement. No DOM overlay, secondary app or XR-specific camera shake.

Provide a symmetric, head-locked peripheral tint in both eyes, with a clear center, smooth entry and short release. It follows the actual active episode, not the retained outcome lifetime. No full-screen flash, zoom, forced head movement, opaque face panel, stereo disparity or rapid strobe. Reduced-motion behavior is a steady low-opacity edge while inside, not an oscillation. Preserve webcam tuning separately.

Proposed conservative starting values, not approved/final tuning: outer-edge opacity cap0.20, central50% of view width clear, entry80ms/release200ms, modulation at most1Hz. Confirm visibility/readability and comfort on a real headset; these values do not prove comfort or medical safety.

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

Live acceptance owner:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc, linked to60uom. Planned required row keys: vr-obstacle-stereo-feedback, vr-obstacle-dual-haptics, vr-obstacle-collision-audio, vr-obstacle-feedback-lifecycle, vr-obstacle-feedback-comfort. Rows remain pending; no implementation/build/runtime result exists for this feature. Keep prior R18b/runtime rows and their evidence separate. ui_fidelity: no approved mockup exists; do not invent a golden or claim parity. Ask C4 to approve the functional appearance/tuning before coding; capture real states for review.

## Decisions requested

1. **Audio ownership:** approve a minimal public collision one-shot API in the existing audio supplier/SFX bus, and assign C19 or the audio owner. No existing inspected API supplies this cue.
2. **Highlight duration:** approve the recommended short actual-event entry highlight. If Derrick instead wants each overlapping obstacle highlighted continuously while occupied, approve the minimal presentation-identity API needed after unfreeze.
3. **Comfort tuning:** approve the proposed low-opacity/slow-edge and bounded rumble starting values, or provide preferred visual/audio intensity. No new user-facing controls are included; existing reduced-motion/SFX behavior is honored.

These decisions do not authorize implementation while R18b is frozen. Resume only on C4's explicit release and approved design choices.

## Planning result / precise resume point

Read-only source inspection complete. Bead60uom claimed for this plan; product work remains held. Only this new plan is intended for the planning commit. Next executable action is C4 review/answers plus R18b runtime QA release, not a source edit, build, browser or hardware claim.
