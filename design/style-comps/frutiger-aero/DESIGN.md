# Frutiger aero — design plan

## Direction

A bright, optimistic eco-utopia seen from a sunny grassy shore. The athlete stands on a glossy green bank dotted with daisies, looking over a crystal turquoise lagoon toward white organic architecture: a ribbed greenhouse dome, a rounded glass pavilion, a sweeping white monorail, slim glass towers and blue mountains under a saturated cobalt sky with a sunburst. Big dewy leaves frame the top corners, the sun breaks through them and throws a lens flare across the sky. This is the 2000s "Vista wallpaper" promise: nature and clean technology in harmony.

The interface lives in that place as glass. The playlist of the day is a **terrarium bubble**: a big glass orb resting on the shore with moss and ferns growing in its base and the playlist's cover on a white mat floating in the middle. The three recommendations are **iridescent soap bubbles** drifting over the lagoon. Library and More are **clear glass pods** lying on the grass; Play is the one **cobalt gel pod**, the Vista "start orb" colour, the only saturated button on screen.

**The one memorable idea: everything is a bubble, and bubbles lift off.** Things that leave float up and away into the sky, shrinking and fading like released soap bubbles; things that arrive drift down out of the sky and settle with a small bounce and a burst of sparkles. The terrarium bubble is the exception that proves the rule: when chosen, it floats across to the centre of the lagoon carrying its playlist, while the songs drift down around it.

## Palette

| Name | Hex | Role |
|---|---|---|
| Vista cobalt | `#1E5BD6` | Upper sky, the Play gel pod |
| Lagoon turquoise | `#1BC6C6` | Water, glass tint, soap-film base |
| Meadow green | `#56C43A` | The grassy shore, moss, leaves (with a deeper `#1F8A3A` for shade) |
| Cloud white | `#F7FBFF` | Clouds, architecture, every content mat |
| Deep ink | `#0B3470` | All type on mats; wrist droplet rims. A clear navy, not a tinted black |
| Sun gold | `#FFD23F` | The single accent: sunlight travelling around the glass as arming progress, the "Keep holding" pill, the sun core |

Supporting tints (not identity colours): horizon aqua `#A6E6FF`, sand `#F2E2B4`.

## Type

- **Selawik** (SIL OFL 1.1, Microsoft). It is the open, metric-compatible stand-in for Segoe UI, the Windows Vista system face, so it is the most literal Frutiger-Aero voice available under a free licence: humanist, open apertures, friendly but technical.
  - Bold (700): playlist names, `Library`, `More`, `Back`, `Play`.
  - Semibold (600): the "Keep holding" cue and the gel button sub-line.
  - Regular (400): song counts and sub-lines.
- Scale on a 1600×1000 screen: hero title 46 px bold, hero info lines 30 px, recommendation and song names 28 px bold, pod titles 44–46 px, pod sub-lines 28 px. Nothing a viewer must read is under 28 px.
- Sentence case everywhere. Ink on white mats; white on the cobalt gel.

## Layout (1600×1000, screen pixels)

```
y    0 +------------------------------------------------------------------+
       |\\ leaves  (sun)  \\   flare ghost     cloud         balloon  // lv |
       | \\  ~sunburst~                                                //  |
   150 |       .------------.                                             |
       |     /  terrarium     \      ( iri )                  ( iri )      |
       |    |    .--------.    |            ( iri )                        |
       |    |    | cover  |    |     Linkin    Mega Man      Game Grumps   |
   430 |    |    | Silver |    |  cliff  glass city towers   dome  pavilion|
   505 |~~~~|~~~~| Songs  |~~~~|~~falls~~~~~monorail~~~~~~~~~~~~~~~~~~~~~~~~| horizon
       |    |    '--------'    |       turquoise lagoon, sand shallows      |
   645 |     \___moss_ferns___/ \___                                 ___/  |
       |  grass, daisies          \___  fish  ~~~~~~~~~~~      ___/ grass  |
   770 |   .--------------.            \______________________/ .-----------.|
       |  (  Library       )                                   (   More    )|
   970 |   '--------------'   daisies             daisies       '-----------'|
  1000 +------------------------------------------------------------------+
```

- `hero` terrarium orb: centre (430, 400), radius 245 → about 490×490, resting on the grass where the shore curves in.
- `rec-1..3`: soap bubbles 200 px across, centres x 930 / 1195 / 1460 at slightly different heights (330 / 300 / 330) so they read as floating, not as a grid. Gaps ≥ 65 px.
- `library`: clear glass pod 400×200 on the grass, bottom left. `more`: pod 350×180, bottom right.
- Preview screen (any playlist): the orb at the centre (800, 400); four song bubbles in two columns (x 290 and 1310); `Back` pod bottom left, `Play` gel pod bottom right — the same positions as helvetica-aqua.
- Alignment: content inside each object is centred on its mat. The scenery is composed so the architecture sits in the band between the targets (below the recommendation bubbles, between orb and bubbles), never behind a label.

## Materials and lighting

- **Sky** (procedural, in the background shader): cobalt zenith to aqua horizon, a hot sun at the top left with a slow-turning sunburst of rays. No photo: a procedural sky keeps the cobalt saturated and the sun exactly where the composition needs it.
- **Clouds, mountains, city, architecture, waterfall cliff, hot-air balloon**: painted procedurally into canvas textures at startup and placed as world-space plates at the right depths. Glossy gradients, white ribs, vertical highlight stripes on the towers. A faint mirrored copy of the far shore wobbles in the lagoon.
- **Waterfall**: a small animated shader strip on the mossy cliff, with a mist pool.
- **Ground** (one shader): the lagoon (turquoise over visible sand in the shallows, caustic light, sun glints, Fresnel sky reflection toward the horizon) and the shore (glossy rolling meadow, sunlit sheen, blade texture, procedural daisies, a sand beach strip, soft contact shadows under every glass object). The shoreline is one curve shared by the ground, ripples, fish and reflections.
- **Glass**: one cheap shader with three looks:
  - *terrarium glass* (orb and pods): refraction of the sky/meadow/lagoon environment, Fresnel rim, a gel-style gloss highlight across the top, sun specular;
  - *soap film* (bubbles): nearly invisible centre, thin-film rainbow at the rim, a bright window highlight;
  - *gel* (Play): saturated cobalt body with the classic gloss highlight.
- **Content**: every cover and label sits on a white mat inside its glass. Covers are discs with an ink hairline; playlists without a cover get a 2×2 grid of member covers.
- **Foreground leaves**: glossy painted leaves with dew drops, slightly blurred (shallow depth of field), framing the top corners; short grass tufts and daisies in the bottom corners. They never overlap a target.
- **Sparkle**: four-point star glints on the glass and water, a few bokeh discs near the sun, and lens-flare ghosts along the sun's axis. All are drawn behind the targets so they never cut contrast.
- No lights, no shadow maps, no post-processing. Everything is unlit custom GLSL, pre-compiled during a warm-up.

## Motion

- **Entrance** (the one orchestrated moment): every target drifts down out of the sky in a quick stagger and lands with a sparkle burst.
- **Ambient**: slow bubble bob and shimmer, waves and glints, drifting clouds, a monorail train gliding along its track, a few fish in the shallows, a waterfall. Small background soap bubbles rise very slowly. Quiet.
- **Hover** (one wrist): the object rises slightly, its rim brightens, and a few sparkles lift off it.
- **Arming** (both wrists): a band of sunlight travels around the glass silhouette as progress, over a faint track showing the full path. The object lifts as if about to float away, shedding sparkles.
- **Hero reward beat** (hero only): "Keep holding" appears on a sun-gold pill from 45% progress; when the hold completes, the full band flares and a bright head laps the orb once (0.3 s) before it moves.
- **Selected**: a sparkle burst. For `hero`, the bubbles and pods float away upward, the orb floats to the centre of the lagoon, and its songs drift down around it with Back and Play. Recommendations: everything floats away, then the orb drifts down into the centre holding that playlist.
- **Wrist markers**: round dew drops centred exactly on each wrist, with a deep ink rim drawn at the real 56 px hit disc and an ink dot at the wrist point; the rim turns sun gold while arming. Over water they leave small ripples.
- `prefers-reduced-motion`: no bob, no entrance stagger, no drifting decor. State feedback stays.

## Show / hide rule (one rule)

Leaving = **lift off**: the object accelerates upward (≈180 px for bubbles, ≈120 px for pods), shrinks to 86% and fades. Arriving = **land**: it drifts down from the same offset, grows back to full size, overshoots slightly below its rest position, settles, and throws a small sparkle burst. Nothing slides sideways except the terrarium orb carrying its own playlist between home and centre. The orb's content swaps the same way: the disc lifts up inside the glass and fades, and the new disc drifts down.

## Interaction system (reused from helvetica-aqua, the baseline)

- Wrist droplets are placed on the camera's own ray (`camera.screenToWorld` in CSS pixels) at a constant camera-space depth, so they sit exactly on the `hands.mjs` wrists at any aspect ratio and DPR.
- Flat, invisible, camera-facing hit planes that match each visible silhouette, on a layer no camera renders.
- A target registers its hit plane only when it has nearly landed, and accepts a hold only while nothing moves. A target that lands under a resting wrist must be left once before a two-wrist hold can fire it (Back cannot chain into Library). Mouse clicks are exempt.
- Same screens and flow as helvetica-aqua: home → preview (hero or recommendation) with Back and Play; Library and More placeholder screens with four entry bubbles.

## How it differs from helvetica-aqua

| | helvetica-aqua | frutiger-aero |
|---|---|---|
| World | an empty sea of pure glass, real photographed sky | a lush *place*: grassy shore, lagoon, architecture, glass city, mountains, leaves, procedural cobalt sky |
| Hero | a glass ring standing in water | a terrarium bubble with moss and ferns resting on the shore |
| Recommendations | clear glass balls (ball-lens refraction) | iridescent soap bubbles |
| Library / More / Back / Play | half-sunk domes with ink text | glass pods on the grass; Play is the one cobalt gel |
| Show / hide | sink into the sea / bubble up | lift off into the sky / drift down and land |
| Light | soft overcast sea light | hard sun, sunburst, lens flare, bokeh, sparkles |
| Type | Helvetica-clone, Swiss poster | Selawik (Segoe-compatible), the Vista system voice |

## Review against the brief and the skill's generic defaults

- *The generic first draft I would have produced*: a nature wallpaper behind six frosted rounded cards, a "PLAYLIST OF THE DAY" eyebrow, the same gloss pill on every target, and a big gradient. **Changed**: each target class is a different object native to the world (terrarium, soap bubble, pod), so hierarchy comes from object size and kind. The gloss gel is used exactly once, on Play.
- *Busy-backdrop risk*: a lush place can drown a 2–3 m UI. **Changed**: the scenery is laid out around the targets (architecture in the band below the bubbles, leaves only in the corners), all content sits on opaque white mats in deep ink, and the sky behind the bubbles is the darkest, cleanest field on screen.
- *Eyebrows, meta strings, em-dash labels*: none. Copy is plain: "Today's playlist", "20 songs", "Search and playlists".
- *Default fonts*: not Inter, not system UI. Selawik is chosen because it is literally the Vista-era face.
- *Palette*: none of the cream/terracotta or black/acid defaults. Saturated blue/green/white with one warm accent reserved for "your hold is working".
- *Boldness in one place*: the lift-off world (bubbles that leave by floating into the sky). The pods are deliberately quiet; the bubbles are calm; only Play is saturated.
- *Plan changes from review*: (1) the first idea put Library/More as bubbles at the water's edge, but "everything floats" made the bottom of the screen restless; they became heavy pods on the grass that only lift off on navigation. (2) The waterfall first sat at the far left behind the orb; it moved to the gap between orb and bubbles so the orb's glass is not fighting a white streak. (3) A butterfly and a bird were cut ("remove one accessory"); the monorail train is the one moving decor detail. (4) Lens-flare ghosts are drawn behind the targets, not over them.

## Changes from plan made while building

- **The far shore is one painted panorama.** Mountains, hills, the glass city, the pavilion, the domes and the far treeline are painted once into a canvas and stand at the far waterline. The same plate draws its own wobbling mirror image into the lagoon, so the city has a reflection without another pass.
- **The monorail recedes from the near bay to the far right** as a single white curve on forked piers, with a painted reflection. A small white train glides along it (30 s loop). It is the one moving decor detail.
- **One shoreline function** (`shoreY`) is shared by JavaScript and GLSL. The ground shader, the scenery plates, the fish, the reflections and the wrist ripples all clip against it, so nothing in the lagoon spills onto the meadow.
- **Pods are flattened glass spheres** (an ellipsoid) with a white pill mat inside. Play uses the same mesh with the gel look and white type, so the one saturated object on screen is the one that starts the workout.
- **Show/hide is "lift off / land"**, as planned. Leaving objects rise about 150–260 px, shrink to 84% and fade. Arriving objects fall from the same height, overshoot below their rest position and settle with a sparkle burst. The orb's disc swaps content by lifting up inside the glass and dropping back in.
- **Flat hit planes**: the orb is a 490 px square (its sphere bounds), bubbles 200 px, Library/Back 400×200, More/Play 360×184. Glass halos, plants, shadows and reflections are never part of a hit area.
- **Cut while building**: mossy-rock billboards on the meadow (they read as grey blobs with green caps and competed with the pods), the moss "ledges" on the cliff (they looked like floating pancakes), and the butterfly and bird (never built; "remove one accessory").

## Capture–critique log

Every round ran `node design/style-comps/_shared/capture.mjs frutiger-aero` from the repository root (exit 0 every time, `targets on screen (6): hero, rec-1, rec-2, rec-3, library, more`) and `node tools/shots.mjs <round>`, which drives the whole flow with the two-wrist rule and checks sizes and gaps on every screen. `tools/align.mjs` checks wrist alignment. Frame rate was measured with a private probe under SwiftShader.

### Round 1

*Critique.*
- The direction landed on the first pass. The cobalt sky, sunburst, dewy leaves, white monorail, glass city and domes, daisy meadow and terrarium orb read as Frutiger Aero at a glance. Every label sits on a white mat in deep ink and is readable over the busy scenery.
- Sizes and gaps passed on every screen (smallest gap 63 px, rec-2/rec-3). The resting-wrist check passed. Wrist alignment was 0.00 px at 1600×1000 and 1715×1032, DPR 1 and 2.
- Frame rate was poor: 12 fps under SwiftShader. Switching the background off gave 43 fps, so the single full-screen ground shader was the cost: it evaluated the lagoon *and* the meadow for every pixel, plus a second sky lookup for the water reflection.
- The meadow had three grey mossy-rock billboards. They looked like stray blobs and fought the pods for attention.
- The cliff's moss ledges floated off the rock like green pancakes.
- The big cloud's top was cut flat by its canvas edge.
- The hot-air balloons were hidden under the right-hand leaves.
- The hero arming frame already showed what the shared capture timing always shows (the frame lands near 95% progress): a nearly full sun-gold band, sparkles, and the "Keep holding" pill.

*Changes.*
- The ground shader branches: lagoon work runs only above the shoreline and meadow work only below it. The water reflection uses a cheaper gradient-only sky.
- Removed the rock billboards and moved their budget into more daisies and grass tufts.
- Replaced the ledges with moss drapes hanging from the cliff top.
- Clamped the cloud puffs inside the canvas and moved the balloons into open sky.

### Round 2

*Critique.*
- 14 fps under SwiftShader. On a GPU it runs at the display rate. The remaining cost is overdraw from the full-screen sky and ground plus translucent glass. That is acceptable for the brief ("avoid frames that take seconds").
- The moss drapes still put two odd green slabs on the cliff's lower face.
- The second balloon landed behind Game Grumps' bubble.
- The soap-bubble rims were too pale against the bright sky near the sun, so the bubbles lost their outline.
- The hero transition frame is clean: the bubbles and pods are lifting away, faded and shrinking, while the orb floats across the lagoon alone. The rec-2 preview has no overlaps. The Mega Man member-cover grid reads well.

*Changes.*
- Kept only the top moss drapes.
- Moved the small balloon into the open sky between the sun and the bubbles.
- Made the thin-film rainbow more saturated and more opaque at the rim, so each bubble keeps a clear outline against any sky.
- Moved the sun up and left, and tightened its glow so it sits in the gap between the orb and the first bubble.

### Round 3

*Critique.*
- The Play gel's highlight was a soft smudge rather than the crisp Vista gloss cap.
- The lens-flare ghosts were too faint to read.
- Contact shadows were invisible. Probing showed the shadow was placed under the object's *centre* (behind it, out of sight) instead of under its foot.
- Hover and arming on a recommendation (rec-2): a sun-gold band runs around the bubble's rim over a faint ink track, sparkles lift off, and the wrist drops' rims turn gold. It reads from across the room.

*Changes.*
- The gel highlight is now a sharp-edged ellipse cap that fades downward. The glass pods use a softer version.
- Made the flare ghosts stronger, still drawn behind every target.
- Moved the shadows to each object's resting foot on the ground (orb, Library, More, Back, Play). They grow and fade as the object lifts.

### Final

The same build passes `capture.mjs` (exit 0), `tools/shots.mjs final` (exit 0: every screen within the size and gap rules, resting-wrist check OK), `tools/align.mjs` (exit 0, worst 0.00 px) and `tools/states.mjs` (rec-2 hover, arming and selected). Measured on the final build:

- Home: hero 494×492, rec-1/2/3 201–203×201, Library 402×200, More 362×184. Smallest gap 63 px (rec-2/rec-3).
- Preview, Library and More screens: orb 493×492, bubbles 202×200–201, Back 402×200, Play/More 362×184. Smallest gap 67–72 px.
- About 13 fps under SwiftShader.
