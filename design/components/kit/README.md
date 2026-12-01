# Theme kit components

Reusable world-space pieces that themes are built from. Each one is approved on its own in the component review gallery (`design/components/`, being built by the menu themes Lead). Until that page exists, review them here with `preview.html`. Plan: `.plans/2026-12-01-theme-kit.md`. Bead: `aerobeat-web-assembly-tq9k`.

| Component | What it is | States | Cost (draw calls / triangles, per eye) |
|---|---|---|---|
| `snow-particles` | Snow falling around the athlete, 5–25 m out, in a 12 m tall column | `light`, `heavy`, `reduced-motion` | 1 / 2400 (1200 flakes on software GL, 2400 otherwise; the density cut collapses unused flakes in the shader) |
| `snow-draw-surface` | A clean snow ground at y = 0 (60 m disc). Its draw area runs 1–4 m in front of the athlete and is 3 m wide. Strokes press grooves: a darker, bluish floor, lit sides and a slight rim. They fade over 60 s (20 s with reduced motion). | `clean`, `with-demo-strokes` | 1 / 432 |
| `aurora` | A faint aurora band low in the north sky, bearings −70° to 70°, elevation 10–35°, 420 m away. It is a separate additive layer in front of the sky. | `calm`, `active` | 1 / 384 |
| `fireworks` | GPU particle bursts. The background loop fires about one every 1.5 s over N/NE/NW, 150–400 m away. The athlete's own `launch` sends a burst toward the clicked direction. Launches are rate-limited to one per 0.5 s, with at most 6 bursts live. | `loop`, `loop+launch`, `reduced-motion` | 1 / 1920 |

All four together: 4 draw calls and 5136 triangles. The Quest 2 scenery budget is 80 draw calls and 100k triangles.

## Rules they follow

- **If it moves, it is real geometry, never the skybox.** Snow, aurora and fireworks are meshes in the world. The ground is a real disc at y = 0.
- **The GPU does the motion.** Each component is one merged mesh, animated in its shaders. Per frame, JS only sets a few uniforms. The draw surface uploads its 256×256 stroke texture only on frames where a stroke moved, or when the expired-groove sweep (every 4 s) changes something. Groove fading runs in the shader.
- **No per-frame allocation.** Buffers are allocated once at build.
- **The runtime owns the input.** The components register `ctx.verbs.draw` and `ctx.verbs.launch` from `src/menu/verbs.js` and only draw the result. Menu targets win, the menu band never starts a verb, and verbs are off while the menu is hidden.
- **Reduced motion:** with `ctx.reduced` set, snow in the `light` state falls slowly, the aurora drifts slower, fireworks run slower and less often, and grooves fade sooner.
- **No humans or animals.**

## Use

```js
import kit, { PALETTES } from './kit/entries.js';   // [snowParticles, snowDrawSurface, aurora, fireworks]
// gallery entry: { id, name, theme, group, states, view: { pitch }, build(ctx, options) }
const c = kit[1].build(ctx, { palette: 'winter-holidays' });   // or 'new-years', or an object of overrides
c.setState('with-demo-strokes');
c.dispose();          // removes its entities, meshes, materials, textures and verb registrations
```

`ctx` is the menu runtime's theme context (`src/menu/runtime.js`, documented in `src/menu/README.md`). Palettes live in `common.js`. Winter Holidays uses deep blue, white and warm gold. New Year's uses midnight blue, gold and champagne. The `palette` option takes a palette name or an object of colour overrides. `view.pitch` is the camera pitch (in degrees) that frames the component on a screen.

Extras for probes: `cost()` returns the component's mesh instances and triangles, and `settle()` jumps eased values to the current state. The draw surface also has `stroke(points)`, `strokes`, `version` and `ink()`. Fireworks also has `spawned`, `launched`, `live` and `burstAll()`.

The aurora needs the theme's `view.farClip` to be at least 450 m. The fireworks need at least 650 m (the preview uses 900 m).

## Preview and probe

- `preview.html?c=<id>&s=<state>&palette=<name>&pitch=<deg>` runs the shared menu runtime with helvetica-aqua's targets and a minimal night sky, so `ctx` and `ctx.verbs` are the real ones. It shows one component at a time with a state switcher, a palette choice and a look slider, and has Enter VR. It loads PlayCanvas, the contract and helvetica-aqua from `design/theme-demo/helvetica-aqua/`. The runtime comes from `lib/menu/`, a generated copy of `src/menu` that includes `verbs.js`. Refresh the copy with `node design/components/kit/copy-runtime.mjs` whenever `src/menu` changes.
- `flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/kit/probe.mjs` serves `design/` locally and drives Chromium. For each component it checks build, every state, refusal of an unknown state, dispose (entity count back to baseline, verbs removed), and the draw calls and triangles counted at `device.draw` in the PlayCanvas app. With a real mouse, it drags across the draw area (one stroke is recorded, the stroke texture is uploaded with more groove depth, and the pixels change). It also clicks open sky with fireworks in `loop+launch` (a burst spawns), checks that `loop` ignores the click, checks the rate limit, and checks the cap of 6 live bursts. Screenshots of every state go to `shots/` as JPEG ≤ 300 KB, and costs go to `shots/costs.json`.

Software GL (SwiftShader) is enough for the probe. Real GPU frame time on an emulated Quest 2 is the theme pipeline's gate, not this probe's.
