# New Year's: no sparkler during the song, diamond countdown

Owner: Task Lead `pico/session-35d53c5f-53f6-4d0f-b3d0-355ef2e23814`, for Coordinator bb75. Status: INSTALLED (Dec 31, about 3:35 PM ET, per 81cf): Assembly 0471f5427 + renderer 53aceab, staged suite 355/355, installed Guest 36/36, zero errors. Pre-install VR evidence was IWER emulation only; Derrick real-Quest check pending. Beads g2nbt and dxm2p closed; follow-up i662m open. The 310dda016 fallback (989d20518 + renderer 88041cf) was not needed.

## Why

Derrick played Latest 310dda016 on a Quest 3 (Dec 31, 2:05 PM ET):

> let's disable the sparklers on the new year's theme while you're an active gameplay it's too easy and virtual reality to hit the grips on the controllers accidentally. While you're not in gameplay like the menus allow the sparklers via the grip buttons to be used. In addition on the new year's theme the 321 countdown is using a circular fill instead of a diamond to match the theme.

bb75 settled the scope: sparklers are off during the 3-2-1 countdown and while the song plays. They stay on in Pause, Between, Results and every menu. The diamond is for New Year's only.

## What changed

1. **Sparkler off during play (Assembly).** The menu runtime already meant to switch its scenery toys off during gameplay, but it only checked whether the menu was hidden. The integrated game keeps the menu visible during play, so the grip kept drawing. `createMenu` now takes `verbsPaused`. The integrated app passes `state.mode === 'game' && flatUi.phase === 'playing'`, which covers the countdown and the song. A stroke in progress ends when play starts. This applies to every theme's toys, for example Winter's snow drawing.
2. **Diamond countdown (renderer).** The 3-2-1 progress line was always a circle. On New Year's it now traces a diamond inside the sign's 4-sided frame, from the top point clockwise. It keeps the same width and colour. Aqua and Winter keep the circle.

## Commits

- Renderer `fix/ny-countdown-diamond` 53aceab1a366a48d22a8ccd94ee04fd6ac0fdcb0. Its parent is 44e4858 (81cf's m07k2.4 lane reveal).
- Assembly `fix/ny-sparkler-gameplay` 0471f5427e2e2bb4402dc6d2a5df8529b3b01e35. Its base is dd39498c8, and it pins renderer 53aceab.

## Checks

- Assembly unit tests on Chip: 219/219 pass across menu-verbs, menu-xr-trigger-edge, menu-xr, menu-hands and menu-themes. The new menu-verbs case fails without the fix.
- Renderer on Chip: validate-transition-sign-source, validate-renderer-facade and validate-gameplay-lane-frame all pass. The new diamond case fails without the fix.
- Staged build on Chip: 81cf's stage of 0471f5427, entry integration-BL7GgTNA.js. The run was synthetic and offline, under IWER (Quest 2 emulation), not on a headset.
  - New Year's, 6/6:
    - a squeeze in a menu draws the sparkler;
    - a squeeze during the countdown draws nothing;
    - a squeeze during the song draws nothing;
    - a squeeze in Pause draws again;
    - the countdown shows a diamond at 3, 2 and 1;
    - no page errors.
  - Aqua, 3/3: the countdown is still a circle.
  - Evidence and driver: `phone-proof-driver/ny-35d5/` in the aerobeat project folder.

## Remaining

- Fresh review, then bb75's GO and install.
- Derrick confirms on a real Quest.
- Beads: aerobeat-web-assembly-g2nbt (sparkler), aerobeat-web-assembly-dxm2p (diamond countdown).
