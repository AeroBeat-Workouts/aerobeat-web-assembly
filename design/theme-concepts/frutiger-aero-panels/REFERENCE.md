# Frutiger Aero panels — reference study

Source: `reference/frutiger-aero-mac-desktop.mp4` (not committed; ignored by `reference/.gitignore`).
Clip: 4.04 s, 1512×980, 25 fps. A macOS desktop with a Vista-style blue wallpaper,
frosted widgets, a frosted Dock and animated soap bubbles that pop when clicked.

Frames in `reference/frames/` (all JPEG, max width 1280 unless cropped):

- `t01s.jpg`–`t04s.jpg` — one frame per second.
- `h01.jpg`–`h08.jpg` — one frame per 0.5 s (denser timeline).
- `crop-widgets.jpg` — full-resolution crop of the four left widgets.
- `crop-dock.jpg` — full-resolution crop of the Dock.
- `pop-seq-a.jpg` — 16 consecutive frames (n=8–23, 40 ms apart) of the first bubble pop.
- `pop-seq-b.jpg` — 12 frames (every 2nd, n=76–98) of a second pop plus a drag-select.
- `reference/contact-sheet.jpg` — 3×3 sheet sampled at 2 fps.

Scene-change detection (`gt(scene,0.2)`, and even `0.03`) returned **no frames**: the
camera never cuts and nothing moves except bubbles. The 1 s and 0.5 s samples carry the timeline.

Pixel sizes below are in the 1280-wide frames.

## What the panels are

The "panels" are the macOS widgets (calendar, clock, weather, sunset) and the Dock.
They are **flat, screen-aligned glass cards**, not tilted 3D slabs. The 3D feeling comes
from the bubbles and the swooshing wallpaper, not the panels themselves. For a 360° scene we
borrow the material and proportions and add real depth ourselves.

## Shape and corner radius

- Small square widgets (calendar, clock): ~138×138 px, corner radius ~18 px → **~13% of side**. (`crop-widgets.jpg`)
- Wide widget (weather): ~292×135 px, radius ~18 px → **~13% of short side**. Radius stays constant across sizes; it is not proportional to the long side. (`crop-widgets.jpg`)
- Dock: ~870×66 px pill-ish bar, radius ~18 px → **~27% of height**. (`crop-dock.jpg`)
- Dock icons: ~42 px squircles, radius ~10 px (~24%). (`crop-dock.jpg`)
- Grid: widgets sit on a 2-column grid with ~12 px gutters (≈9% of small-widget size). (`t01s.jpg`)

## Thickness and edge treatment

- No visible thickness, no bevel. The glass is a thin sheet. (`crop-widgets.jpg`)
- Edge = a **1 px light rim**, white at ~25–35% alpha, slightly brighter on the top edge than the bottom. (`crop-widgets.jpg`, weather card)
- The clock widget has an **inner tick ring** (white dashes inset ~8 px) that reads as a second rim. Good motif for a "featured" panel. (`crop-widgets.jpg`)
- No specular streak on the panels. The only hard speculars in the scene are on bubbles: one small white dot near the bottom of each bubble (`#b9f6f9` core) plus a soft rim. (`t01s.jpg`)
- The Dock has a faint lighter band along its top edge. (`crop-dock.jpg`)

## Frosting, tint, transparency

- Blur is **strong**: bubbles behind the widgets are visible only as soft pale arcs (see bubble behind the weather card's bottom edge and behind the sunset card). Estimate a Gaussian radius of ~20–30 px at 1280 width, ≈ **15–20% of a small widget's width**. (`crop-widgets.jpg`)
- Tint: a blue wash only slightly different from the wallpaper behind it. Sampled fills: calendar `#0071f3`, clock `#0273f5`, weather `#1985ea`, sunset `#1ca0e0`, Dock `#2182c9`. Wallpaper next to them: `#0b91f4`. So the glass **darkens/saturates a touch at the top** and **greys/whitens a touch lower down** — roughly a white overlay at ~8–12% plus a blue tint.
- Effective opacity: background structure is lost (blur) but colour passes through; read it as **~85% transmission, ~15% panel colour**.
- The Dock is greyer (more white/desaturated overlay, ~20%) than the widgets. (`crop-dock.jpg`)

## Shadows and glow

- No drop shadow visible on widgets or the Dock. Separation comes from the rim and the blur difference. (`crop-widgets.jpg`)
- Faint outer glow is not present either. In a 360° scene with a bright sky we will need *some* separation; a very soft dark shadow (≤10% alpha) under floating panels is the minimal addition.

## Layering and depth

- Panels never overlap each other; even gutters. (`t01s.jpg`)
- Bubbles pass **behind** the widgets (blurred through glass, `crop-widgets.jpg`) and **in front of** the Dock bottom area (`t01s.jpg` bottom right). So the scene has three depth layers: wallpaper → bubbles → panels, with some bubbles also in front.
- No tilt, no per-panel depth offset, no parallax in the clip.

## Text and icons on the glass

- All text pure white `#ffffff`, no shadow, bold system sans for headings and numbers. (`crop-widgets.jpg`)
- Hierarchy by size and opacity: big numerals (clock ~60 px tall, temp "12°" ~32 px), labels ~11–13 px, secondary text (weekend days, "Sunrise") at ~60–70% white.
- Content inset ~14–16 px from the panel edge (≈ 11% of a small widget). (`crop-widgets.jpg`)
- Icons are flat white glyphs (weather) or glossy squircle app icons with their own light-cyan tint (`#7fd8f0`-ish) on the Dock. Selected/current items use a filled white circle with blue text (calendar "30"). (`crop-dock.jpg`, `crop-widgets.jpg`)

## Colour palette (approx)

| Role | Hex |
| --- | --- |
| Sky top | `#095ae1` |
| Sky mid | `#0d93f4` |
| Sky low / horizon cyan | `#1ccdfd` |
| Swoosh green | `#4cf1a2` |
| Swoosh highlight | `#e6fffb` (near white) |
| Panel fill (top cards) | `#0273f5` |
| Panel fill (lower cards) | `#1ca0e0` |
| Dock fill | `#2182c9` |
| Panel rim | white @ 30% |
| Bubble specular | `#b9f6f9` → `#ffffff` |
| Bubble rim iridescence | cyan `#8ff0ff`, lime `#b8ff9a`, faint violet `#b0a0ff` |
| Text | `#ffffff`, secondary white @ 65% |

## Motion

- Panels are completely static: no appear animation, no bob, no parallax in 4 s. (`h01.jpg` vs `h08.jpg`)
- Bubbles drift slowly upward and sideways, ~10–20 px/s at 1280 width, with slight size wobble. Bubbles overlap freely and stay perfect circles. (`h01.jpg`→`h08.jpg`)
- Bubble sizes range ~40 px to ~150 px diameter; larger ones are more transparent in the centre, all have a brighter iridescent rim (cyan/green on the lower-right, violet hints). (`t01s.jpg`)

## Bubble pop (the interaction)

Sequence in `pop-seq-a.jpg` (40 ms per tile) and `pop-seq-b.jpg`:

1. Click: a thin dark/white ring cursor indicator appears (macOS click highlight, not part of the effect). Frames 5–6.
2. **Tear**: the film opens from the click point; the bubble turns into a crescent — the side near the click vanishes first, the far side remains as a bright arc with a whitened edge. ~1–2 frames (40–80 ms). Frames 7–8.
3. **Arc collapse**: the crescent thins to a curved white sliver and fades. ~1 frame. Frame 9.
4. **Droplet ring**: the bubble becomes ~25–40 tiny droplets (2–6 px, white to pale green/cyan, some larger flecks) laid out on the **former outline**, ring diameter ~1.0–1.2× the bubble. Frame 9–10.
5. **Drift and fade**: droplets drift outward slightly (~10% radius expansion) and downward a little, shrink and fade over ~0.4–0.6 s. Frames 10–16 and tiles 8–12 of `pop-seq-b.jpg`.

No flash, no shockwave, no sound visual. Total ≈ 0.6–0.7 s. Neighbouring bubbles are not affected.

## Background relationship

- Wallpaper is a vertical blue gradient (deep top, cyan bottom) with a large curved light swoosh (white → cyan → green) sweeping across the lower third. (`t01s.jpg`)
- The glass panels take their colour from this backdrop; they look correct because the backdrop is saturated blue. On a dark or busy backdrop the same recipe would look grey. Keep the 360° sky saturated and bright.

## Recommended panel recipe

1. **Shape:** flat rounded rectangle, corner radius = **13% of the short side** (pills/bars: ~27% of height). Panel thickness ≤ 1% of width; fake it with the rim, no bevel.
2. **Blur:** sample the scene behind the panel (grab-pass / render target) with a blur radius ≈ **15–20% of a small panel's width** (or ~24 px at 1280 px output; two-pass Gaussian or 4-level downsample is enough).
3. **Tint:** `mix(blurred, #0273f5, 0.15)` then `+ white * 0.08`; add a vertical gradient so the top is ~5% more saturated and the bottom ~5% whiter.
4. **Rim:** 1 px (screen-space) inner stroke, white at **30%** on the top edge fading to **15%** on the bottom; no outer glow.
5. **Separation in 3D:** soft contact shadow below the panel, black at **≤10%**, blur 2× the corner radius; optional Fresnel-ish brightening of the rim when the panel is viewed off-axis (adds +10% at grazing angles).
6. **Content:** white text, inset **11%** of the short side, headings bold, secondary text at **65%** alpha; selected item = filled white circle/pill with blue (`#0071f3`) text.
7. **Layout:** grid with gutter ≈ **9%** of the small-panel size; panels never overlap.
8. **Depth (our addition for 360°):** arrange panels on a curved arc ~2.5–3 m from the viewer, all facing the camera; optional idle bob ±1.5 cm at 0.2 Hz with phase offsets per panel (the reference is static, so keep motion subtle).
9. **Ambient bubbles:** 15–30 bubbles, diameter 5–25% of a panel's height, drifting upward 0.05–0.15 m/s, some behind panels (visible blurred through the glass) and a few in front.

## Bubble pop polish idea

Build the pop from the reference, then polish it so it reads in VR and works for both themes:

- **0–60 ms — tear:** the bubble shader gets a `popPoint` and `popT`; discard film within a growing angle from the hit point so the bubble becomes a crescent, with the cut edge brightened (white, +40%).
- **60–120 ms — sliver:** the remaining arc thins (rim width × (1−t)) and fades; add a brief 1-frame scale-up of 3%.
- **120–650 ms — droplets:** spawn 24–36 instanced quads on the former outline (ring radius 1.0×), each 1–3% of bubble diameter, colours sampled from the rim iridescence (white, cyan, pale lime). Velocity outward 0.3× radius/s plus slight gravity, size and alpha ease-out to 0.
- **Polish additions:** a faint expanding ring (1 px, white 25%, radius 1.0→1.3×, 200 ms) to sell the impact at distance; a soft "pip" sound; nearby bubbles get a tiny push (2–4% of their radius) away from the pop.
- **Theme variants:** in the Frutiger Aero theme keep droplets cyan/lime/white over a blue sky. In the second theme swap only the droplet palette and ring colour to that theme's accent; timings and geometry stay the same so one shader + one particle pool serves both.
