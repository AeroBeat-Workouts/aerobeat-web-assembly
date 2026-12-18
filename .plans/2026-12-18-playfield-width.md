# Keep the playfield wide enough for every target and obstacle

Derrick approved the repair on December 18. Assembly Bead aerobeat-web-assembly-zbbtp. Lead and acceptance tracker: session-e8f34bda-89ce-4de0-b650-c54ed198ea65. Goal cap: Maximum safe integer. Worker 997e14de-0fd7-44f1-a9ca-5ae8d2ee14c2 owns Guest runner discovery. Both topic worktrees use fix/zbbtp-width under /media/derrick/gambit-sdxc/aerobeat-zbbtp.

1. Source reproduction on Latest (Assembly 25c0a28f, renderer 48928d57) complete. Next compare the real Guest path, lane transforms and calibrated obstacle edges.

### Diagnosis, before edits

The track must cover all four columns without becoming narrower in physical space. The pinned 0.0.13 glass vertices span ±2.1 world units. Assembly sets the XR rig scale to the inverse cell size. Renderer xrTrackJoinGeometry converts a fixed 2.52 metres into world units; addTrack divides by 4.2 for the mesh scale. The wall keeps its authored 4 minus 0.06 width. Calling that geometry with the existing validator’s 0.7 metre Boxing cell gives 3.6 units of glass versus 3.94 of wall: 11.9 cm outside each edge. The 0.425 and 0.6 cases fit. Earlier native-only sizing narrowed ordinary Boxing; 1091ced replaced it with a fixed physical width and even asserts the wide-rig shrink.

First fix: enforce both minima and test actual edges rather than only width equality. Second possibility: without a theme floor the join is null and the original narrow Boxing fallback can recur. Check that path and Mixed transitions at ordinary reach; this extreme case alone does not identify the playtest calibration. A bad asset is less likely given the vertex readback. Verify with old/new scene output and Guest captures, not a chart or collision change.

2. Source complete. Renderer 2109257 preserves the four-column width and the physical minimum at a platform join. A second failure occurred at 200% size: a Flow arrow centred at 1.5 reached 2.28 beyond the desktop edge at 2.1. The track now covers the configured outer centres plus a scaled cell even between beats. Reach and chart placement are unchanged. Renderer checks passed (check:renderer); full check stops on the same missing transitionDestinationLaneFrame type as 48928d57.

Worker 2972e80f-c0a6-4aab-879e-9799e5afbb0b supplied the Assembly matrix. Run npm run test:playfield-width with the updated renderer, also part of test:unit. The old renderer fails on a Boxing bomb at −1.89 versus −1.8. Candidate supplier snapshots pass 120 combinations, 60 required webcam turn rejections, 1,260 frames and 17,760 visible objects. These are source fixtures, not streamed songs: five difficulty samples from the Expert fixture, Flow/Boxing/Mixed, turns off/90/360, knees on/off, webcam and VR, default and wide calibration, before and at cuts. Authored transitions: 58 passed, one skipped.

3. Active: private baseline and candidate built and staged on Chip. Wait for c99a handoff before taking the capture lock, then pass to session-992441ca-a9bb-4f92-a9b7-2649d179e59b. Capture Guest desktop and emulated Quest gameplay. Store stills on cookie, obtain fresh independent review and resolve findings.
4. Pending: document behavior, push owned changes, hand to 467 for integration, verify Latest Game and latest-ui before closing.

Tracker keys: variants, desktop, iwer, latest-game, latest-ui. References: Assembly verification standard (Nov 30), release process and theme kit (Dec 1), quarter-note playfield (Oct 19), generated-chart-service-api December 12 decisions. No release, chart regeneration or new controls.
