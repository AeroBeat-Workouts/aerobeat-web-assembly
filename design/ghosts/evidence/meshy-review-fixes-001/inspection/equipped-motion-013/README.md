# Equipped ghost motion — art 710ec1af

Each body has two authored motion tests and two recorded-motion comparisons. All eight movies are Blender renders. They are not headset footage.

- **Authored Boxing**, 17 seconds at 24 fps: guard and idle (0–2 s), high, middle and low jab/cross/hook/uppercut sets (2–14 s), then left and right knees (14–17 s). The knee motion is animated, not captured by a headset.
- **Authored Flow**, 12 seconds at 24 fps: eight directions (0–8 s), two dot gestures (8–10 s) and two paired swings (10–12 s).
- **Recorded**, 12 seconds at 10 fps: renderer poses sampled every third frame from a 30 fps emulated XR recording. Boxing includes the cross-body correction at 9.1–9.3 s from renderer 9e9f189. The legs are inferred, not tracked.

The four mode folders contain 54 labeled key poses decoded from the authored movies. The two `-views` folders contain front, side, three-quarter and back renders. Inspect `authored-guard-side.png`, `authored-knee-threeq.png` and `recorded-boxing-back.png` for the bend, glove, pad and waistband checks.

The renderer comparison is in its own worktree at `docs/evidence/ghost-equip-ox93x-final003-{male,female}/` (a72ab61). Use all six garments from `../../fitted/` with their matching bodies and gear. Neither the original remesh clothing nor the earlier review folders are current.
