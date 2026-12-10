# Solo equipment 002: round 2, paused

**Status:** paused at 14:32 ET on Derrick's instruction while the Ghosts Lead produces orthographic turnaround sheets. **Not converged:** all four fresh saber critics returned SIGNIFICANT ISSUES REMAIN, and no glove critic ran before the pause. The board is at `index.html`.

**Time:** 13:48–14:35 ET, about 47 minutes. **Iterations:** saber 10 render loops and 4 critic rounds; glove 6 render loops.

## Outputs

| Asset | File | Triangles | Materials | Fit |
|---|---|---|---|---|
| Flow saber | `saber/flow-saber-solo-002.glb` + `.blend` | 1,448 / 1,500 | 4 (white, dark, glow, glass), no texture maps | 0 grip vertices inside any of the 4 posed grip hands; min clearance 0.45–0.84 mm |
| Boxing glove × 4 | `glove/boxing-glove-solo-002-body-{high,low}-{left,right}.glb` + `.blend` | 2,432 each / 2,500 | 4, plus vertex colour | Each cuff is fitted to its own forearm sections: 0 points outside, clearance 3.7–4.5 mm. 2 of 2,630 fist points sit about 1 mm outside the shell. |

The saber length now matches the game. The in-game saber is 0.75 world units (`EQUIPMENT_SABER_LENGTH_WU`; `flow-saber-v1.glb` spans 0.75 along −Z). The saber factory scale is 2, so the asset runs from −0.024 to +0.726, which is 0.75 in total.

## Method

- The same live `bpy` server on spark-c (CPUs 0–7, 8 GiB, no swap). Each piece is described in `parts-saber.json` / `parts-glove.json`.
- Critics are fresh standalone subagents that only review. Each one received the reference sheet, the head crop, side-by-side renders and the parts manifest. Their reports are in `critics/saber-critic-0N.md`, and the images they saw are in `critics/images/`.
- Glove panels are curved patches ray-projected onto the subdivided shell. The organic cyan glass carries three-tone vertex-colour cells as a stand-in for the hex pattern (`COLOR_0` multiplies the base colour). The palm mesh uses vertex-colour rows.
- Glove cuffs are four closed ring lofts. Each one's inner wall is the largest radius of its own posed forearm section in each of 16 directions, plus a 6 mm margin. The upper glove is shared across the variants.

## Where the critic loop stood

The saber went from 9 issues (critic 01) to 9 (critic 04), but the content changed. The blade identity, crown layers, panels, button, strap and pommel were all reworked.

Still open:
- the S-curve side profile and the U-shaped glow line along the lower side panel;
- the head width, where critic 03 said "too wide, like a bulb" and critic 04 said "too narrow, like a bottle cap";
- the blade colour and transparency, which critics judge differently without bloom.

The turnaround sheets should settle these conflicts.

The glove still needs its first critic. Known gaps: the panel outlines are simpler than the reference; the hex pattern is vertex-colour cells, not geometry, because a geometric hex pattern does not fit 2,500 triangles; the cuff glass windows are rectangular; the forward fist curl is moderate.

## Not done

Nothing here has been tested in the app, the PlayCanvas renderer or on Quest, and there is no art acceptance.

## Handle-connection pass (14:46–15:21 ET, after Derrick's feedback)

Derrick said the handle parts looked detached. The fix is one continuous shell loft: pommel, fitted grip, shoulder, crown and emitter are now a single mesh, smoothed along the shaft and around it, and clamped so it never cuts into any of the four posed grip hands. Glow tabs became face inlays instead of separate pieces. The button is oriented to the surface normal and seated in it. The lanyard is a thin cord loop hanging from an eyelet in the pommel base.

- **Six fresh handle critics** (`critics/handle-critic-01..06.md`): critics 01–04 found significant issues, mostly the strap attachment. **Critics 05 and 06 both returned NO SIGNIFICANT ISSUES LEFT WITHIN BUDGET.** Between them, the lanyard got a sideways bow; a button-depth tweak was tried and reverted.
- **Output:** `saber/flow-saber-solo-002h.glb` + `.blend`, 1,484 triangles, 4 materials, no textures. Fit: 0 grip vertices inside any of the 4 posed hands; min clearance 0.45–0.84 mm. Board: `board/handle/` (before/after, hilt vs reference).
- **Remaining minor items:** eyelet readability, the button bump in side view, the crown collar step, panel top ends.

## Round 3 — paused (Derrick, 22:03 Dec 9)
Adversarial close-up critic loop ran saber A1–A30 and glove G1–G8; all returned SIGNIFICANT ISSUES REMAIN.
Derrick's verdict: the hilt is decent; nothing is close to the renders yet. The glove is unusable: there is a large gap or horizontal stretch between the wrist cuff and the glove body.
Next step: proper rendered turntable references made from Derrick's renders. Modelling resumes against those once he approves them.
Exported models and board: `round3/index.html`. Latest working tools: `tools/saber3.py`, `tools/glove2.py`.
