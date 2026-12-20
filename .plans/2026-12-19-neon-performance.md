# Quest gameplay and menu performance

Owner: Astra (formerly Neon) session-0b3dada8-2539-43c3-bd36-32de19a405b6. Coordinator bb75 assigns Spark C (CPU only) and coordinates actual Quest checks. Lead 467 integrates proven topic branches; no promotion here. Goal cap: Maximum safe integer.

Dec 19, 9:27 PM ET: resumed after a session turn-end serialization error. Latest manifest confirms assembly 2a7a7a9a and UI a2310391. No gameplay measurements yet. Use the shared browser lock and keep total memory use below 92%.

### Setup diagnosis

- Problem and reproduction: open Latest integration at 1024×640 with Quest 3 emulation. Waiting for setup-vr reports `page.waitForFunction: Timeout 12000ms exceeded` instead of reaching calibration.
- Evidence: XR available, card shown but disabled, scroll arrows present. The setup screen applies scroll clipping and capability checks. The test assumed a DOM button and then a public selection callback. Neither exists here. Waiting for focus did not enable the card.
- Verification and correction: check enabled targets, click the projected down arrow and check VR again. Use real pointer input as in the integration test. If still disabled, check capability state rather than overriding the control. Confirm an active XR session before timing.

- Result at 9:29 PM ET: two native down clicks enabled VR. The served module integration-DMm58crh.js entered XR twice. The Pro relay returned paid and the controller pose measured fresh with tracking. All four Dec 16 maps advertise video, not yet proven playing. The Pro account check then needed a read of the athlete's own profile.
- At 9:41 PM ET the fixture owner had resolved the missing handle. Latest advanced to music rights consent, not Home. Requested a cleared account through bb75. Do not accept terms or write the shared profile. Guest reached Home and the Dec 16 Preview (first track 860) using the controller. This does not verify paid play. Timing counters prepared but not yet exercised. Next reach paid Home, select the Dec 16 daily and verify settings before measuring.

## Delivery order

1. In progress — aerobeat-web-assembly-sujsv. Derrick reported unplayable Quest 3 gameplay on both Aqua and Winter. Reproduce Playlist of the Day, Mix, 360, No Hop, videos enabled. Record active video draws, texture creation and frame intervals in the real game under emulated XR. Report both baselines to bb75.
2. Pending — isolate repeated allocation versus decoding and scene cost. Current UI 7420297 sends VR video to a separate player, unlike the stale shared checkout. Trace the producer before changing it. A steady video should advance without replacing textures every frame. Compare the same song and settings before and after, check video fallback, HUD readability and cleanup. Software rendering cannot establish headset speed.
3. Pending — send measured results and reviewed changes to 467. Confirm real Quest 3 separately through bb75. Do not close a headset report on emulation alone.
4. Pending after the video slice — aerobeat-web-assembly-ccjt9 (#1928). Recheck the kft3r loading, Avatar retention and flat menu findings on desktop and emulated Quest. Fix measured regressions and compare matched runs.
5. Document commands, results, review and residual gaps here and in Beads. Push owned files only. Live acceptance rows under the owner above: aqua, winter, quest3, desktop, xr-menu.

## Dec 19 direction and checkpoint

The target is a full playlist ready before countdown, reusable after restart, with countdown-only transitions and a steady 90 frames per second on headset. Sent the six-asset assessment to bb75. Source review only (menu-integration 2a7a7a9a and UI 7420297), not a measurement of Latest:

- Chart and audio: a ready second song can wait for the third for up to 12 seconds. Library saves begin after play starts. Catalog playback does not reuse those saves. Keep encoded songs on device and prime only the next decoded song.
- Covers and video: menu art lives in memory. Video opens on Playing and falls back to art. The VR video panel replaces its canvas and texture on redraw. Preserve own-server covers and KTX2 fallback.
- Theme and Avatar: worlds load on startup or switch, not between songs. Check animation cost during play. The Avatar editor uses a separate rendering context. Check retention after exit before changing it.

Use only served Latest for the baseline. The local Spark D smoke build was not a baseline. Keep synthetic Pro login on Pico; this does not prove browser login. All four Dec 16 metadata reads returned matching Mixed 360 charts with lanes and package identity (knees off). Latest still requires native pick authorization. bb75 permits cache hits only for these four songs, once per track per matched Aqua/Winter run before and after the fix. Stop and report any non-hit. Zero submitted so far. No generation, retries, scores, uploads or Pro Auto. Today's daily has no video. Use the Dec 16 daily or a catalog video song. Verify theme and settings after Play.

After video: Astra owns whole-playlist persistence and catalog reuse by authorized version/hash on kft3r. Lead 5ba9 owns queue and next-song priming. Check cold start, restart, swaps and failure fallback before delivery through 467.
