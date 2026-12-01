# Moving monorail for the frutiger-aero 360 v4 panorama — prototype

Two ways to put a moving train on the painted lagoon bridge, compared on a flat screen and in VR.

- **(a) sprite** — the side-view train picture (`train_s3_rgba.png`) drawn on a thin ribbon that
  follows the measured deck line and turns about the track to face the viewer. The sky is
  `../pano/V4.jpg`, which still has the painted bridge.
- **(b) 3D mesh** — a low-poly deck, 19 pylons, a low-poly glass station and a 3-car train, on
  `../pano/V4-nobridge.jpg` (the bridge and the east glass station painted out).

The train crosses in 25 s, stops 3 s, and comes back.

**Recommendation: (a) sprite.** It is the more convincing of the two today, and it costs almost
nothing on Quest. Option (b) is the only one with honest depth in VR. But until the bridge model
is close to the painted bridge's detail and light, it reads as an untextured CAD bridge pasted into
a painting. Details are below.

## Open it

Serve `aerobeat-web-assembly/design` over HTTP and open
`theme-concepts/frutiger-aero-360-v4/train/index.html`. Use the buttons to switch (a)/(b),
jump to the front or bridge view, pause, and enter VR (the VR button shows only when WebXR VR is
available). Drag to look around and scroll to zoom. URL options: `?mode=b`, `?t=8` (start time),
`?pause`, `?sprite=1|2|3`, `?travel=25`, `?bias=1.2` (sprite blur), `?noocc` (no deck occluder for (a)).

Screenshots: `flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node shots.mjs [a|b]`
writes `shots/`:

| file | what |
|---|---|
| `a-flat-mid.jpg`, `b-flat-mid.jpg` | 1600x1000, bearing 18°, pitch −1°, fov 50°, train mid-bridge |
| `a-flat-station.jpg`, `b-flat-station.jpg` | same view, train near the station |
| `a-zoom.jpg`, `b-zoom.jpg` | 2.5x crop around the train from the mid-bridge frame |
| `a-station-view.jpg`, `b-station-view.jpg` | bearing 50°, fov 24°, the train arriving at the east station |
| `a-vr.jpg`, `b-vr.jpg` | IWER Quest 3, local-floor, head turned 18° toward the bridge |
| `compare.jpg` | rows: mid, zoom, station, station view, VR; left (a), right (b) |

These were rendered with llvmpipe (no GPU in the sandbox). Real-GPU and on-headset checks are
still to do.

## Measuring the bridge

`track.json` was not used; it was too noisy. `make-track.py` holds the hand-read numbers from
zoomed, gridded crops of `V4.jpg`, made with `work/grid.py`:

- the deck top edge: 28 points from x=936 (city end, y≈495) through the crest at x≈1052–1064
  (y=470) to x=1336 (station end, y≈507);
- 16 pillar feet where the pillars meet the water.

The depth of each deck point comes from the pillar feet. Ground distance is
d = H / tan(depression of the foot). That depth is then smoothed and kept on the deck pixel ray,
so the 3D path projects back onto the painted deck.

**Scale finding.** With the requested eye height of 1.6 m above the water, the painted train
(70 px at x≈1180–1250) works out to only about 8 m long. The pillar spacing works out to about 4 m,
and the deck sits only about 4 m above the water. That is a toy bridge. The painting reads as if
the viewer stands on the grassy hill about **10 m above the lagoon**. At that height, the painted
train is about 49 m, the pillar spacing about 23 m, and the deck about 25 m above the water, which
are believable monorail numbers.

So the prototype keeps the eye at 1.6 m above the viewer's floor (local-floor VR), and puts the
water at y = −8.4 m. The track is about 690 m long, 117–260 m from the viewer, plus a long
foreshortened run to the station about 590 m away. Both trains are 48 m long, which matches the
painted train's 70 px.

## Why (a) wins for now

- **Scale and placement.** Both options project onto the same measured line. In (a), the train
  sits on the painted deck. A depth-only copy of the deck hides its skirt behind the near parapet,
  as the painted train was. In (b), our deck mesh replaces the painted one, so placement is right
  by construction. The station end is about 600 m away, where both trains shrink to a few pixels.
- **Lighting match.** The (a) sprite is a rendered train picture. Its soft white body and glossy
  glass fit the painting's style once it is desaturated, lifted toward the haze, and slightly
  mip-blurred (`uBias`) to the panorama's softness. In (b), flat-shaded boxes lit by a guessed sun
  and a lagoon-green bounce are clean but plainly CG. They have none of the painted bridge's soft
  gradients, rail detail or green underside glow. The pylon reflections help (b) sit in the water,
  but it still looks like a different art style.
- **Parallax in VR.** At 120–600 m, the stereo disparity between the eyes is under about 0.03°,
  and head movement inside a play space shifts the train by less than 0.5°. The panorama is flat
  too, so (b)'s real depth buys almost nothing visible, and the cylindrical billboard never shows
  its flatness. The sprite would only give itself away from far off the track axis, which cannot
  happen from this viewpoint. It also shows near the station end, where the line turns almost
  straight away from the viewer and the ribbon is seen very edge-on. There it is a few pixels tall,
  so it is acceptable.
- **Cost on Quest.** (a) is one 28-segment ribbon (58 vertices), rebuilt on the CPU each frame,
  plus one 1360x110 RGBA texture with mips (about 0.8 MB), one depth-only deck draw and one blended
  draw. (b) is about 10–15k triangles in 4 draws plus reflections. Both are cheap. (a) is cheaper
  and stays cheap if more trains or other moving props are added.

## Honest limits

- The depth comes from hand-read pillar feet. Points from x≈1280 to the station rest on 3–4 feet,
  so the far end's distance is the weakest number (±30%). It only changes the train's size at the
  far end, which is a few pixels.
- (a) is a side view. As the train comes out of the city end, the real train would show its nose
  turned slightly toward us, and the sprite cannot. It is too small to notice at bearing 18°.
- (a) relies on the painted bridge. The panorama with the bridge must not be swapped for the
  no-bridge one, and any rework of the panorama means re-measuring (`make-track.py`).
- (b)'s deck is a smooth loft of the measured line, so small kinks in the hand-read pixels show as
  gentle waves in the deck edge. Smoothing the pixel line or fitting a spline would fix this.
- (b)'s station is a simple low-poly glass hall with a mullion grid, a white roof slab, a platform
  canopy and a plinth in the water. It is placed at the painted station's bearing (x≈1346 on
  `V4.jpg`) and about 600 m away. It reads correctly as a building, but it is plainer than the
  painted one, which had curved glass. The no-bridge panorama has a soft hazy smear just east of
  where the station was painted out; the model covers only part of it.
- In (a), toward the station end, the sprite's bottom edge sits slightly above the painted deck in
  the narrow station view (`a-station-view.jpg`). The deck line there rests on only a few measured
  points.
- The flat 1600x1000 shots and the IWER shots are software-rendered. The haze and sprite blur were
  tuned by eye on those shots, not on a headset.

## Files

- `index.html`, `train.js` — the PlayCanvas page (import map → `../../../theme-demo/aero-360/lib/playcanvas.min.mjs`).
- `make-track.py` → `track.measured.json` — the measured deck path in world metres.
- `shots.mjs` — the screenshot tool (it runs its own static server for its lifetime).
- `work/train_s*_bleed.png` — the sprites with colour bled into transparent pixels, so their
  mipmaps get no dark fringe. `work/grid.py` makes the gridded measuring crops.
- Inputs: `train_s{1,2,3}_rgba.png` (FLUX.2 klein 4B, Apache-2.0), `painted-train-crop.png`.
  `track.json` was kept but not used.
