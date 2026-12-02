# Gameplay HUD panel: layout proposal (revision 3)

**Status: proposal; revision 3 approved by Derrick (2026-12-02).** Bead `aerobeat-web-assembly-3r8t.4`
(athlete score, slice 3), plan `.plans/2026-12-01-athlete-score.md`, sections 5 ("During a song"),
"Gameplay panel review" and "Gameplay panel review, revision 3". Nothing here is game code. The theme
kit Lead adds the parts below to the `aerobeat/theme_kit` schema, the menu themes Lead draws them per
theme, and the menu integration Lead wires the HUD into gameplay.

## What changed in revision 3

1. **Flat (2D and webcam): the HUD never sits in the gameplay area.** During play it is a small card at
   the top right, outside the playfield: song score, combo multiplier, progress, the level (5 dots: the
   chart level, not the athlete score) and one **Pause** button.
2. **Pause opens the full panel, front and centre,** with every option. The options work only while
   paused. There is no option row during play anywhere: one Pause button instead.
3. **Phone portrait:** the card across the top, no bottom icon row. Paused, a condensed panel, centred.
   Phone landscape is captured too.
4. **VR:** the world panel stays at the lower left with one Pause button. Paused, the panel comes to the
   front and centre.

**Pause design source.** The pause design is the menu layouts mock's (menu layouts Lead; branch
`menu-layouts` 81e29d4, `design/menu-layouts/src/gameplay.js` `buildPlaying` / `buildPaused`), which
this proposal reuses in proportion and visual language, with the same part names:
- playing (VR): one large **Pause workout** pill under the playlist, the panel's width and 74 px tall
  (`hud-pause`);
- paused: one panel front and centre that owns every control: the playlist, the song's timeline and
  volume on the left, and a column of icon-and-label pills on the right, Resume first as the accent
  (`pause-resume`, `pause-restart`, `pause-calibrate`, `pause-fullscreen`, `pause-recenter`,
  `pause-exitvr`, `pause-quit`). This proposal adds **Next song** (`pause-next`), as revision 3 asks.

Intentional differences (approved): flat play is the top-right card, not the mock's lower-left panel,
and the playfield is the real renderer's, not the mock's stand-in highway. Not repeated here: the
mock's jump-to-song rows, seek points and separate music and sound-effect volumes (one Volume row).

## What it is

During a song a small themed HUD shows the song's live score and combo, its progress and the level.
Paused, the same theme's panel shows the playlist, volume and every option. It is drawn by the current
theme with its own parts. There is no generic fallback.

- **frutiger-aero:** the theme's frosted panel glass (`FS_PANEL`: blurred sky through a light blue
  tint, no stroke or bevels, a soft navy outer shadow); white bold type with a soft shadow on a denser
  frost patch; the theme's Aero icon buttons (`aeroIconButton`).
- **frutiger-aqua:** the theme's clear glass as a slab around a white mat with an ink hairline, glass
  bubbles as buttons, and its band of sunlight for progress and reached level steps.

## Layout

**Card** (flat play: desktop, webcam, phones). 380 × 160 design px. The song score and combo pill on
the left, the Pause button on the right, then the timeline, and the level (5 dots) with the time
(`1:38 / 3:38`). At 1920 × 1080 it sits 16 px from the top and right edges, at 1.0 scale (0.6 to 1.2
with the screen height; screens under 600 px tall use a 12 px margin, which keeps the card above the
playfield on a phone held sideways). On a portrait screen (narrower than 0.8:1) it runs across the top at full width.

**VR play panel.** 560 × 506 design px: the playlist name, song score and combo; 4 playlist rows (the
current song's row is tall, with its timeline, level dots and time); one **Pause workout** pill below,
the panel's inner width and 74 px tall.

**Pause panel** (desktop and VR). 800 × 528 design px, front and centre. Left (512 px): the header
with a "Paused" pill, the same 4 playlist rows, a **Volume** row (− and + around a 10-step bar, with
the percentage) and a line for notes. Right: the options as pills (icon and label), one column:
- flat: Resume, Restart song, Next song, Calibrate, Fullscreen, Exit workout (62 px pills);
- VR: Resume, Restart song, Next song, Calibrate, Recenter, Exit VR, Exit workout (54 px pills).

**Condensed pause panel** (small screens: the shorter side under 600 px). 374 × 388 design px,
centred: the header, the current song with its timeline, level and time, the Volume row, and the same
pills in two columns.

**Results card** (end of song, or after Exit workout: "Workout ended"). As in revision 2: the song
score and combo, the song, song score, best combo, level reached and the **athlete score change**
("47 → 49" with a "+2" pill), the only place the athlete score appears around a song. Buttons: Next
song and Replay. Small screens get a short version.

States in the screenshots: playing, paused, level step-up (the new dot glows and a "Level up" pill
appears; proposed motion: the glow fades over about 1.5 s), results, and idle or focused (see
Visibility).

## The buttons work

Every button in the demo does something. Click it (flat), or point a controller ray at it and pull the
trigger (VR).

| Button | What the demo does |
|---|---|
| Pause (`hud-pause`; Pause workout in VR) | Opens the pause panel |
| Resume | Back to play where it stopped |
| Restart song, Replay | Play from 0:00 |
| Next song | The next song plays from 0:00 |
| Volume − / + | Changes the level (0 to 10) and sets a real Web Audio gain to it; a short tick plays at the new level |
| Fullscreen | The Fullscreen API (on and off); says so if the browser refuses |
| Exit VR | Ends the WebXR session |
| Exit workout | Asks for a second press, then shows the results card ("Workout ended") |
| Calibrate, Recenter | Show "Demo: … (not wired)". The game's calibration and recentring are not part of this mock |

## Visibility

During play the card or VR panel fades out of the way unless the athlete looks or points at it. The
pause panel and the results card are always at full opacity.

| Device | Idle | Full opacity when |
|---|---|---|
| VR | about 15% | the head gazes at it (the panel centre within a 20° cone of the view direction), or a controller ray points at it |
| 2D and webcam | about 45% | the mouse cursor or a webcam wrist marker is over it |

The fade takes about 0.12 s (an exponential ease). The webcam wrist uses the same rule as the cursor,
but the demo has no camera input.

## Where it sits, and why

The HUD must never cover notes, the athlete's hands or the highway.

**Flat.** The top right is sky in every flat framing: the highway, notes and sabers sit in the lower
two thirds and the centre. `shots.mjs` checks this: it projects the playfield's bounds to the screen
and fails if the card overlaps them (at 1920 × 1080 the playfield starts at y 337; the card ends at
y 176).

**VR (world space), approved.** World-locked, **lower-left of the athlete**: bearing 55° left of the
highway, 1.3 m away, its centre 0.95 m above the floor (about waist height), turned to face the
athlete's head. Notes arrive straight ahead at about chest to head height and the arms sweep the space
in front at shoulder height, so nothing passes through it. Paused, the panel moves front and centre,
1.05 m ahead at 1.3 m (just below the eyes), while play is stopped.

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
Revision 3 adds `card` and `pausePanel`; the rest is unchanged.
Proposal: `hud` lists these parts with these states. A theme supplies a style per part and state, and
draws it through the proposed `hudPart(role, state)` hook on menu theme v3.

| Part (role) | What it is | States |
|---|---|---|
| `panel` | The panel surface: frosted glass in aero; glass slab + white mat in aqua | idle, stepGlow, dimmed (pause menu or calibration covers it); **`opacity`/`focus`**: idle (VR about 0.15, 2D about 0.45) and focused (1.0), with the fade time |
| `card` | Flat play: the small stats card (song score, combo, timeline, level dots, Pause) | idle, focused (cursor or wrist over it) |
| `pausePanel` | Paused: the full panel front and centre (condensed on small screens): playlist, timeline, volume; the options as a column of pills (two columns when condensed) | idle; the volume row: level 0..10 |
| `header` | Playlist name and the Paused pill | idle, paused |
| `songScore` | The song's live score, top right | idle, changed (a short pulse on a scoring hit) |
| `combo` | The combo multiplier pill (x8), next to the song score | idle, up (multiplier rises), reset (combo lost) |
| `row` | A list row: number or tick, cover, title, artist, length | upcoming, played |
| `rowActive` | The current song's row; holds the timeline and the level indicator | playing, paused |
| `timeline` | Progress: `track`, `fill` and `head` | playing (head glow), paused (no glow) |
| `level` | The live level: 5 dots, no names | step: off, on; indicator: idle, stepUp (new dot glows + "Level up" pill), stepDown (the lost dot fades, no pill) |
| `pill` | A pause option: icon and label in a capsule (aero: frost capsule with the theme's icon tile; aqua: white mat, ink hairline) | idle, hover, accent (Resume) |
| `iconButton` | An icon button with its label below (aero: icon in a circle in a rounded square) | idle, hover, hold (0..1), selected, accent (Resume, Next song on results), disabled |
| `icons` | The icon set: `pause`, `resume`, `restart`, `calibrate`, `volume`, `fullscreen`, `recenter`, `exitVr`, `next`, `replay`, `exitWorkout` | (follows its button) |
| `resultsCard` | The end-of-song card in the same panel: song score, best combo, level reached and the athlete score change (`before → after`, `+n` pill) | idle, scoreUp, scoreDown, scoreSame |

The header's old athlete score badge is gone (replaced by `songScore` and `combo`). Volume is a row on
the pause panel (− and + around a 10-step bar), not a button.

## Theme parts used

The aero HUD uses the theme's real parts from `aerobeat-theme-frutiger-aero` main at **805f54e**
(theme 0.4.0 plus the eight HUD glyphs, 395ac56):

- **Panel glass:** the theme's `FS_PANEL` (`src/shaders.js`, built with its `makeShaders`), with the
  theme's own panel parameters (13% corner radius, 60 px margin for the outer shadow).
- **Buttons:** `aeroIconButton` from `@aerobeat/theme-frutiger-aero/parts`: the glossy tile, the lens,
  the glyph and the label. Resume uses the accent tile on the pause panel; Next song on the results
  card. Every glyph is from the theme's `ICON_KINDS`: `pause`, `play` (Resume), `replay` (Restart song
  and Replay), `next`, `calibrate`, `fullscreen`, `recenter`, `exitVr`, and `back` (Exit workout).
  The mock draws no icons of its own for aero.

The aqua theme uses its own shipped parts (clear glass, white mat, bubbles). frutiger-aqua has no icon
set yet, so the glyphs on its bubbles are the mock's (`src/draw.js`).

## Files

| File | What |
|---|---|
| `index.html`, `app/`, `assets/`, `fonts/` | **The hosted demo**, built by `build.mjs`. Self-contained static files: nothing is fetched from outside this folder. `assets/` and `fonts/` are the two themes' own sky, scenery and fonts |
| `dev.html`, `src/` | The source. `dev.html` imports the menu runtime, both themes and `aerobeat-web-renderer` from the sibling repos (serve their parent folder) |
| `build.mjs` | Bundles `dev.html` + `src/` with Vite (relative base, like `design/vr-visual-test`) and copies the content, GLBs and theme assets |
| `shots.mjs` | Serves this folder alone (everything else answers 403), runs the checks below and takes the screenshots |
| `shots.html`, `shots/` | The screenshot gallery |

Demo controls (bar at the top): theme, state (playing, paused, level step-up, results card),
visibility (auto, idle, focused), layout (auto, full, phone). Enter VR is the button at the lower
right. Query: `?theme=aero|aqua&state=playing|paused|stepup|results&focus=auto|idle|on&layout=auto|compact&set=vr&mode=2d|closeup&ui=0`
(`set=vr` shows the VR panels flat, for close-ups).

Build and check (repos side by side under `~/.dsh/projects/aerobeat`, `npm install` done in this repo,
`aerobeat-web-renderer` and `aerobeat-theme-frutiger-aero`):

```sh
node design/gameplay-hud-proposal/build.mjs
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs
```

What `shots.mjs` checks, for both themes:

- no 4xx or 5xx responses and no page errors, serving this folder alone;
- **text overflow:** every label is measured as it is drawn; a label that is cut, leaves its panel, is
  wider than its button or overlaps another label fails. It checks every shot and also paints every
  panel (all layouts, both button sets, every state, with each note) off screen;
- the desktop card is at the top right and outside the playfield; phone cards are at the top and
  outside it; during play the only button is Pause;
- by clicking each button where the panel drew it: Pause opens the centred pause panel with every
  option; Volume + and − change the level and the Web Audio gain; Calibrate shows its demo note; Full
  screen enters and leaves full screen; Restart song, Next song, Exit workout (two presses → results),
  Replay and Resume do what the table above says, and the options are gone again in play;
- phones (390 × 844 and 844 × 390): Pause opens the condensed panel, centred and on screen;
- IWER Quest 3 enters VR; the panel fades looking forward (15%) and is full on a glance; with the
  controller ray and trigger, Pause opens the front-and-centre panel, Recenter shows its note, Resume
  returns to the lower-left panel, and Exit VR ends the session.

`design/publish-review.sh` publishes this folder as it is (it already syncs `gameplay-hud-proposal`).

## Goldens manifest (candidates)

Captured 2026-12-02 on pico, software-rendered (SwiftShader); a GPU render can differ by a few percent.
Build: `aerobeat-web-assembly` (`src/menu` runtime) at the commit that updates this file,
`aerobeat-theme-frutiger-aero` 805f54e, `aerobeat-theme-frutiger-aqua` 7ba3d1a, `aerobeat-web-renderer`
b5933b6 (gameplay assets 0.0.13), `aerobeat-web-contracts` 93da740 (all clean checkouts), PlayCanvas
2.21.4. Status for every row: **candidate** (5% tolerance once approved). The revision 2 shots
(lower-left 2D panel, bottom-docked phone panel, button rows) are replaced.

| State | Theme | View | Viewport | File | Status |
|---|---|---|---|---|---|
| playing, idle (45%) | frutiger-aero | 2D desktop | 1920×1080 | `shots/aero-2d-idle-1920x1080.png` | candidate |
| playing, cursor over the card (full) | frutiger-aero | 2D desktop | 1920×1080 | `shots/aero-2d-focused-1920x1080.png` | candidate |
| paused: full panel, centred | frutiger-aero | 2D desktop | 1920×1080 | `shots/aero-2d-paused-1920x1080.png` | candidate |
| playing: card across the top | frutiger-aero | phone portrait | 390×844 | `shots/aero-phone-390x844.png` | candidate |
| paused: condensed panel, centred | frutiger-aero | phone portrait | 390×844 | `shots/aero-phone-paused-390x844.png` | candidate |
| playing: card top right | frutiger-aero | phone landscape | 844×390 | `shots/aero-phone-landscape-844x390.png` | candidate |
| paused: condensed panel, centred | frutiger-aero | phone landscape | 844×390 | `shots/aero-phone-landscape-paused-844x390.png` | candidate |
| looking down the highway (faded) | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-forward.png` | candidate |
| glance down-left (gazed, full) | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-glance.png` | candidate |
| paused (Pause by ray + trigger): front and centre | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-paused.png` | candidate |
| card, playing | frutiger-aero | close-up | panel clip | `shots/aero-closeup-playing.png` | candidate |
| card, level step-up | frutiger-aero | close-up | panel clip | `shots/aero-closeup-stepup.png` | candidate |
| pause panel | frutiger-aero | close-up | panel clip | `shots/aero-closeup-paused.png` | candidate |
| condensed pause panel | frutiger-aero | close-up | panel clip | `shots/aero-closeup-paused-phone.png` | candidate |
| VR panel, playing | frutiger-aero | close-up | panel clip | `shots/aero-closeup-playing-vr.png` | candidate |
| VR pause panel | frutiger-aero | close-up | panel clip | `shots/aero-closeup-paused-vr.png` | candidate |
| results card | frutiger-aero | close-up | panel clip | `shots/aero-closeup-results.png` | candidate |
| compact results card | frutiger-aero | close-up | panel clip | `shots/aero-closeup-results-phone.png` | candidate |
| playing, idle (45%) | frutiger-aqua | 2D desktop | 1920×1080 | `shots/aqua-2d-idle-1920x1080.png` | candidate |
| playing, cursor over the card (full) | frutiger-aqua | 2D desktop | 1920×1080 | `shots/aqua-2d-focused-1920x1080.png` | candidate |
| paused: full panel, centred | frutiger-aqua | 2D desktop | 1920×1080 | `shots/aqua-2d-paused-1920x1080.png` | candidate |
| playing: card across the top | frutiger-aqua | phone portrait | 390×844 | `shots/aqua-phone-390x844.png` | candidate |
| paused: condensed panel, centred | frutiger-aqua | phone portrait | 390×844 | `shots/aqua-phone-paused-390x844.png` | candidate |
| playing: card top right | frutiger-aqua | phone landscape | 844×390 | `shots/aqua-phone-landscape-844x390.png` | candidate |
| paused: condensed panel, centred | frutiger-aqua | phone landscape | 844×390 | `shots/aqua-phone-landscape-paused-844x390.png` | candidate |
| looking down the highway (faded) | frutiger-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-forward.png` | candidate |
| glance down-left (gazed, full) | frutiger-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-glance.png` | candidate |
| paused (Pause by ray + trigger): front and centre | frutiger-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-paused.png` | candidate |
| card, playing | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-playing.png` | candidate |
| card, level step-up | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-stepup.png` | candidate |
| pause panel | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-paused.png` | candidate |
| condensed pause panel | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-paused-phone.png` | candidate |
| VR panel, playing | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-playing-vr.png` | candidate |
| VR pause panel | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-paused-vr.png` | candidate |
| results card | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-results.png` | candidate |
| compact results card | frutiger-aqua | close-up | panel clip | `shots/aqua-closeup-results-phone.png` | candidate |

These are layout candidates for this proposal. The production goldens (plan section 6, rule 2) are
taken from the built game once the HUD is wired in.

## Revision 2: changes from revision 1 (Derrick's review, 2026-12-01)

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
