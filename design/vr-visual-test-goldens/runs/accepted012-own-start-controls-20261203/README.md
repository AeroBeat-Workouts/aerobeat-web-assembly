# Accepted 0.1.2 controls: capture timing is not repeatable

These are two independent runs of genuine public 0.1.2 against its original own-audio-start reference images. The same daily pair (155 → 849a), own-audio +1 s target, Quest 2 emulation, CPU ×4, software rendering, viewport 1280×720 and unmasked comparison were used. The matcher averages 1/8, counts pixels with a channel difference above 25, and permits at most 5%.

- Run A: song1 3.33% PASS; song2 5.16% FAIL.
- Run B: song1 9.64% FAIL; song2 9.57% FAIL.

Original PNG bytes, actual production-clock sidecars, runner output and exact owner manifests are retained in `a/` and `b/`. Run A also includes its phase profile. The parent inspected all four images: the track, score panel and sky framing are stable, while the water and floating shapes have different animation phases. This does not establish how much of an older candidate's difference is a product regression.

The theme advances a capped-delta scene accumulator rather than using the audio or XR clock. The old reference and A's song2 screenshot-before scene phases differ by 1.227 s; each asynchronous screenshot spans about 0.7 s of live scene/audio progression. The historical PNG's exact phase is unknown. No clock was reset or frozen, image altered, mask added or threshold relaxed.

Coordinator 43415 authorized corrected, paired genuine 0.1.2 references at the same own-audio +1 s on Dec 3 at 11:26 ET. The existing natural PRESTART scene alignment may be used only in the separate visual case. Original references and these failed controls remain diagnostics. New paired controls must be measured; no new passing result is asserted here. Natural transition performance remains a separate uninstrumented acceptance run with 5.5 s/250 ms limits.

Evidence is local-built browser emulation, not physical Quest or an installed combined fix. Bead: aerobeat-web-assembly-kpb9; owner: C19.
