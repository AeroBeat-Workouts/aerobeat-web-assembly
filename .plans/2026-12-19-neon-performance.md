# Quest gameplay and menu performance

Owner: Neon session-0b3dada8-2539-43c3-bd36-32de19a405b6. Coordinator bb75 assigns Spark C/D (CPU only) and coordinates actual Quest checks. Lead 467 integrates proven topic branches; no promotion here.

1. In progress — aerobeat-web-assembly-sujsv. Derrick reported unplayable Quest 3 gameplay on both Aqua and Winter. Reproduce Playlist of the Day, Mix, 360, No Hop, videos enabled. Record active video draws, texture creation and frame intervals in the real game under emulated XR. Report both baselines to bb75.
2. Pending — isolate repeated allocation versus decoding and scene cost. Current UI 7420297 sends VR video to a separate player, unlike the stale shared checkout. Trace the producer before changing it. A steady video should advance without replacing textures every frame. Compare the same song and settings before and after, check video fallback, HUD readability and cleanup. Software rendering cannot establish headset speed.
3. Pending — send measured results and reviewed changes to 467. Confirm real Quest 3 separately through bb75. Do not close a headset report on emulation alone.
4. Pending after the video slice — aerobeat-web-assembly-ccjt9 (#1928). Recheck the kft3r loading, Avatar retention and flat menu findings on desktop and emulated Quest. Fix measured regressions and compare matched runs.
5. Document commands, results, review and residual gaps here and in Beads. Push owned files only. Live acceptance rows under the owner above: aqua, winter, quest3, desktop, xr-menu.

Next: build isolated assembly 1943ce52 and UI 7420297 on Spark D, then run the release benchmark with the reported selection. Shared main checkouts are dirty and divergent; leave them alone.
