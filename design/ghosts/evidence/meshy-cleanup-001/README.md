# Meshy saber cleanup 001 (work in progress)
Source: Derrick's Meshy `AeroBeat-Flow-Sword.glb` (166k tris, 3×2048 maps). Reference: `aerobeat-lightsaber-turnaround.png`.
Current GLB: `flow-saber-meshy-clean-001.glb`, 1,500 tris, one baked 2048 colour atlas for the hilt plus flat materials. Blender-only; not yet tested in PlayCanvas or on Quest.
Done:
- Removed both Meshy strap loops and the stray shards; added one flat strap band on the pommel side.
- Replaced the tapered cone blade with a round 12-sided blade with a domed tip, emissive core and glow sheath, ending at 0.715 (hilt 0.18 of 0.75).
- Masked the garbled AEROBEAT lettering and added a clean italic AEROBEAT that reads top to bottom on the front grip, plus a small dark wordmark on the back of the head.
- Replaced the torn emitter rim and pommel end with clean lathed caps (glow ring band; dark end cap with end ring).
- Decimated the hilt to about 900 tris and baked the colour.
- Fitted the grip to the 4 posed ghost grip hands with 0 penetrating verts, using a smooth radial squeeze (narrowest point about 45%). Tradeoff: the grip reads slimmer than in the turntable.
Adversarial critics M1–M8 (turntable close-ups): all SIGNIFICANT. Open items: head bake smears and stepped collar, white bake noise, the honeycomb grip texture, and the strap's cross-section and anchor.
Board images: `board/` (s*-turntable-8.png, s*-details.png, fit_*).
