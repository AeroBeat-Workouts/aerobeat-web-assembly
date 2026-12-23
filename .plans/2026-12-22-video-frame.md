# Gameplay video uses the active theme’s panel frame
Active · Dec 22 · hoqgg / #2226 · session-dd3b5131-dceb-44e7-a05a-ef9ac29c3702 · maximum safe integer rounds.

Derrick reported a white outline in Aqua at 11:47 PM ET. Preserve video size, position, rounded clipping and playback. Use the existing common panel frame, not another styling system. Follow-up to ruda5 / #2133 and the Dec 1 theme kit. Coordinator bb75 assigned the fix and 81cf owns publication.

1. Claimed and mirrored. Trace theme selection, compare other panels and reproduce Alt Rock Rush → New Divide with video. Latest e4ba33dd / UI 17e8871d / renderer cfe9c2cf. Work only on fix/hoqgg-theme-frame; stack renderer changes on 7915a6d2.
2. Correct the bypass at source. Use focused existing checks and record affected docs here. No unrelated changes.
3. Compare before/after flat and emulated Quest on Aqua and a second theme. Spark D under Backend3 claim, browser slot 2 only. Tracker here: video-aqua-flat, video-aqua-xr, video-other-flat, video-other-xr, video-latest.
4. Get fresh artifact review, push verified pins to 81cf and bb75; distinguish installed acceptance from local results. Close after Latest verification.

## Diagnosis before repair

Derrick saw a white stroke instead of glass. The prior ruda5 fix handled aspect, upload rate and decorations but its XR plane copied three styles. It always painted a rim. Aqua actually has no painted rim: kit.js uses a rounded, reflective glass mesh. Passing null to paintFrame alone still draws white highlights. The transition cue names also cannot distinguish Aero from Aqua. This explains the mismatch without a decoder or playback fault. Use the active kit panel for the video surround rather than extending the sign styles. Keep video sampling and layout separate. Confirm the rendered difference, fade, playback and added draw cost with real captures; source inspection alone cannot confirm them.

Worker ec443afc-9be1-4342-ba8e-40c5798788c3 found no second hosted bypass; flat score/song, pause and between use common panels. It changed the renderer and placement checks. Worker 23181b61-756d-4389-8f4a-467f2dc27485 located the muted cut and prepared the offline journey. This uses New Divide video with a synthetic chart and tone, not a live playlist download.

## Dec 23 — candidate built, visual review pending

Pushed UI 6238e375 and renderer 276ad50f. XR now uses the kit’s real frame and composites video into its face. A visible slab adds one draw relative to the old plane. The renderer still owns the decoded frame callback, fit and placement. A runtime test exposed a temporary kit replacing the app binding; the lookup now keeps the original live kit. The new test changes Winter → New Year → Aero → Aqua and compares the slab with a normal panel.

Spark D built e4ba33dd before and with both supplier changes. Video panel, menu kit runtime and transition sign checks passed. Scratch: hoqgg-dd3b-31ts. Baseline job bash-209 queued for slot 2 behind lane-change captures. Next: inspect before/after gameplay on both surfaces, get independent review, then hand off. No installed result yet.
