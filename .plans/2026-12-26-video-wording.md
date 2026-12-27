# Video hover wording proposal

Status: corrected combined local-built artifact reviewed GO; Coordinator authorized release owner81cf to publish stage4cd036451. Installed desktop/IWER check waits for served URL/build.
Current decision: Derrick approved “Show videos during your workout” with “the video hover text is approved as well.”
Next check: parent installed desktop/IWER test after81cf serves the approved combined stage. Source validation, normal pinned build9 and fresh actual-artifact review are complete.
Supplier implementer: session-292a40b5-4771-4f5e-9807-5294b771ab4a, delegated by the Bead owner.
Supplier worktree: /media/derrick/gambit-sdxc/aerobeat-06f3/video-ui; branch fix/06f3-video-hover; base 4234198de2ab141d5da2cdfae531e6f5f2d1c44c.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-yuhzf, assigned to owner.
Branch: docs/06f3-video-wording; base c480f087b.

## Request and result
Derrick asked to quote the current Video hover and propose generic wording, not subtitle-specific copy.

Current exact text: “Show lyric videos during your workout”.
Proposed text: “Show videos during your workout”.

Source checked: UI supplier 4234198de2ab141d5da2cdfae531e6f5f2d1c44c, src/screens/menu/preview.js line 41. The Game model supplies kind video, so the UI supplier owns this hover. The initial proposal made no product change; Derrick has now approved implementation of the exact proposed text.

## Tasks
1. Quote pinned source and propose smallest generic wording: complete.
2. Fresh independent document review: complete. Reviewer f7835db1-b6b0-4cf0-b2b7-a5adf8be9eda read the actual document and pinned source extract; no actionable changes. Text-only review, no runtime claim.
3. Commit/push proposal and await Coordinator wording decision: complete; implementation now approved.
4. Change only supplier Video hover and the existing exact-hover regression expectation: complete (two one-string edits).
5. Run existing menu-kit source check and fresh independent review: complete. `NODE_PATH=/media/derrick/gambit-sdxc/aerobeat-06f3/provider-retention-game/node_modules npm run check:menu-kit` passed all three existing validators (exit 0), including the Preview exact-hover regression. Reviewer b03a208e-01e9-4d77-a6e1-b3a13c8f7e76 launched and verified as a running direct child; inspected the actual two-file diff, kind-based hover binding and existing painted-tooltip equality assertion across desktop/VR/mobile. Verdict: GO for source artifact, no actionable changes or avoidable complexity; not built acceptance. JavaScript syntax and git diff --check pass. Initial npm run check:menu-kit could not resolve renderer playcanvas; rerun uses NODE_PATH pointing to the existing provider-retention-game/node_modules dependency without modifying any foreign tree.
6. Commit/push supplier branch and record integration pin: complete. Use UI supplier `f77acfd41cf1ff2c0779cb157e948c4c3daa211e` on `origin/fix/06f3-video-hover`; branch is clean and remote HEAD matches. Changed files: `src/screens/menu/preview.js` and `scripts/validate-menu-kit-api.js` only. Parent retains Bead claim, combined built acceptance with x6rzs, and GO request. No actual build/browser or publication performed in this supplier lane.
7. Documentation: update this plan and Bead with supplier results; no README change needed for one tooltip string.

Combined runtime result: assembly4cd036451 pins UI f77/tree5e87 through existing releaseDependencyPins. Normal Vite build9 and genuine native desktop/stereo IWER Preview checks passed. Both actual hover screenshots in /media/derrick/gambit-sdxc/aerobeat-06f3/comfort-proof9 visibly read exactly “Show videos during your workout”; fresh reviewer684799a0 gives local-built GO with no findings. Earlier review5f3 caught the old pinned artifact before publication; that mismatch is corrected. Coordinator bb75 has authorized81cf to publish. Installed/Latest acceptance is still pending; no physical Quest claim.
