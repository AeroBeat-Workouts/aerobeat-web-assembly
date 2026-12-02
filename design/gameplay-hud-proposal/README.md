# Gameplay HUD panel: layout proposal (revision 2)

**Status: proposal for Derrick's approval.** Bead `aerobeat-web-assembly-3r8t.4` (athlete score, slice 3),
plan `.plans/2026-12-01-athlete-score.md`, sections 5 ("During a song") and "Gameplay panel review".
Nothing here is game code. After approval, the theme kit Lead adds the parts below to the
`aerobeat/theme_kit` schema, the menu themes Lead draws them per theme, and the menu integration
Lead wires the panel into gameplay.

Revision 2 applies all seven points of Derrick's review (2026-12-01). What changed is listed at the
end of this file.

## What it is

During a song, one panel shows where the athlete is in the playlist, the song's live score and combo,
and the common controls. It is drawn by the current theme with its own parts. There is no generic
fallback.

- **frutiger-aero:** the theme's own frosted panel glass (`FS_PANEL`: blurred sky through a light blue
  tint, no stroke or bevels, a soft navy outer shadow); white bold type with a soft shadow on a denser
  frost patch; the theme's Aero icon buttons (`aeroIconButton`).
- **frutiger-aqua:** the theme's clear glass as a slab around a white mat with an ink hairline, glass
  bubbles as buttons, and its band of sunlight for progress and reached level steps.

## Layout

**Full panel** (2D desktop and VR). 452 × 506 design px in 2D; 560 px wide in VR, which has five
buttons. Top to bottom:

1. **Header.** The playlist name on the left ("Morning Mix"); when paused, a "Paused" pill follows it.
   On the right: the **song score** (12,480) and the **combo multiplier** in a pill (x8). There is no
   "Playlist · song n of N" line and no athlete score.
2. **Playlist, 4 rows.** Each row: state (a tick for played songs, the number for songs to come),
   a small cover, title, artist, length.
3. **The current song's row** is taller and highlighted (a lighter frost inset in aero, a lagoon
   outline in aqua). It holds a bigger cover, title and artist, the **progress timeline**, and
   **Level** with **five dots** (the live level; no difficulty names) and the time (`1:38 / 3:38`).
4. **Buttons**, in one row under the list. Each is an icon with its label underneath:
   - 2D: Pause/Resume, Calibrate, Volume, Full screen;
   - VR: Pause/Resume, Calibrate, Volume, Recenter, Exit VR.

   The buttons sit in equal cells inside the panel's 26 px padding, so every tile keeps clear space
   to the panel edges. In aero a button is the Aero icon convention: the icon in a white circle,
   inside a glossy rounded square, with the label below. Resume (paused) and Next song (results) are
   the one accent.

**Compact panel** (narrow or portrait screens, for example a phone at 390 × 844). Docked at the
bottom, full width, 374 × 226 design px: one strip with the current song's cover, title, score and
combo, the timeline, the level dots and the time, and the four buttons below it. The playlist rows
are left out. A screen narrower than 0.8:1 (width:height) gets this layout; everything wider gets the
full panel.

**Results card** (end of song, same panel). "Song complete", the song score and combo, the song,
then song score, best combo and level reached, and the **athlete score change** (for example
"47 → 49" with a "+2" pill). This is the only place the athlete score appears around a song. Buttons:
Next song and Replay. The compact panel has a short version.

States in the screenshots:

| State | What changes |
|---|---|
| playing | Pause button; the timeline head glows |
| paused | "Paused" pill after the playlist name; Pause becomes **Resume** (accent); the head stops glowing |
| level step-up | The new level dot glows (cyan-white in aero, sunlight in aqua) and a "Level up" pill appears next to the dots. Proposed motion: the glow fades over about 1.5 s |
| results | The results card (above) |
| idle / focused | The panel's opacity (see Visibility) |

## Visibility

The panel fades out of the way unless the athlete looks at or points at it.

| Device | Idle | Full opacity when |
|---|---|---|
| VR | about 15% | the head gazes at it (the panel centre within a 20° cone of the view direction), or a controller ray points at it |
| 2D and webcam | about 45% | the mouse cursor or a webcam wrist marker is over it |

The fade takes about 0.12 s (an exponential ease). The demo implements the gaze cone and the
controller ray (IWER Quest 3 in the screenshots); the webcam wrist uses the same rule as the cursor
but the demo has no camera input.

## Where it sits, and why

The panel must never cover notes, the athlete's hands or the highway.

**VR (world space), approved.** World-locked, **lower-left of the athlete**: bearing 55° left of
the highway, 1.3 m away, its centre 0.95 m above the floor (about waist height), 0.64 m wide (five
buttons), turned to face the athlete's head. Notes arrive straight ahead at about chest to head
height and the arms sweep the space in front at shoulder height, so nothing passes through it.
Looking down the highway it sits at the lower-left edge of view, faded (`*-vr-forward.png`); a glance
down-left brings it to the centre at full opacity (`*-vr-glance.png`).

**2D (desktop, landscape).** The same full panel, screen-aligned at the lower left: 28 px from the
left and 24 px from the bottom at 1080 px tall, 0.86 of its design size (about 390 × 435 px at
1920 × 1080). The highway and notes stay clear.

**Phone portrait.** The compact panel docked at the bottom, full width.

## The playfield is not themed

Notes, arrows, bombs, the track and the saber/glove are AeroBeat's current shapes on every theme. The
demo loads the real pinned gameplay GLBs from `aerobeat-web-renderer` (release 0.0.13:
`directional-arrow/rounded-outline-v1`, `any-note/outlined-circle-v1`, `bomb/urchin-v1`,
`track/blue-glass-v1`, `flow-saber/flow-saber-v1`) and places them with the renderer's own scene model
(`buildGameplaySceneModel`, Flow) at the same metre scale as hosted Flow VR (0.6 m lanes). In 2D the
gameplay world is framed from the renderer's canonical flat camera position. Gameplay draws on its
own layer after the theme world, as the renderer's layers do in hosted play. Like the renderer, it
tints only each note's `note_fill` and the saber blade; outlines keep their authored colours. A theme
sets only these colours (theme kit `gameplay`):

| Theme | Left notes | Right notes | Playfield |
|---|---|---|---|
| frutiger-aero | `#1C9BE8` | `#7CD43A` | `#E8F6FF` |
| frutiger-aqua | `#20C4D8` | `#F2C14E` | `#DFF7FA` |

(The playfield colour is applied to the track's glass material in the mock. The production renderer
does not take a playfield colour yet.)

## Proposed theme-kit part list

Today's schema draft (`aerobeat-web-contracts-theme-kit`, `themeKitHudParts`) follows revision 1.
Proposal: `hud` lists these parts with these states. A theme supplies a style per part and state, and
draws it through the proposed `hudPart(role, state)` hook on menu theme v3.

| Part (role) | What it is | States |
|---|---|---|
| `panel` | The panel surface: frosted glass in aero; glass slab + white mat in aqua | idle, stepGlow, dimmed (pause menu or calibration covers it); **`opacity`/`focus`**: idle (VR about 0.15, 2D about 0.45) and focused (1.0), with the fade time |
| `header` | Playlist name and the Paused pill | idle, paused |
| `songScore` | The song's live score, top right | idle, changed (a short pulse on a scoring hit) |
| `combo` | The combo multiplier pill (x8), next to the song score | idle, up (multiplier rises), reset (combo lost) |
| `row` | A list row: number or tick, cover, title, artist, length | upcoming, played |
| `rowActive` | The current song's row; holds the timeline and the level indicator | playing, paused |
| `timeline` | Progress: `track`, `fill` and `head` | playing (head glow), paused (no glow) |
| `level` | The live level: 5 dots, no names | step: off, on; indicator: idle, stepUp (new dot glows + "Level up" pill), stepDown (the lost dot fades, no pill) |
| `iconButton` | An icon button with its label below (aero: icon in a circle in a rounded square) | idle, hover, hold (0..1), selected, accent (Resume, Next song), disabled |
| `icons` | The icon set: `pause`, `resume`, `calibrate`, `volume`, `volumeMuted`, `fullscreen`, `recenter`, `exitVr`, `next`, `replay` | (follows its button) |
| `resultsCard` | The end-of-song card in the same panel: song score, best combo, level reached and the athlete score change (`before → after`, `+n` pill) | idle, scoreUp, scoreDown, scoreSame |

The header's old athlete score badge is gone (replaced by `songScore` and `combo`). The panel has one
more state, `opacity/focus`. Volume still needs a level control (proposal: a small slider in place of
the button row; not drawn here).

## Theme parts used (frutiger-aero)

The aero panel uses the theme's real parts from `aerobeat-theme-frutiger-aero` main at **81c840a**
(theme 0.4.0: ca9f044 plus the panel navy halo, 9f814cc):

- **Panel glass:** the theme's `FS_PANEL` (`src/shaders.js`, built with its `makeShaders`), with the
  theme's own panel parameters (13% corner radius, 60 px margin for the outer shadow). It reads the
  blurred sky and other uniforms the theme sets when it loads.
- **Buttons:** `aeroIconButton` from `@aerobeat/theme-frutiger-aero/parts` (`src/parts.js`): the
  glossy tile, the lens, the glyph and the label. Resume and Next song use its accent tile. Resume uses
  the theme's `play` glyph.

**Missing icons.** The theme's `ICON_KINDS` is `library, more, back, play, settings, search`. The HUD
needs eight more: `pause`, `calibrate`, `volume`, `fullscreen`, `recenter`, `exitVr`, `next` and
`replay`. Until the theme adds them, those buttons show the real tile with an empty lens (no glyph).
The mock does not draw its own.

The aqua theme uses its own shipped parts (clear glass, white mat, bubbles).

## Files

| File | What |
|---|---|
| `index.html`, `app/`, `assets/`, `fonts/` | **The hosted demo**, built by `build.mjs`. Self-contained static files: nothing is fetched from outside this folder. `assets/` and `fonts/` are the two themes' own sky, scenery and fonts |
| `dev.html`, `src/` | The source. `dev.html` imports the menu runtime, both themes and `aerobeat-web-renderer` from the sibling repos (serve their parent folder) |
| `build.mjs` | Bundles `dev.html` + `src/` with Vite (relative base, like `design/vr-visual-test`) and copies the content, GLBs and theme assets |
| `shots.mjs` | Serves this folder alone (everything else answers 403), checks it and takes the screenshots |
| `shots.html`, `shots/` | The screenshot gallery |

Demo controls (bar at the top): theme, state (playing, paused, level step-up, results card),
visibility (auto, idle, focused), layout (auto, full, phone). Enter VR is the button at the lower
right; in VR, pull the trigger while pointing at the panel to step through the states.
Query: `?theme=aero|aqua&state=playing|paused|stepup|results&focus=auto|idle|on&layout=auto|full|compact&mode=2d|closeup&ui=0`.

Build and check (repos side by side under `~/.dsh/projects/aerobeat`, `npm install` done in this repo,
`aerobeat-web-renderer` and `aerobeat-theme-frutiger-aero`):

```sh
node design/gameplay-hud-proposal/build.mjs
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs
```

`design/publish-review.sh` publishes this folder as it is (it already syncs `gameplay-hud-proposal`).

## Goldens manifest (candidates)

Aero shots re-captured 2026-12-02 on pico with the theme's real parts (above); aqua shots
re-captured in the same run. Software-rendered (SwiftShader); a GPU render can differ by a few percent.
Build: `aerobeat-web-assembly` (`src/menu` runtime) at the commit that updates this file,
`aerobeat-theme-frutiger-aero` 81c840a, `aerobeat-theme-frutiger-aqua` 7ba3d1a,
`aerobeat-web-renderer` b5933b6 (gameplay assets 0.0.13), `aerobeat-web-contracts` 93da740 (all clean
checkouts), PlayCanvas 2.21.4. Status for every row: **candidate**
(5% tolerance once approved).

| State | Theme | View | Viewport | File | Status |
|---|---|---|---|---|---|
| playing, idle (45%) | frutiger-aero | 2D | 1920×1080 | `shots/aero-2d-idle-1920x1080.png` | candidate |
| playing, cursor over it (full) | frutiger-aero | 2D | 1920×1080 | `shots/aero-2d-focused-1920x1080.png` | candidate |
| playing, compact panel | frutiger-aero | phone portrait | 390×844 | `shots/aero-phone-390x844.png` | candidate |
| looking down the highway (faded) | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-forward.png` | candidate |
| glance down-left (gazed, full) | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-glance.png` | candidate |
| close-up playing | frutiger-aero | close-up | panel clip | `shots/aero-closeup-playing.png` | candidate |
| close-up paused | frutiger-aero | close-up | panel clip | `shots/aero-closeup-paused.png` | candidate |
| close-up level step-up | frutiger-aero | close-up | panel clip | `shots/aero-closeup-stepup.png` | candidate |
| close-up results card | frutiger-aero | close-up | panel clip | `shots/aero-closeup-results.png` | candidate |
| close-up compact playing | frutiger-aero | close-up | panel clip | `shots/aero-closeup-playing-phone.png` | candidate |
| close-up compact results | frutiger-aero | close-up | panel clip | `shots/aero-closeup-results-phone.png` | candidate |
| playing, idle (45%) | frutiger-aqua | 2D | 1920×1080 | `shots/aqua-2d-idle-1920x1080.png` | candidate |
| playing, cursor over it (full) | frutiger-aqua | 2D | 1920×1080 | `shots/aqua-2d-focused-1920x1080.png` | candidate |
| playing, compact panel | frutiger-aqua | phone portrait | 390×844 | `shots/aqua-phone-390x844.png` | candidate |
| looking down the highway (faded) | frutiger-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-forward.png` | candidate |
| glance down-left (gazed, full) | frutiger-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-glance.png` | candidate |
| close-up playing | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-playing.png` | candidate |
| close-up paused | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-paused.png` | candidate |
| close-up level step-up | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-stepup.png` | candidate |
| close-up results card | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-results.png` | candidate |
| close-up compact playing | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-playing-phone.png` | candidate |
| close-up compact results | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-results-phone.png` | candidate |

These are layout candidates for this proposal. The production goldens (plan section 6, rule 2) are
taken from the built game once the panel is wired in.

## Changes from revision 1 (Derrick's review)

1. Placement: VR stays lower-left; 2D reuses the same panel; new compact panel for phone portrait.
2. The "PLAYLIST · SONG n OF N" line is gone.
3. Top right: song score + combo instead of the athlete score; the level dots stay on the song row;
   new results card with the athlete score change.
4. Buttons keep the 26 px panel padding (VR panel widened to 560 px for five buttons).
5. Visibility: VR 15% idle (gaze cone + controller ray), 2D 45% idle (cursor/wrist).
6. Aero: light frosted glass (now the theme's `FS_PANEL`), no heavy stroke or bevels,
   Aero icon buttons (now the theme's `aeroIconButton`), text contrast by weight, shadow and a denser frost patch. Aqua keeps
   its glass bubbles with points 2–5 applied.
7. The playfield uses AeroBeat's real gameplay GLBs; themes set only note and playfield colours.
