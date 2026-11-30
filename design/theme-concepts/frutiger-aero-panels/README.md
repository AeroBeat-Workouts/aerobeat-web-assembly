# Frutiger Aero: floating glass panels (concept)

**Status:** approved by Derrick with every proposed default (below). Built into `aerobeat-theme-frutiger-aero` 0.2.0. Bead `aerobeat-web-assembly-hdov`.
This is a design study, not a theme and not the menu runtime.

## Why

Today both 360° themes are built from round shapes: frutiger-aero uses soap bubbles and
helvetica-aqua uses bubbles and rings. This concept moves frutiger-aero's menu onto
**floating frosted-glass panels**, in the style of Vista/macOS widgets and the Dock, so the two
themes look clearly different. helvetica-aqua keeps the bubbles and rings. Soap bubbles stay in
frutiger-aero as ambient decoration that you can pop.

Start with `contact-sheet.jpg`, then `shots/comparison.jpg` (the current theme beside the concept).

## What it shows

Same targets and the same 1600×1000 design frame as every theme:

| Screen | Panels |
| --- | --- |
| Home | Hero (playlist of the day: cover, title, owner, song count, "up next" strip), 3 recommendation cards, Library and More bars |
| Preview | Centred playlist info panel (cover, title, difficulty chips), 4 song cards, Back bar, **Play** |

- **Glass recipe** (from `REFERENCE.md`): rounded rectangles with a corner radius of 13% of the
  short side (27% for bars). The sky behind is strongly blurred and tinted Aero blue with a white
  wash; the lower part is a little whiter. A thin white rim is brighter on top. There is a soft
  gloss over the upper half, a lighter band along the top edge, a soft contact shadow, and white
  Selawik text.
- **Play is the only accent:** a cobalt-to-aqua gel bar with a glossy lens on top.
- **Depth:** panels float on a gentle arc around the athlete, each turned partly toward the eye.
  Each tier sits at its own distance: Play 1.55 m, bars 1.6 m, hero and info 1.75 m, songs
  1.85 m, recommendations 2.0 m. Every panel bobs slowly (±1.5 cm, 0.2 Hz). See the 3/4 side
  views.
- **States**
  - **Hover:** the panel lifts about 9 cm toward you and its rim brightens.
  - **Hold (1 s to select):** a band of light runs clockwise around the rim from top centre, with
    a bright head and a faint track.
  - **Select:** a small press, then a short aqua-white glow. Selecting the hero or a
    recommendation goes to Preview; Back returns home.
- **Ambient bubbles:** 24 iridescent bubbles drift upward. Most float behind the panels and show
  through the glass as soft pale arcs. A few float in front, in the gutters, so they never cover
  text.
- **Bubble pop (polish demo):** click a bubble.
  1. **Tear:** the film tears open from the hit point and leaves a bright crescent (60 ms).
  2. **Sliver:** the crescent thins to a sliver (60 ms).
  3. **Droplets:** about 30 cyan, lime and white droplets spread from the old outline and fade
     (0.4–0.65 s).
  4. **Ring and push:** a faint white ring expands, and nearby bubbles get a small push.

  The bubble grows back after 2.5 s. `shots/pop-sequence.jpg` shows the three stages.

## How to open

Serve `aerobeat-web-assembly/design/` over HTTP, because ES modules need it. Then open
`theme-concepts/frutiger-aero-panels/index.html`. For example, from `design/`:
`python3 -m http.server 8080`, then open http://127.0.0.1:8080/theme-concepts/frutiger-aero-panels/

- **Mouse:** hover a panel, hold the button down for 1 s to select, and click a bubble to pop it.
- **Top bar:** Home / Preview, state toggles (Idle, Hover, Holding 50%, Selected), a 3/4 view
  toggle, "Pop a bubble", and **Enter VR** (shown only where immersive VR is available, for example
  the Quest browser over HTTPS). In VR you stand at your real height (`local-floor`) with the panels
  1.5–2 m in front; there is no controller input here, so use the real theme to try selecting.
- **URL parameters:**
  - `?screen=home|preview`
  - `&state=idle|hover|hold|select`
  - `&target=<panel id>`: `hero`, `rec0-2`, `library`, `more`, `info`, `song0-3`, `back`, `play`
  - `&view=front|side`
  - `&ui=0` hides the top bar.

The page uses PlayCanvas from `../../theme-demo/aero-360/lib/`, the frutiger-aero 360°
panorama (candidate A) and covers from `../../hand-ui/assets/`. Fonts are copied into `fonts/`
(Selawik, OFL).

## Screenshots

`node shots.mjs` (wrap it in `flock /home/derrick/.dsh/projects/aerobeat/.browser.lock`) does the
following:

- starts a throwaway static server on `design/`;
- shoots at 1600×1000 on the real GPU (ANGLE/Vulkan);
- builds `shots/comparison.jpg`, `shots/pop-sequence.jpg` and `contact-sheet.jpg` with `sheets.py`
  (needs Pillow).

| File | State |
| --- | --- |
| `shots/home-idle.jpg` | Home, idle |
| `shots/home-hover-hero.jpg` | Hover on the hero |
| `shots/home-hold-rec.jpg` | Hold 50% on a recommendation (Mega Man) |
| `shots/preview-idle.jpg` | Preview, idle |
| `shots/preview-hold-play.jpg` | Hold 50% on Play |
| `shots/preview-select-play.jpg` | Play selected (press + glow) |
| `shots/home-side.jpg`, `shots/preview-side.jpg` | 3/4 side view showing depth tiers |
| `shots/pop-1-zoom.jpg` … `pop-3-zoom.jpg`, `shots/pop-sequence.jpg` | Bubble pop: intact, tear, droplet ring |
| `shots/comparison.jpg` | Current bubble theme (left) vs. this concept (right) |

## How it is made (short)

One quad per panel. The glass is a single fragment shader with these parts:

- **Blur:** the panorama is blurred once on the CPU (a 1024×512 canvas with a 5 px blur, about
  1.8°). The shader samples that blurred copy along the view ray, so there is no screen-space
  blur pass.
- **Bubbles behind the glass:** they are added analytically as soft arcs.
- **Content:** a canvas-2D texture for the cover art and text.
- **Hold band:** a shader uniform drives it, using arc length around the rounded rectangle.

The state machine is about 30 lines of local code, only to demonstrate the states.

## What Derrick is asked to approve

1. **Direction:** frutiger-aero switches from bubbles to floating frosted-glass panels, with
   bubbles kept as poppable ambient decoration. helvetica-aqua stays bubble/ring themed.
2. **Panel vocabulary:**
   - big hero/info panel;
   - portrait recommendation cards;
   - landscape song cards;
   - pill bars for Library/More/Back;
   - one cobalt/aqua gel Play.
3. **Interaction language:**
   - hover = lift and brighter rim;
   - hold = a light band around the rim;
   - select = press and glow.
4. **Bubble pop** as the theme's polish moment. The same timings could serve helvetica-aqua with
   that theme's colours.

## Open questions (decided)

Derrick took every proposed default: (1) panels turn only partly toward the eye; (2) the hero keeps
the owner, song count and "up next" strip; (3) the faint blue text shadow is fine; (4) the 3D cliff,
waterfall and meadow decor stay behind the panels; (5) no real screen-space blur (the pre-blurred
panorama); (6) the same bubble pop goes into helvetica-aqua with its own palette. The theme also
deepened the frost so white type passes WCAG AA (see the theme README, "Text contrast").

1. **Panel turn:** panels turn only partway toward the eye (35% sideways, 20% up/down). That keeps
   the front view clean and still shows depth from the side. Should they face the athlete fully
   (flatter in VR) or stay as they are?
2. **Content density:** the hero now carries more than the bubble did (owner, song count, an
   "up next" strip). Keep it, or trim it back to the bubble's level (cover, title, song count)?
3. **Text shadow:** the reference has none, but a faint blue text shadow keeps white text readable
   over bright clouds. Is it acceptable?
4. **Ground scenery:** this concept shows only the panorama. The shipped theme's 3D cliff,
   waterfall, splat interior and meadow decor are left out. Should panels sit over that full
   scenery, or should frutiger-aero become sky-and-glass only?
5. **Real blur:** the blur is a pre-blurred panorama, so 3D objects behind a panel (other than
   bubbles) would not blur. Is a real screen-space blur needed once the full scenery returns, at
   some GPU cost on Quest?
6. **Pop on helvetica-aqua:** should the same pop be shared with helvetica-aqua, with a different
   palette?
