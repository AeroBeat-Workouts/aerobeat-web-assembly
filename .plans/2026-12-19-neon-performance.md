# Quest gameplay and menu performance

Owner: Neon session-0b3dada8-2539-43c3-bd36-32de19a405b6. Coordinator bb75 assigns Spark C/D (CPU only) and coordinates actual Quest checks. Lead 467 integrates proven topic branches; no promotion here.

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

Next: use only served Latest on Spark C with the shared browser lock and CPU rendering. The local Spark D smoke build was not a baseline. Use approved synthetic Pro read-only gameplay with login kept on Pico, not browser login proof. No uploads or Pro Auto. Today's daily has no video. Use the Dec 16 daily or a catalog video song. Verify actual theme and settings after Play. Then reuse the canvas and texture, redraw only for new frames, compare matched runs and hand off through 467.

After video: agree ownership with 5ba9 before implementing whole-playlist preparation, durable reuse by authorized version/hash and next-song priming under ccjt9. Check cold start, restart, swaps and failure fallback. No promotion here.
