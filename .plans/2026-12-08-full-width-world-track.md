# Restore full-width gameplay track in every world

Source repair complete, including the parent's 19:58 width-preservation and shadow extension. Owner: Lead a2f85f1b. Beads: assembly-v45d5 and renderer-2ap, under parent assembly-fz8cg. Parent owns pin intake, real final four-world XR captures, installed acceptance and private014 publication.

## Delivered source
Renderer commit **f3cccc512c879e3145ee3e4eebd93fcdef182471**, tree **8e5938b2c4a918ab521211f57cbeaada44fdb0e2**, is pushed clean/upstream-equal on CURRENT review/014-quest-ar-c19. It supersedes730dde4; do not intake the older fixed-only width. Source and contract details are in the renderer's .plans/2026-12-08-full-width-xr-track.md.

XR width is max(native4.2 world units,2.52m×rig.scale); only track mesh X expands. The actual shadow receiver follows that scaled width and updates even when depth is unchanged. Its height, thickness and72-WU length are unchanged. Targets, colliders, poses, genuine calibration, floorY/nearZ/radius/platform and Aqua clearance are unchanged. Pre-Aqua renderer8087 andf1 scene models were identical, so Aqua causation is not established.

## Required source results
- Flow.6m/cell, default Boxing.4 and measured Boxing.425 all render2.52m. Observed old Boxing widths were1.68/1.785m. Large Boxing.7 retains native4.2WU/2.94m instead of shrinking.
- Existing all-four-world test measures actual indexed binary GLB triangle vertices through PlayCanvas TRS, not centers or manifest claims. Both outer note columns, round/all8 directional notes, full/left/right continuous obstacles and all21 actors are required. Actor data/centers/scales and floor clearance stay unchanged. Actual note envelope±1.890000016WU and obstacle edges±1.97WU fit every case in all4 real manifest startups.
- Job1083: explicit AEROBEAT_RENDERER_SOURCE_URL=file:///home/derrick/.dsh/projects/aerobeat/.mixed-engine-renderer/src/index.js with node --test test/integration-theme-gameplay.test.js test/theme-kit-gameplay.test.js test/xr-equipment-source.test.js PASS46/46. No pins/snapshots rewritten; default module resolution still exercises the parent's actual supplier after intake.
- Job1084: existing facade, actual-assets, Boxing-obstacle and lane-frame validators plus types/jsdoc/imports/components PASS. Real native receiver Entity tests cover scaled width, same-depth width-only updates, restoration and return to native flat width. No browser/console/full npm check/build/server/pin/publication here.

## Handoff
Owned assembly test/plan extend755eb296 on menu-integration; final commit metadata is in Bead v45d5 and parent report. Parent README/pins/snapshot tests/parent plans and dist evidence remain untouched. Parent must intake **f3cccc5**, run default no-env source tests, then build/capture actual final four-world XR before publication. Source-only success is not installed or physical Quest acceptance.

Native source acceptance lives in Lead session a2f85f1b-3ef5-4d89-8cb9-7484f47828c9: track-full-metric-width, track-target-lateral-extents, track-native-width-and-shadow. Worker a7db0778 completed; all owned jobs are collected before final handoff.
