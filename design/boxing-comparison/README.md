# Infinite Expert: three Boxing conversions

This review reuses one AeroBeat player. Prepare one choice, then press Play in VR and calibrate normally. Exit VR before choosing another. It is not a release or physical Quest acceptance.

- **Reconstructed ShadowBoxr:** original BeatSaver 304ea, version `cdc4954fd328c760e246da7d43e26a6a22157978`, Standard Expert, with direction-based VR punch families.
- **AeroBeat current:** the cached bsgen generation's Expert input (5★), converted by the current row-based classifier.
- **AeroBeat proposed:** exactly the same cached raw input and rendered audio, with the private direction-family option. Production remains row-based.

All three use 34 world units (WU), about 1100 ms approach, and high/middle/low spacing of ±0.40 WU around the accepted middle. One WU is arm span / 4 metres. Walls and adaptive changes are off. Family offsets are effectively zero, as in the accepted height review; saved settings are not changed. The instance keeps one shared setup across choices. The live-VR presentation has no hop or sky prelude. Recorded replay intentionally does not acquire this review-only speed.

## Reference limits

This is **not an exact ShadowBoxr clone**. For punch candidates, the recovered helper maps up to uppercut, horizontal to hook, and other directions to straight. Existing low/middle up-diagonal guard precedence remains; up-diagonals are not simply uppercuts. Chords select one hand's direction and hooks face inward. Unknown ShadowBoxr uppercut, row and sequence exceptions are not guessed. Existing AeroBeat row balancing, family anchors, grouping, timing, recovery, obstacle-feasibility and drop rules remain. Emitted counts may differ. The source trace retains the original rows/cells/directions/times, not a claim that the rendered grid exactly clones ShadowBoxr.

## Actual cached input

The bsgen owner exported the already cached 304ea generation read-only: bsgen 1.5.3, weights `9616…`, stars [2,3,4,5,6], Boxing and Flow. Chart key `6460d30ccffaa46c38c9ad5e106ab87434189af8511398576446e076efc9923e`; raw key `208a02f3bdf63c383a0efbd9339699a3594277183d24961198abf0adddb2754a`. `input/bsgen-304ea/` contains those exact Info/chart bytes and its audio manifest, **not music or credentials**. Info maps ExpertStandard.dat to Expert / 5★ (estimated 5.1), at 139.9919360262039 BPM.

The page reads the normal public cached-package route with no account. Missing/denied cache is an explicit error; there is no original-note fallback, pick or generation. It retrieves the pinned original audio through the existing vendor, verifies its SHA256 through the existing generated-audio helper, and applies the declared 0.3 s lead-in once with the existing lazy Vorbis encoder. Both bsgen choices share those bytes. Existing vendor source reconstruction and the normal queued authoring/Worker/persistence path perform the conversion. Raw Info, raw Expert difficulty and normalized-summary hashes must match the cached package's existing source identity; this prevents a stale review input from being mixed with another cache generation.

## Build and current evidence

Source: shared geometry assembly `b8218c9` (parent cherry-pick `114502d9`), gameplay `49c1c242`, authoring `abf9a1e`. The authoring default remains byte-identical; only the private VR option changes families and gives review packages/chart IDs distinct suffixes. The exact original audio-bound normal import and named service/Worker/persistence tests passed in the authoring owner. Those are not browser proof.

The final composed normal Vite build passed: 1383 modules in 1.94 s, all ten existing release-dependency provenance checks retained, including emitted Vorbis worker/core. The compiled folder is about 52 MB. An additional existing-converter check used the actual cached 1049-note input: both package validators passed, source identities matched, non-VR charts stayed identical, and row/direction VR outputs had 735/734 events under the retained feasibility rules. That check used unedited original audio only to reconstruct the source; it is not edited-audio/player proof. The real compiled Original control and current bsgen choice have each passed all ten local browser assertions, including normal import, Expert VR, three measured height/approach states and an actual scored controller punch. Current bsgen also exercised original-audio verification and the edited Vorbis/Worker/persistence path. These are local-built emulation results, not physical Quest or public-launch acceptance. The proposed choice and the full three-choice shared-calibration run remain pending. An earlier run exposed a test setup mismatch between XR entries; its calibration equality check has not been weakened. Actual screenshots are diagnostic candidates, not accepted 5% goldens.

The normal guest package now returns 200 after the backend owner filled genuinely missing song metadata through its normal provider path. No pick, generation or authorization bypass was used. For local browser checks, use the API's existing allowed development origin, exactly `http://localhost:5173`; arbitrary loopback hosts/ports are intentionally not allowed. The public AeroBeat origins are allowed normally.

Build `vite.boxing-comparison.config.js` in an exact pinned sibling layout, as for the normal assembly. It emits `.tmp/boxing-comparison-build/`. Copy its contents to this folder's `game/`, and its emitted `index.html` to this folder's `index.html`. The compiled entry uses `/review/boxing-comparison/game/`; the document stays at `/review/boxing-comparison/` so the raw input paths resolve correctly. Do not serve the uncompiled `src/index.html` as the published page.

Publish **only this folder** through the designated bsgen publisher after real composed checks. Integration owns the single review-index card. Do not run the broad review publish script, deploy the site root or replace a release. Derrick's real-Quest comparison against actual ShadowBoxr is the final comfort/reference verdict. Owning Bead: `aerobeat-web-assembly-hjsk`. Live acceptance rows belong to C19's native tracker, not a duplicate table here.
