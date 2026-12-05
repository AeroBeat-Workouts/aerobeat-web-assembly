# Recorded ghost motion

Ghost sampling is render-only and follows the recorded song clock. It does not
change scoring, compatibility keys, recording bytes, or upload consent.

## Camera Flow

The saved equipment anchors are calibrated wrist positions, already mapped into
the mirrored note grid: `x = gridX * 4 - .5`, `y = 2.5 - gridY * 3`. Playback must
not mirror them again. Each saber's local +X blade axis follows its own recorded
wrist displacement over actual neighbouring measurement times. This replaces the
saved shoulder-relative orientation only in the render copy of a Flow frame.
Camera Boxing keeps the original equipment pose.

Nearby endpoint rotations interpolate along the shortest quaternion arc. At rest,
the last valid motion direction stays fixed; before any valid motion the blade
points up. Displacements below .0001 world units or speeds below .001 world units
per second are treated as numerical rest noise. An invalid frame, changed binding,
backward measurement time, or measurement gap over 250 ms ends the motion history.
A seek reconstructs direction from recorded predecessors, not from later playback
history. There is only one previous-direction memo, alongside the existing bounded
row and endpoint caches. No chart prediction or wall-clock animation is used.

The existing held-pose fade remains unchanged: full ghost opacity through 250 ms,
then fading to hidden at 500 ms. Repeated samples at a paused song time are stable.

## XR pose and calibrated proportions

XR keeps the production decoder's full controller/hand translation and quaternion,
including measured equipment depth and the existing grip-to-tool offset. It does
not use the camera motion-direction calculation.

A frame can additionally supply `rig: { eyeHeight, shoulderWidth, armLength }`.
All three values are **world units**, not metres or current head Y coordinates.
They are static dimensions for the recorded calibration:

- `eyeHeight = shoulderHeightM / xrShoulderToEyeRatio / cellMetres`
- `shoulderWidth = 2 * xrHalfShoulderWidthM / cellMetres`
- `armLength = (armSpanM / 2 - xrHalfShoulderWidthM) / cellMetres`

The constants are imported from the actual T-pose source:
`xrShoulderToEyeRatio = 0.818 / 0.936`, `xrHalfShoulderWidthM = .18` metres.
Dimensions stay bound to the standing calibration; current head bob changes the
pose, never body scale. This patch does not change calibration, Boxing reach,
resolved equipment roots, or scoring. Mode calibration matters: Flow uses .6 m per
world unit, whereas Boxing uses its recorded span divided by four. Metadata is
omitted if no explicit recorded calibration is available or dimensions are invalid.
Interpolation preserves identical rig/stance metadata and holds rather than
blending frames with different dimensions or stance.

Boxing emits `stance: 'orthodox'` as a deterministic cosmetic fallback. The XR
format records head, grips and tracked hands, not feet, pelvis or stance. The R2
clips contain controllers only; their body objects are calibration, not tracked
skeletons. Camera raw landmark depth can exist, but no reliable stance inference
is implemented here. Neither actual feet tracking nor handedness is claimed.

## Existing R2 measurements

Both original completed XR Play exports under
`design/ghosts/evidence/round2-genuine-recordings-r1/` parse with production
`parseXrCapture` and exactly match the corresponding final seed bytes. These are
scripted IWER captures, **not physical Quest recordings**. Playing-frame metrics:

| Measurement | Flow | Boxing |
| --- | ---: | ---: |
| Mean actual capture rate | 15.2772 Hz | 17.4604 Hz |
| Actual frame gap median / p95 / max | 64.9 / 70.7 / 263.1 ms | 56.8 / 62.045 / 203.4 ms |
| Song-time gap median / p95 / max | 64 / 74.667 / 266.667 ms | 53.333 / 64 / 202.667 ms |
| Left grip angular step median / p95 / max | 0 / 1.539 / 5.804 degrees | 0 / 54.726 / 143.788 degrees |
| Right grip angular step median / p95 / max | approximately 0 / 1.556 / 5.677 degrees | approximately 0 / 37.234 / 141.354 degrees |
| Left / right total pairwise angular range | 33.579 / 32.611 degrees | 152.113 / 153.486 degrees |

Timing uses recorded `tMs` and `songMs`, filtered to `audioPlaying === 1`.
Quantiles use linear interpolation. Angular steps normalize each quaternion and
use `2 * acos(abs(dot(q0, q1)))`; q and -q are the same rotation. Roughly 80% of
Flow playing neighbours have unchanged grip orientation. Large startup rotations
must not be described as actual Flow cuts. Boxing already has substantial recorded
rotation. Interpolation cannot recover missing intermediate physical poses.

## Actual round3 motion and rendered-pose results

The new genuine 176-second XR runs completed through normal Play with zero browser/game errors. The original exported bytes and scores are preserved under `design/ghosts/evidence/round3-seeds/`: Flow8700 (66hits/146misses), Boxing146900. This is not perfect autoplay and scores were not inflated to the old PB.

Actual received rates are15.283Hz Flow and17.275Hz Boxing, not physical90Hz. Recorded Flow cut-window median angular ranges are98.13° left and98.30° right, versus effectively0° in the R2 cut windows. Not every cut reaches the scripted110°:28/212 are below80°, six below45°, and one right-hand cut has zero observed angular range. Full methods, gaps, hashes and distributions are in `design/ghosts/evidence/round3-motion-metrics.json`.

The actual compiled new-seed build passed all72 normal camera/XR Flow/Boxing checks. A passive observer forwards original actor calls unchanged and compares supplied recorded-frame equipment with actual tool roots, visible hands and Flow hilt centers. Across32 naturally observed frames, maximum root/quaternion difference was0; maximum world hilt-center error was3.58e-7 world units. Four arm segment lengths and manual-pause stability also pass. This samples the real renderer; it is not an every-frame/full-song rendered trace. See `design/ghosts/evidence/round3-qa-summary.json` and the four safe `round3-new-recordings-boundary/*/advancing.png` scene anchors.

These checks retain the rejected historical mesh while validating motion and rig behavior. They are not final-model acceptance. The actual generated concept page passed18 installed desktop/mobile/navigation checks, but Derrick must still choose a concept, then approve actual chosen-model proof before playable publication. The software browser was closed; independent cleanup found no owned processes, profiles or listeners.

## Validation boundary

Run focused regressions with:

```sh
node --test test/ghost-playback.test.js test/ghost-head-orientation.test.js
```

Tests cover eight blade directions, calibrated mirrored mapping, stationary hold,
seek/repeat/pause/gap resets, unchanged numeric originals, full XR poses and rig
binding. Wider ghost/recording/XR suites are also relevant. These are source-level
checks; the parent owns actual built renderer endpoint/quaternion comparisons,
visual motion/model acceptance and any physical-device proof.

December 4 source validation: focused checks passed 19/19. The broader ghost,
recording and XR suites passed 161 checks with zero failures and three explicit
skips (IndexedDB browser, controls browser, and the all-four-capture harness
without its environment-supplied camera path), before the final added mode-rig
regression. Independent QA parsed the genuine R2 camera Flow stream: all 2,897
endpoints were valid; 46 selected samples had zero direction and position error,
with exact repeated and reverse-order results and unchanged original rows.

Repository-wide `npm run check` is not green for unrelated existing reasons:
`check:imports` rejects the sibling-source import in `scripts/ghost-friends-qa.mjs`;
`check:console` rejects error-only collection in `scripts/capture-ghosts-model.mjs`;
`check:docs` cannot find
`docs/decisions/0001-aero-game-assembly-and-iframe-boundary.md`. JSDoc and component
checks pass. These files/gates were not changed by this patch.
