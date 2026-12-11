# Native original audio: Root implementation and device handoff

Owner: Lead467 audio child `9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab`. Bead: `aerobeat-web-assembly-ok04j`.
Parent plan: `.plans/2026-12-11-shared-screens-release-candidate.md`.

## Ready for the affected build

Root implementation is pushed in `731c4203` on `menu-integration`. Parent owns supplier pins, build and Quest acceptance. The public Audio/authoring suppliers were staged by Parent at `042439028074c27e1fe9ad88dd4e55e10e20c26a` / `54e0e1776fccf980cc1bd6f8076d4d66f7b036f9`.

- API acquisition preserves credential-free canonical BeatSaver transport, archive/version/Info/audio verification and cancellation. Public `prepareGeneratedSong` verifies the actual complete bundle and original bytes. No client PCM edit, padding, gain baking or reencoding occurs.
- Normal loading and both prepared-source paths carry immutable `playbackTransform: {leadSeconds, gainDb}`. Cached loading uses public `validateGeneratedAudioManifest` and `verifyGeneratedAudio` on the genuine retained manifest; it does not manufacture a bundle or SourceInfo.
- Memory wrappers retain the real `aerobeat-generation.json` manifest asset. Existing official `collectionBatch` shared assets and per-package `assetRefs` persist that same manifest for all five packages. Original package/binding verification, legitimate byte-hash rebinding, selected sidecars and collection identity are preserved.
- `getSnapshot().services.audio.decodedFacts` and `.playbackTransform` forward the actual Audio SDK source fields. No container granule or historical frame count is substituted for native decoder observation.
- Existing ownership, cancellation, prepared leases, cache-after-Play and normal Audio decoding remain in place.

## Units and device boundary

`gainDb` is decibels: 3.2 dB means `10 ** (3.2 / 20)` (about 1.44544), not a linear 3.2 multiplier or user Music volume. Root forwards actual manifest decimals unchanged. The supplier implements native scheduling and gain; the new target is not bit-equivalence with the removed baking/limiter operation.

The historical original 5E decode was 9,146,560 frames at 44,100 Hz stereo, while its Ogg granule was 9,146,623. These are context only. This lane made no real device observation. The native pitch-media lead is scheduling/countdown, not a claim of sample-exact media startup.

## Source evidence, not installed acceptance

- `.tmp/native-original-five-cache-tests.tap`: 2/2 pass, zero skipped. Both ordinary and bound actual Root methods verify original bytes/hash and no client codec invocation. Both round-trip all five packages' genuine manifests and original audio through official in-memory persistence and public authoring `loadPackage`/`readAsset`.
- `.tmp/native-original-five-cache-load-tests.tap`: 2/2 pass, zero skipped. The same cases additionally reload all five packages into a fresh public Content runtime from real public authoring assets, execute actual Root normal `loadSelectedAudio`, and assert original decode bytes, exact live transform and the controlled Audio decoder's actual facts. This directly exercises the cached normal-loading consumer, not only asset retention.
- `.tmp/native-original-persistence-rerun.tap`: 4/4 pass, zero skipped. Direct import manifest association, deduplicated audio/manifest assets and both newer-owner lifecycle cases.
- Global JSDoc/public-import/component validators and `git diff --check` pass after the source changes.
- The broad 303-case run preceded the final assertion corrections: 298 pass, four failures and one timeout. Two failures were cross-realm assertion expectations, two were stale manifest-persistence expectations; their focused reruns above pass. The three-second ownership case passes isolated. The full native suite subsequently passed alone: 105/105, zero skipped/cancelled, in `.tmp/native-original-next-final.tap`.

All tests use synthetic transport and controlled audio hardware boundaries. None is Quest or native browser playback acceptance. No browser/hardware/API/cold-generation/model/publish actions were taken. Preserve the existing single-POST `ce0ec859` and Preview-readOnly `e9ace0c7` work.

Parent must run the real Quest 5E flow and video, observing actual original SHA/decoder facts, lead/gain, all-five selection/bindings, cancellation, natural completion, cached reload and the shared screens. Retain `generated-audio-codecs.js`, codec dependencies and notices until that real acceptance passes. No codec/dependency removal is part of this commit.
