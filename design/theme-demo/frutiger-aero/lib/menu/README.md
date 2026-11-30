# Shared menu runtime (`src/menu`)

The AeroBeat menu that every theme shares. It owns screens, targets and interaction rules; a theme ([contract](../../../aerobeat-web-contracts/src/menu-theme-contracts.js)) only draws and animates. Not wired into the live game yet: `aero-game` and its UI are untouched.

## What lives here

- `runtime.js`: `createMenu({ pc, canvas, theme, content, coverUrl })`. It runs the PlayCanvas app and camera and handles:
  - screen flow (home, playlist preview, library, more, back, play) and the hero's "keep holding" reward beat;
  - target registration with flat hit planes;
  - input lockout while things move, and the resting-wrist safety gate (a target that rises under a resting wrist must be left once before a hold can fire it);
  - wrist markers placed on the camera ray (`camera.screenToWorld`), so they line up at any aspect ratio and DPR;
  - resize and rotation fitting (the 1600×1000 design frame stays fully visible, and the backdrop follows the field of view);
  - content textures, drawn by the theme's `art` functions.
- `hands.js`: the two-wrist overlap-and-hold rule (moved from `design/style-comps/_shared/hands.mjs`; the comps keep their copy). Input is simulated from the mouse until pose tracking replaces `setPointer`.
- `content.js`: turns playlist data into menu content (names, counts, first three songs, cover URLs).

## Why here

The runtime is AeroBeat product composition: screen flow, input policy and content. That is what this repo assembles. `aerobeat-web-renderer` owns gameplay rendering with its own `Application` lifecycle, and `aerobeat-web-ui` owns DOM Web Components. Neither fits a world-space PlayCanvas menu. If a second consumer appears, the folder can move into its own package unchanged: it imports only PlayCanvas (passed in as `pc`) and `@aerobeat/web-contracts/menu-theme-contracts`.

## Use

```js
import * as pc from 'playcanvas';                       // 2.21.x
import { createMenu } from '@aerobeat/web-assembly/menu';
import theme from '@aerobeat/theme-helvetica-aqua';
const menu = await createMenu({ pc, canvas, theme, content, coverUrl });
menu.screen;          // { id: 'home' | 'preview' | 'library' | 'more', index? }
menu.wristCentre(0);  // marker centre in canvas CSS px (alignment probe)
```

Two themes run on it unchanged: `aerobeat-theme-helvetica-aqua` and `aerobeat-theme-frutiger-aero`. Each theme repo has a running example and the behaviour probes (alignment, flow, capture) in `demo/` and `tools/`. Review copies: `design/theme-demo/helvetica-aqua/` and `design/theme-demo/frutiger-aero/`.
