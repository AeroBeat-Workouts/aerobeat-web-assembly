# Restore Home playlist circles

Derrick 10:17 PM ET, h6y4p. Lead pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b owns Game changes and tracker keys potd-flat, potd-iwer, potd-latest. Maximum safe integer. Existing design; no redesign. Document guard in README. Push topic for 81cf before #2092, then verify Latest. No service writes, real identities or physical headset.

## Exact Observed Failure
Guest Game 17e45531 shows no circles on Winter Solstice or its neighbors. Screenshot alone cannot establish an earned check.
## Expected Behavior
Empty circles on unplayed covers and checked circles on completed ones, both hero and roulette.
## Execution Path
Game primaryView → homeScreenModel tile → shared drawPlaylistTile on both surfaces.
## Most Likely Root Cause
Assembly 9bfe3dad forced null; UI bc862337 suppressed null rings. Both Dec 11. Actual Latest UI bf74fdf confirmed by publisher.
## Alternative Hypotheses
A native texture covering the glyph would be a separate problem. Test pixels after art settles. No evidence implicates the recent Search or level merges.
## Why Previous Fixes Failed
Preview and Search completion changes never supply Home's independent adapter.
## Unknowns
First deployed broken pair and whether a separate texture problem exists.
## Minimal Reproduction
Open Game Home with a saved Guest playlist completion and an unplayed neighbor. Compare signed history on same device.
## Proposed Verification
Capture Cookie CPU flat and IWER before/after. Assert each rendered badge independently. Review real captures with fresh reviewer.
## Recommended Fix
Use existing Guest score and account-specific playlist history. Supply actual booleans to the shared renderer; never infer from weekly totals or song plays.
## Debugging Record
Verified background children 47901054-e171-4531-ac6f-fb9cddc8ecbe (history) and 7b70217a-3e82-4012-b871-4b7c55308297 (guard research). History confirmed null contract mismatch. Cookie CPU build CC1SNi7b reproduced missing circles. Cjzu-ghb restored them with the same UI bf74fdf. Guest and synthetic signed histories gave opposite results on the same playlists in flat and stereo. Reviewer 44643e43-7282-4af9-a7a6-0389ec0af7bb inspected 18 images and four result files with no actionable defect. Canvas checks alone cannot prove final layering.

The public catalog run required the permitted origin and tracking the badge when artwork overlays are copied into packed textures. With those corrections the new guard failed on baseline (missing hero) and passed both displays on the candidate. Inspected all four final live3-candidate captures: Winter Solstice checked on both surfaces, Desert Planet Epic empty on both after advancing. One failed resource per lane in the read-only wrapper did not prevent all six Home covers loading. Evidence on Pico: /media/derrick/gambit-sdxc/aerobeat-h6y4p/{shots,live3-candidate,live3-baseline}.

Focused Home tests 2/2. Full Home suite 18/20 versus 17/19 baseline, same My Goal and public cards failures.

## Latest Game

Publisher integrated 1819f0b3 as d624d678 with UI bf74fdf before #2092. Cookie confirmed DZctTtAy before and after the run. The Guest guard passed flat and IWER with all six covers ready in each view, despite one unidentified failed resource per view in the read-only wrapper. Seven synthetic personal history reads per view reversed Guest completion correctly. Advancing promoted the completed prior playlist to the hero. Both signed fixture records identify the served bundle. Evidence: /media/derrick/gambit-sdxc/aerobeat-h6y4p/{installed-DZctTtAy,signed-DZctTtAy}. Fresh reviewer c4e7cce0-e433-488f-85b5-79bd23b027f9 inspected 13 screenshots, both manifests and both fixture records. Gold checks and empty circles remained visible on hero and roulette after navigation, including both synthetic stereo eyes. No actionable mismatch. No live signed or physical headset claim. Complete.
