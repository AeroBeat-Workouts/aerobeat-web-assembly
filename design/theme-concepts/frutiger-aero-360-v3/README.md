# Frutiger-aero 360° panoramas, v3: fixing K6c

Derrick called v2's K6c a huge improvement and asked for five fixes: (1) the bridge's near end stopped in the meadow, (2) a more prominent city, (3) a taller cliff with the waterfall into the lagoon, (4) remove the zenith light band and stray speck, (5) high clouds in the empty upper sky. Same single-pass method as v2 (`../frutiger-aero-360-v2/README.md`): FLUX.2 klein base 4B + 360 ERP outpaint LoRA, both Apache-2.0, on cookie's RTX 3080. Live: https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v3/index.html

## Ranked picks and the five fixes

**Round 3 got all five in one image:** V3r3s5 (rank 1) and V3r3s7 (rank 2). They combine the r1 cliff view, the r2 skyline view and the cirrus prompt; no polish needed. The table below is for rounds 1–2.


| | 1 bridge | 2 city | 3 cliff | 4 band/speck | 5 high clouds |
|---|---|---|---|---|---|
| **V3a** (rank 1) | over water, city waterfront → east station (short pier on our shore at N) | still small | **tall rock headland, long waterfall into the lagoon** | **gone** | no (clean blue) |
| **V3c** (rank 2) | over water → east station | **big skyline NW–N** | low wall | **gone** | no |
| **V3b** (rank 3) | over water → east station | **big skyline** | low wall | n/a | **cirrus over the whole sky** (swirl at the zenith) |
| V3d | stub (unchanged) | small | low | **gone** | no |

No single seed has all five yet: the tall cliff and the big city came from different rounds. The upper-sky polish (`scripts/polish.py`) replaces clear blue above 35° with a smooth gradient and keeps clouds; it removes the band and specks but also any cirrus, so it is not applied to V3b.

## Round log (defect → change → result)

| Round | Defects seen (10-direction crops) | Change for the next round | Result |
|---|---|---|---|
| v3 r1 (from v2 r6; N view 55° with a bigger skyline, W view 60° of a towering cliff, E view ends the bridge at a white station, cirrus in the prompt) | Fixed: the bridge now stays over the water end to end, from the city waterfront to a small station on the east shore. Cliff is taller with a real rock face. Still: (1) the city shrinks back to a thin far strip, the model scales the pasted view down; (2) one long cirrus streak only, the upper sky is still mostly empty; (3) the meadow pushes a tongue of grass into the lagoon in front. | Narrower 42° N view in a square frame so the skyline fills it (bigger on the sphere), keep more of each view's height, and a stronger cirrus prompt. | see r2 |
| | r1 seeds 2–4: seed 4 is the strongest yet. The cliff is a tall rock headland with a waterfall into the shared lagoon (W–NW). The bridge runs over the water from the city waterfront at N to a station on the east shore. Weak: the city is still far away, and the zenith is plain blue. Seed 2 puts the athlete standing in the water, with a grass sliver crossing the lagoon. Seed 3 adds a person. | | |
| v3 r2 (42° square N view of a big skyline, 50° W, stronger cirrus prompt) | Fixed: the city is now a large skyline that spreads from NW to N on its waterfront. Cirrus now covers the upper sky and the zenith. The bridge still runs over the water to the east station. Regressed: the cliff is a low wall again; one seed adds a person on the east shore. | Final picks below are r1 seed 4 for the cliff and r2 for the city and sky. For both, an upper-sky polish (`scripts/polish.py`) replaces clear blue above 35° elevation with a smooth gradient and keeps the clouds; it removes the zenith band and specks. | final |

| v3 r3 (r1 W view + r2 N view + cirrus prompt, seeds 5–8) | Seeds 5 and 7 have all five fixes: tall headland with the waterfall into the lagoon, big skyline, bridge over water city → east station, cirrus overhead, no people. Seed 6 and 8 add people. | Stopped at 23:30 (seeds 9–10 not run). | final: V3r3s5, V3r3s7 |

## Next

Upscale the pick to 4096×2048 or 8192×4096 with an equirect-aware upscaler, swap it into the theme (`PANORAMA`), re-measure the sun and the waterfall bearing, regenerate the water mask.

Seam: wrap step 3.7–4.2 vs 7.6–8.9 inside the image. Poles: zenith clean (polished ones flat blue), nadir grass.
