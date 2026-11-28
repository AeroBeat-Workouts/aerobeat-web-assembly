# Helvetica aqua — design plan

## Direction

A calm, bright, shallow sea under a big cumulus sky, and nothing in it but clear glass. The playlist of the day is a large glass ring standing in the water, its cover sitting as a clean disc inside it. The three recommendations are glass spheres floating just above the surface, each holding its cover as a flat disc that the glass magnifies and frames. The library and `more` are glass domes half-sunk at the waterline, quieter than everything else. Type is one Helvetica-like face, set like a Swiss travel poster: flush-left, sentence case, lots of open air.

**The one memorable idea: the ring is a portal.** Holding both wrists on the ring sends a band of sunlight around the glass while the ring lifts out of the water, dripping. When it fires, the camera does not move: the playlist comes *through* the ring toward the athlete, and the three recommendation spheres float up and drift into the ring as small bubbles, like the bubbles inside the ring in the reference image.

## Palette

| Name | Hex | Role |
|---|---|---|
| Zenith blue | `#3C78BE` | Upper sky (comes from the photographed sky), the field behind the hero title |
| Cumulus white | `#F6F9FC` | Clouds, title type on sky, cover mats, glass highlights |
| Lagoon turquoise | `#2EC9CF` | Mid water, glass tint, underwater tint |
| Shallow green | `#3FDDB0` | Near water, caustic light |
| Deep sea ink | `#0B4566` | All type that sits on water or glass; wrist marker rims. A clearly blue ink, not a tinted black |
| Sunlight | `#FFD978` | The single accent: the light band that travels around the glass as arming progress, and the sun glint |

## Type

- **TeX Gyre Heros** (GUST Font Licence; a metric Helvetica clone from the TeX Gyre project). One family, two weights:
  - Bold: playlist names, `Library`, `More`.
  - Regular: song counts and the library sub-line.
- Chosen because the reference is the clean "aqua" look of turn-of-the-century glass UIs and Swiss posters, where Helvetica on photography is the whole point. Using it on purpose, large and flush-left over a real sky, is the opposite of an unconsidered default sans.
- Scale on a 1600×1000 screen: hero title 80 px bold, hero sub-line 32 px, recommendation names 36 px bold, counts 30 px, `Library` 46 px, sub-line 30 px, `More` 44 px. Tight tracking (−1%) on the hero title only.
- Colour follows the medium: white on the deep sky, deep sea ink on water and inside glass.

## Layout (1600×1000, screen pixels)

```
y    0 +------------------------------------------------------------------+
       |   Silver Songs                    cumulus band                    |
       |   Today's playlist, 20 songs                                      |
   170 |      .-------------.                                              |
       |    /    glass ring   \                                            |
       |   |     .-------.     |       ( o )        ( o )        ( o )     |
   463 |~~~|~~~~| cover |~~~~~|~~~~~~~ (sph) ~~~~~~ (sph) ~~~~~~ (sph) ~~~~| horizon
       |   |     '-------'     |      Linkin Park   Mega Man     Game Grumps|
   650 |    \______________ _ /        13 songs      10 songs     5 songs   |
       |     ~~~~ripples~~~~                                               |
   760 |  .----------.                                     .--------.      |
       | ( Library    )        open bright water,         (  More    )     |
   960 |~~'----------'~~~~~~~~ sparkles ~~~~~~~~~~~~~~~~~~~~~'--------'~~~~~~|
  1000 +------------------------------------------------------------------+
```

- `hero` ring: about x 190–710, y 170–650 above the waterline (short side ≈ 480).
- `rec-1..3`: spheres ≈ 200 px across, centres at x 920 / 1190 / 1460, y ≈ 470, gaps ≈ 70 px. Names stand on the water below them (not part of the hit area).
- `library`: dome ≈ 360×200 at the bottom left. `more`: dome ≈ 300×175 at the bottom right (above the 170 px floor so two wrist markers cannot bury it).
- Alignment: the hero title is flush-left with the ring's left edge. Recommendation captions are centred under their spheres. Everything else is open water and sky.

## Materials and lighting

- **Sky**: Poly Haven's CC0 "Kloofendal 48d Partly Cloudy (Pure Sky)", upper hemisphere only, as a 4096×1024 JPG equirect. A background sphere samples it by view direction, with elevation stretched slightly so the big cumulus enter the frame.
- **Glass**: one cheap custom shader for ring, spheres and domes. Fresnel-weighted reflection of the sky panorama, plus a strongly bent refraction direction sampling the same panorama, or an analytic water colour below the horizon. A glass ball therefore shows the classic inverted world: water at the top, sky at the bottom. A sun specular highlight finishes it. The scene behind is never re-rendered. The parts below the waterline are tinted turquoise, with a bright meniscus line at the surface. Sphere and dome centres are transparent (premultiplied blend), so the cover or label inside reads clearly and the glass frames it.
- **Water**: one opaque plane. Shallow green near the camera, lagoon turquoise further out, and Fresnel sky reflection toward the horizon. Two drifting layers of a baked noise texture provide the gentle waves, caustic light and sparkle flecks (thresholded, sun-weighted, twinkling).
- **Reflections**: mirrored copies of every glass object, drawn faintly on the water before the objects themselves.
- **Covers**: drawn once into a canvas as a circle with a white mat and an ink hairline (lesson 1: the art is framed and cannot fight the type). Recommendations without a cover get a 2×2 grid of member covers in the same disc.
- No lights, no shadow maps, no post-processing. Everything is unlit custom GLSL.

## Motion

- **Entrance** (the one orchestrated moment): the ring, spheres and domes rise out of the water in a quick stagger (≈0.9 s), leaving ripple rings.
- **Ambient**: very slow sphere bob, waves, sparkle, ripples. Quiet.
- **Hover** (one wrist): the object rises slightly, its glass rim brightens, and ripple rings spread on the water around or under it.
- **Arming** (both wrists): the object lifts out of the water, dripping (droplets fall back and make small ripples). A band of sunlight travels around the glass as progress: around the ring on the torus, around the silhouette on spheres, and over the arch on domes. A faint track shows the full path, so the athlete reads "how much is left" from across the room.
- **Hero reward beat** (hero only, after the hold completes): a 0.3 s "keep holding" lap. The full band flares, a bright head laps the ring once, and the ring rises fully clear of the water. "Keep holding" appears on the water under the ring from 45% progress onward.
- **Selected**: a soft splash (crown ripple and droplets). For `hero`, the portal: the cover disc travels out through the ring toward the athlete and grows, the member covers stream through after it, and the recommendation spheres float up and drift into the ring as small bubbles. The camera stays still. Other targets splash and bob.
- **Wrist markers**: small glass droplets with a deep sea ink rim and a white highlight, so they read on sky, cloud, water and cover art. Over the water they cast expanding ripple rings onto the surface beneath them. They shrink slightly when over `more`.
- `prefers-reduced-motion`: no bob and no entrance stagger. State feedback stays.

## Hit areas (lesson 3)

Each target registers an invisible, flat, camera-facing hit plane that matches its visible silhouette: the ring's projected outline above the waterline, a sphere's diameter square, and a dome's visible cap. Glass objects, reflections and captions are not part of the hit area. Verified with `window.__hands.targetsOnScreen()`: every short side ≥180 px (`more` ≥170 px) and every gap ≥60 px.

## Performance (lesson 4)

Unlit custom shaders only. On software rasterisers (SwiftShader), MSAA is off and rendering is paced to a steady rate so frames do not queue. Every material, including splash, drip and ripple effects, is drawn once during a warm-up before `window.__compReady` is set, so no shader compiles mid-hold. Animation uses wall-clock time, so screenshots reflect real elapsed time.

## Review against the brief and the skill's generic defaults

- *Generic first draft I would have produced*: six frosted-glass rounded cards over a beach photo, a "PLAYLIST OF THE DAY" eyebrow, the same progress ring on every card, and the title over the cover. **Changed**: each target class is a different glass object (ring, sphere, dome), so hierarchy comes from object size and type, not one card style. Progress is light travelling *inside the glass*, shaped by each object.
- *Eyebrow label*: none. The hero sub-line is plain information: "Today's playlist, 20 songs".
- *Meta strings and em-dash labels*: none. Counts are written "13 songs".
- *Helvetica as a default?* Normally a neutral sans is a tell. Here it is the direction itself (the reference's clean aqua look), so it is used large, flush-left and with intent, in one family only.
- *Palette*: not cream/terracotta, not black and acid. Sky, water and glass, with one warm accent (sunlight) reserved for progress, so it means "your hold is working" and nothing else.
- *Boldness in one place*: the ring portal. The spheres are calm. The domes are the quietest objects on screen: low, small and inked.
- *Lessons from the first six comps*: covers are framed discs inside glass with a white mat (1); `more` is ≈175 px tall, and the markers shrink over it (2); flat hit planes are used (3); shaders are cheap and pre-warmed (4); the hero alone gets a reward beat (5).
- *Plan changes from review*: the rec names first sat in the sky above the spheres, but the sky near the horizon is pale haze, so they moved onto the water in ink. The hero title first sat on the water under the ring, but that crowded the library dome, so it moved to the sky as a poster headline. Decorative idle bubbles inside the ring were cut: the recommendations become those bubbles on selection, so they appear only when they mean something.

## Changes from plan made while building

- The recommendation names became 36 px bold plus 30 px counts, centred on the water under each sphere, as planned. Even so, the captions are not part of the hit areas.
- The hero hit plane covers only the ring *above* the waterline (464×407 px), not the full torus bounds.
- The domes register their visible cap only (403×200 and 363×180 px), not the hemisphere bounding box.
- Reflections are not mirrored copies with the full glass shader. That was the frame-time killer (see round 1). They use a tiny separate shader: a wobbling rim of light plus the progress band, fading with depth.
- The portal gained a "water skin" across the ring: rippling concentric light that the cover pushes through. Without it, the cover just moved forward and did not read as going *through* anything.

## Capture–critique log

Every round ran `node design/style-comps/_shared/capture.mjs helvetica-aqua` from the repository root. Every run exited 0 and printed `targets on screen (6): hero, rec-1, rec-2, rec-3, library, more`. Between rounds, I used a private Playwright probe in `/tmp` (not the shared script) to measure the `targetsOnScreen()` rectangles and gaps, time the frames, and screenshot hover/arming/selected on the non-hero targets.

### Round 1

*Critique.*
- The direction landed on the first pass. The real cumulus sky, the turquoise-to-green sea and the clear glass ring with its framed cover read like the reference.
- Sizes passed straight away: hero 464×407, recs 201×201, library 403×200, more 363×180. The smallest gap was 63 px (rec-2/rec-3).
- But frame time was poor: 14 fps in SwiftShader. Toggling groups showed the panorama lookups were the cost: the reflection copies ran the full glass shader, and the water evaluated the sky twice per pixel.
- The progress band was a flat opaque yellow stripe painted over the glass. It looked like a sticker, not light inside glass.
- The water reflections of the domes and spheres were full-strength duplicates, which doubled the visual noise in the lower half.
- A bare white seam showed at the top of the ring (the band's start).
- The selected frame showed the cover flying forward, but nothing said "through the ring". Two recommendation spheres drifted to the wrong side.

*Changes.*
- Added a 512×128 copy of the sky for glass and reflections, so only the visible sky uses the full panorama. Dropped the seam-fix derivatives, sampled the sky once in the background shader, and used nearest-mip filtering.
- Wrote a dedicated cheap reflection shader (round 2).
- Moved the sky yaw so the biggest cumulus sit behind the spheres and above the title.

### Round 2

*Critique.*
- 21 fps under SwiftShader, up from 14. The reflections are now faint, wobbly rims that fade with depth, which is much closer to the reference.
- The torus band now follows the tube's front ridge in local space, so it reads as a ring of light around the glass.
- The arming shot landed at about 95% progress. A frame-timeline probe showed why: the screenshot is requested about 440 ms into the 520 ms hold but SwiftShader takes about 600 ms to deliver it. Unpaced rendering gave the same result. The capture timing cannot be fixed from the comp side without faking progress, so I did not fake it. Instead, the near-full state was made worth looking at: "Keep holding" appears from 45%, and the reward beat (a bright lap of the full ring, 0.3 s) follows the hold.
- The band was still an opaque cream colour.
- The selected frame: the cover was too big and covered the ring, so the "portal" was lost.

*Changes.*
- The band became tinted refraction: the glass keeps showing the inverted world, coloured and brightened like sunlight caught in the tube.
- Added the water-skin membrane across the ring.
- Gave the member covers a bubble crescent so they arrive as glass bubbles, not flat stickers.
- Made the sparkle flecks stronger and the sphere hover rim brighter.

### Round 3

*Critique.*
- Selected now reads as a portal. The skin of light ripples across the ring, the cover has come through it toward the athlete, and the member songs fan out to the right.
- But the three recommendation spheres had not yet arrived in the ring by the time of the selected shot, and one sat on top of the cover.
- The bright progress head wrapped around to the 12 o'clock start when progress reached 1.0, which drew a white notch.

*Changes.*
- The recommendations now start drifting during the reward beat and take 0.85 s. Their target angles are on the left of the ring, so they never cross the cover's path.
- The cover ends smaller (470 px) and further right, so the ring stays visible beside it. The member covers move out accordingly.
- The progress head is clipped at the end of the band.

### Round 4 (final)

*Critique.*
- **Idle**: one dominant glass ring with a clean framed cover, a headline in white Heros on the sky, three calm glass spheres with ink captions on the water, and two quiet domes. Lots of empty sea and sky. It reads as a place first and a menu second.
- **Arming**: the ring is lifted, sunlit almost all the way round, ripples spread on the water, drips fall, and "Keep holding" sits under it.
- **Selected**: the three recommendation spheres are now small bubbles inside the ring, the water skin ripples, the Silver Songs cover has come through toward the athlete, and the songs follow.
- Probe of the other targets: Mega Man arming shows a sunlit arc around the sphere plus drips. Its selection splashes and the sphere dips. `more` hover gives ripple rings, and the wrist droplets shrink over it. `more` arming sends a sunlight arch over the dome.
- Measured on the final build: hero 464×407, rec-1/2/3 201–204×201, library 403×200, more 363×180. Smallest gap 63 px (rec-2/rec-3). About 21 fps in SwiftShader (it runs at the display rate on a GPU).
- Remaining weak points are listed in the report.
