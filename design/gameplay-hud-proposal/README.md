# Gameplay HUD panel: layout proposal

**Status: proposal for Derrick's approval.** Bead `aerobeat-web-assembly-3r8t.4` (athlete score, slice 3),
plan `.plans/2026-12-01-athlete-score.md` section 5, "During a song: the themed gameplay panel".
Nothing here is game code. After approval, the theme kit Lead adds the parts below to the
`aerobeat/theme_kit` schema, the menu themes Lead draws them per theme, and the menu integration
Lead wires the panel into gameplay.

## What it is

During a song, one panel shows where the athlete is in the playlist and holds the common controls.
It is drawn by the current theme with its own parts. There is no generic fallback.

- **frutiger-aero:** the theme's own frosted-glass panel shader (`FS_PANEL`), white Selawik type,
  white chips, gold cue pills and glassy round icon discs, as on its menu panels and bars.
- **helvetica-aqua:** the theme's clear glass (`FS_GLASS`) as a slab around a white mat with an ink
  hairline (the mat every aqua bubble uses), glass bubbles as buttons and level steps, and the
  theme's "band of sunlight" for progress.

Naming: helvetica-aqua is being renamed **frutiger-aqua** (2026-12-01, menu themes plan). This mock
still loads it from the local checkout `aerobeat-theme-helvetica-aqua`; read "aqua" as either name.

## Layout

Top to bottom (440 × 382 design px for the panel, plus a button row):

1. **Header.** "PLAYLIST · SONG 2 OF 4", the playlist name ("Morning Mix") and the **athlete score**
   (47) in a white badge on the right. When paused, a "Paused" pill follows the name.
2. **Playlist, 3–4 rows.** Each row: state (a tick for played songs, the number for songs to come),
   a small cover, title, artist, length.
3. **The current song's row** is taller and highlighted (a lighter frosted inset in aero, a lagoon
   outline in aqua). It holds:
   - a bigger cover, title and artist;
   - the **progress timeline** across the row (track, fill, a white head; in aero the fill is the
     cobalt gel, in aqua sunlight);
   - **Level** and **five steps** (no difficulty names), with the time (`1:38 / 3:38`) on the right.
     Reached steps are filled (gold gel in aero, sunlight inside glass bubbles in aqua).
4. **Buttons**, in one row under the list:
   - 2D: Pause/Resume, Calibrate, Volume, Full screen;
   - VR: Pause/Resume, Calibrate, Volume, Recenter, Exit VR.
   Each button is an icon with a short label under it. Resume is the one accent while paused (the
   Play gel in aero, a sunlit bubble in aqua).

States shown in the screenshots:

| State | What changes |
|---|---|
| playing | Pause button; the timeline head glows |
| paused | "Paused" pill in the header; Pause becomes **Resume** (accent); the head stops glowing |
| level step-up | The new step glows (cyan-white in aero, sunlight in aqua), a "Level up" pill appears next to the steps, and the aero panel gets its select glow round the edge. Proposed motion: the glow fades over about 1.5 s |
| hold | Hold progress on a button, with each theme's own hold feedback: the band of light running round the aero rim; the band of sunlight round the aqua bubble |

## Where it sits, and why

The panel must never cover notes, the athlete's hands or the highway.

**VR (world space).** World-locked, **lower-left of the athlete**: bearing 55° left of the highway,
1.3 m away, its centre 0.95 m above the floor (about waist height), 0.52 m wide, turned to face
the athlete's head (so it tilts up toward the eyes).
- Notes arrive along the highway straight ahead at roughly chest to head height, and the arms
  sweep the space in front and to the sides at shoulder height. Below waist height and well to the
  side, no note, wall or punch path passes through it.
- Looking straight down the highway, it sits at the lower-left edge of view, clear of the
  highway and the notes (`*-vr-forward.png`); a glance down-left brings it to the centre, readable
  (`*-vr-glance.png`).
- World-locked (not head-locked) so it never follows the gaze into the play area and causes no
  discomfort. Recenter re-places it with the highway.
- Left, not right: the right hand usually reaches for menus, and a right-handed controller ray
  reaches across to the left comfortably. (Open choice 1.)

**2D (desktop and phone landscape).** Lower-left of the screen, outside the highway: in the design
frame (1600 × 1000) its centre is at (205, 752), 1.5 m deep, at 0.75 of its close-up size. At
1920 × 1080 it covers about x 110–510, y 600–1040. It replaces the DOM transport bar along the
bottom and the menu drawer, so the bottom edge of the screen and the highway are clear. It turns
partly toward the camera, like the theme's menu panels (35% sideways, 20% up and down).

## Proposed theme-kit part list

Today's stub (`hud`: panel, button, timeline, row, pips; each fill, stroke, ink, radius, fontSize,
glow) cannot describe these states. Proposal: `hud` lists these parts, each with the listed
states; a theme supplies a style per part and state (the stub's fields, plus optional texture), and
its code draws it through the proposed `hudPart(role, state)` hook on menu theme v3.

| Part (role) | What it is | States |
|---|---|---|
| `panel` | The panel surface: frosted glass in aero; glass slab + white mat in aqua | idle, stepGlow (edge glow on a level step-up), dimmed (while the game's pause menu or calibration covers it) |
| `header` | Playlist name, "song n of N", athlete score badge | idle, paused (Paused pill), scoreChanged (badge pulse; for the end-of-song card too) |
| `row` | A list row: number or tick, cover, title, artist, length | upcoming, played |
| `rowActive` | The current song's row (inset/outline), holds the timeline and the level indicator | playing, paused |
| `timeline` | Progress: `track` and `fill`, plus the `head` | playing (head glow), paused (no glow) |
| `level` | The level indicator: 5 steps, no names (replaces `pips`) | step: off, on; indicator: idle, stepUp (new step glows + "Level up" pill), stepDown (the lost step fades, no pill) |
| `iconButton` | A round button with an icon and a label | idle, hover, hold (0..1, the theme's hold band), selected (press + glow), accent (Resume), disabled |
| `icons` | The icon set, drawn in the part's ink: `pause`, `resume`, `calibrate`, `volume`, `fullscreen`, `exitVr`, `recenter` | (follows its button's state); `volume` also has `muted` |

Volume needs one more interaction (a level, not just mute). Proposal: selecting Volume opens a
small horizontal `timeline`-style slider in place of the button row; not drawn here.

## Files

| File | What |
|---|---|
| `index.html`, `hud.js` | The mock: the shared menu runtime (`src/menu`) with the real theme (sky, place, surroundings) hidden as during gameplay, a stand-in highway and notes (not the real renderer), and the panel built from each theme's real shaders, palette and fonts. Query: `?theme=aero|aqua&mode=2d|vr|closeup&state=playing|paused|stepup|hold&set=2d|vr` (aero also takes `&probe=1` to freeze its bubbles and water) |
| `shots.mjs` | Takes the screenshots: the theme repo's static server (`aerobeat-theme-frutiger-aero/tools/serve.mjs`) and the IWER Quest 3 emulator its `tools/xr.mjs` uses |
| `shots/` | The screenshots below |

Run (repos side by side under `~/.dsh/projects/aerobeat`, theme repos with `npm install` done):

```sh
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs
node ../aerobeat-theme-frutiger-aero/tools/serve.mjs   # prints a URL; open
                                                       # /aerobeat-web-assembly/design/gameplay-hud-proposal/index.html?theme=aqua
```

## Goldens manifest (candidates)

All captured 2026-12-01 on pico, software-rendered (SwiftShader via ANGLE/Vulkan); a GPU render
can differ by a few percent. Build: `aerobeat-web-assembly` 3a76a45 (`src/menu` runtime),
`aerobeat-theme-frutiger-aero` 89d4242 and `aerobeat-theme-helvetica-aqua` 1293147 (both with local
uncommitted changes), `aerobeat-web-contracts` 73ef3eb, PlayCanvas 2.21.4. Status for every row: **candidate**
(5% tolerance once approved).

| State | Theme | View | Viewport | File | Status |
|---|---|---|---|---|---|
| playing, over gameplay | frutiger-aero | 2D | 1920×1080 | `shots/aero-2d-playing-1920x1080.png` | candidate |
| paused, over gameplay | frutiger-aero | 2D | 1920×1080 | `shots/aero-2d-paused-1920x1080.png` | candidate |
| playing, looking down the highway | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-forward.png` | candidate |
| playing, glance down-left | frutiger-aero | VR (Quest 3 emulated) | 1600×1000 | `shots/aero-vr-glance.png` | candidate |
| close-up playing (2D buttons) | frutiger-aero | close-up | 1600×1000, clipped | `shots/aero-closeup-playing.png` | candidate |
| close-up paused | frutiger-aero | close-up | 1600×1000, clipped | `shots/aero-closeup-paused.png` | candidate |
| close-up level step-up glow | frutiger-aero | close-up | 1600×1000, clipped | `shots/aero-closeup-stepup.png` | candidate |
| close-up hold on Pause (50%) | frutiger-aero | close-up | 1600×1000, clipped | `shots/aero-closeup-hold.png` | candidate |
| close-up playing (VR buttons) | frutiger-aero | close-up | 1600×1000, clipped | `shots/aero-closeup-playing-vrbuttons.png` | candidate |
| playing, over gameplay | helvetica-aqua | 2D | 1920×1080 | `shots/aqua-2d-playing-1920x1080.png` | candidate |
| paused, over gameplay | helvetica-aqua | 2D | 1920×1080 | `shots/aqua-2d-paused-1920x1080.png` | candidate |
| playing, looking down the highway | helvetica-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-forward.png` | candidate |
| playing, glance down-left | helvetica-aqua | VR (Quest 3 emulated) | 1600×1000 | `shots/aqua-vr-glance.png` | candidate |
| close-up playing (2D buttons) | helvetica-aqua | close-up | 1600×1000, clipped | `shots/aqua-closeup-playing.png` | candidate |
| close-up paused | helvetica-aqua | close-up | 1600×1000, clipped | `shots/aqua-closeup-paused.png` | candidate |
| close-up level step-up glow | helvetica-aqua | close-up | 1600×1000, clipped | `shots/aqua-closeup-stepup.png` | candidate |
| close-up hold on Pause (50%) | helvetica-aqua | close-up | 1600×1000, clipped | `shots/aqua-closeup-hold.png` | candidate |
| close-up playing (VR buttons) | helvetica-aqua | close-up | 1600×1000, clipped | `shots/aqua-closeup-playing-vrbuttons.png` | candidate |

These are layout candidates for this proposal. The production goldens (plan section 6, rule 2)
are taken from the built game once the panel is wired in.

## Open choices for Derrick

1. **VR side: lower-left (proposed) or lower-right?** Left keeps it away from the right hand's
   usual reach; right is nearer for right-handed ray use. Could follow the athlete's handedness.
2. **2D size.** At 0.75 scale the panel covers about a fifth of the screen width at the lower left.
   A smaller "compact" variant (current song row + buttons only, the list on hover or pause) would
   leave more of the scene visible.
3. **Athlete score in the header during a song.** It shows the score before this song (47). It
   could also update live at each 8-bar section, or be hidden until the end-of-song card so it does
   not distract.
