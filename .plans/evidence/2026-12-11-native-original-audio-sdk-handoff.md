# Native original audio: public SDK dependency handoff

Owner: Lead467 audio child `9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab`. Bead: `aerobeat-web-assembly-ok04j`.
Parent plan: `.plans/2026-12-11-shared-screens-release-candidate.md`.
Status at 09:08 ET: Parent relayed approved public descriptor `playbackTransform: {leadSeconds, gainDb}` and authorized the bounded API migration. API acquisition now returns verified original bytes and the unchanged authoritative bundle, with no rendering/codec call. Native forwarding/persistence still requires the SDK owner's coordinated public implementation; do not ship the API change alone. Shared screens remain priority 1. Retain the old codec, dependencies and notices until actual Quest 5E E2E/video passes. This document is a handoff, not acceptance or a new proof harness.

## Units must stay explicit

The actual staged public authoring type is `GeneratedAudioEdits = Readonly<{leadSeconds: number, gainDb: number}>`, in `.tmp/theme-snapshots/aerobeat-web-content-authoring/src/generated-assembly.js:29`.
`validateGeneratedAudioManifest` accepts lead in seconds [0,10] and gain in decibels [-30,30] (lines 53–87). Existing baking rounds lead to milliseconds and gain to two decimal dB, then computes `10 ** (gainDb / 20)` (lines 120–125). The new runtime must not treat dB as a linear GainNode scalar. For example, a manifest `gainDb: 3.2` means approximately 1.44544 linear, NOT a scalar of 3.2. Conversely, if an incoming public source-info field explicitly defines 3.2 as a linear scalar, preserve 3.2 there; do not reinterpret or double-convert it. No actual 5E source-info value/unit was observed in this lane; confirm the producer's published field/type before mapping it. Do not hardcode either 3.2 or 0.5 in Root.

The old PCM path also applies a look-ahead limiter (lines 128–153). A live GainNode is not bit-equivalent to that limiter. The approved new target is live lead/gain with untouched original bytes, not recreating this baked limiter or silently promising equivalent encoded output.

## Observed baseline contracts and exact owning paths

The baseline below explains the original gap. The API migration now replaces its `renderGeneratedSong` call with existing public `validateGeneratedAudioManifest` + `verifyGeneratedAudio`, returns unchanged bytes, and removes the runtime codec import. Regression cases supply manifest lead/gain 0.5s/+3.2dB and 0.375s/−2.75dB while asserting codec callbacks are never invoked. No native scheduling or persistence pass is inferred.

- `src/integration/beatsaver-source-audio.js:11–35`, exported `acquireBeatSaverSourceAudio`: already reusable. It validates the public manifest; uses credential-free direct BeatSaver transport; verifies archive SHA256, source version, actual Info-declared audio entry and original audio SHA256; retains cancellation/checkpoints. No additional export or wrapper is required.
- `src/integration/api-content.js:407–446`, `renderSongAssets`: obtains the real package and verified source audio, then calls public `renderGeneratedSong` with decode/encode callbacks. This is the exact future branch to replace once the public native contract exists. Preserve non-BeatSaver server-final handling and the existing 1-POST/readOnly/profile/job/deadline semantics.
- `.tmp/theme-snapshots/aerobeat-web-content-authoring/src/generated-assembly.js:230–238`, public `renderGeneratedSong`: any nonzero lead/gain requires decode → `applyGeneratedAudioEdits` → encode. It cannot implement the new target. Public `exportConvertedPackages` at 249–298 rebinds byte hash and validates exports, but does not describe a live source transform.
- `src/index.js:205–207`, `songAudioSource`: constructs the actual encoded-byte source descriptor; no lead/gain is forwarded.
- `src/index.js:2053–2152`, `prepareConvertedSong`: validates source identity, prepares all actual package wrappers and joins native content/audio readiness before publication. Do not bypass this join. The current prewarm Audio slot is an existing internal symbol; it is NOT a new public extension to depend on. The supplier must expose/extend its supported public preparation contract.
- `src/integration/package-import-worker.js:15–71`, `prepareConvertedSongInMemory`: verifies every original package/hash/selected binding before rebinding actual byte SHA and revalidating packages/bindings. It currently only changes `song.audio` file/hash; no persisted live transform is carried. `materializeConvertedSong` at 80–86 delegates ordinary export and official persistence.
- `.tmp/theme-snapshots/aerobeat-web-audio/src/audio-source.js:13–24,48–80`, `AudioSourceDescriptorInput` / `createAudioSourceDescriptor`: no source lead/gain fields; normalization does not retain them.
- `.tmp/theme-snapshots/aerobeat-web-audio/src/audio-service.js:161–181`, `AeroWebAudioService`: `play()` has no scheduling options. `setMix` is user Music/SFX volume only, strictly [0,1] (1354–1377); it is not per-source gain and cannot preserve an independent positive source boost at full user volume.
- Same Audio file: `decodeEncodedBytes` at 980–994 verifies SHA then calls real browser `decodeAudioData`; `AudioBufferAdapter` at 74–75 exposes only duration. `loadInternal` at 541–551 retains native-media duration but drops PCM metadata. `startPlaybackNode` at 1024–1068 calls `node.start(0, offsetSeconds)`; no lead scheduling exists.
- `.tmp/theme-snapshots/aerobeat-web-audio/src/pitch-preserving-source.js`, `start(_when, offset)`: native-media path ignores `when`. Adding scheduling only to AudioBufferSource is insufficient for the actual native pitch-preserving path.

## Minimal public extension and Root integration

The SDK/Audio owner must publish the supported public shape; names below are requirements, not invented callable APIs.

1. Bind immutable source lead (seconds) and source gain (explicit dB or explicit linear type) to verified original encoded bytes/hash in public normal AND prepared source loading. Use native source scheduling/offset and a separate source GainNode, multiplicative with user Music volume. No PCM mutation, padding, gain baking, encoder or callback fallback.
2. Keep chart-clock zero at the existing authored timeline. During lead, chart time advances while original source waits; after lead, source position equals chart time minus lead. Pause/resume, seek, restart, rate changes, natural EOF and cancellation must preserve this relationship, including the real native-media path. Do not shift chart notes or forge duration to compensate.
3. Preserve the transform through all five actual authored packages, selected musical bindings, public validation/export, native family preparation and official persistence/reload. Verify original package/binding hashes BEFORE any legitimate rebinding, then compute genuine new hashes if the approved public schema requires changes. Never fake SourceInfo or change manifest edits to zero.
4. Expose actual native decoder frame count/sample rate/channels/duration for the loaded original, distinct from authored timeline duration including lead. No use of container granule or fabricated frames as decoder observation. The historical 9,146,560-frame / 44,100Hz stereo result and granule 9,146,623 are context, not this lane's native observation.
5. Root then passes verified original bytes and manifest transform through the supported public preparation contract. `api-content.js` omits `renderGeneratedSong`/codec on this branch; `index.js` and the existing package worker bind the supplier-supported transform consistently for native preparation and deferred cache. Parent `app.js` only forwards that same immutable request if required by the published contract; no new gate or alternate callbacks are needed. Exact code/plumbing waits for the actual pin.

## Completed bounded checks

Actual rerun after API migration: `node --test test/integration-api-content.test.js test/integration-song-preparation.test.js test/integration-package-import-worker.test.js`. Log: `.tmp/native-original-api-source-tests.tap`. Source-audio and native preparation cases live inside these existing suites, not separate files.
Result: exit 0, 154/154 pass, zero skipped. These are synthetic transport/source/native mocks, NOT original-native playback acceptance.

`npm run check:jsdoc`, `npm run check:imports`, `npm run check:components`, and `git diff --check`: exit 0. No product edits followed these checks.

No browser, hardware, API, cold generation or model actions were taken. No new sourceTarget/native package IDs were observed or invented. Parent owns the actual assigned Quest3 check and must record the real 5E identities, native decoder metadata, live lead/gain, all-five binding and E2E video before full switch/dependency removal. Next: integrate the published public SDK contract/pin, then perform the smallest coherent Root migration and Parent's genuine affected-device run.
