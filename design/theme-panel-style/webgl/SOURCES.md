# Native panel renderer closure

This is a review renderer, not another game runtime. It uses PlayCanvas's scene,
mesh, camera, ShaderMaterial and Texture classes. The same roundedBox helper and
vertex shader used by the native menu kit are included verbatim in `native/`.
No theme/runtime owner files were edited.

## Pins

- Layout approach: menu-layouts `25d86124350f47f81d7646d5328d8ebcd0df9e41`,
  `design/menu-layouts/src/kit.js`198–208 and256–262: rounded slab plus face texture.
- Canonical Aqua checkout: `b6c09ceccbc78fc3370aca8c0d594d3262775578`.
- Exact geometry source Git blob: `4baadce642e9f7b28f05bf283f38d3a1424a2de0`.
- Exact shaders source Git blob: `4941a9051601c2fb0d640a3952ea8545d422c77c`.
- Exact palette source Git blob: `1d54063d671d65f9ec1ec64018e4e33fcc8eccb2`.
- PlayCanvas2.21.4 from that checkout's existing node_modules. MIT license in
  `PLAYCANVAS-LICENSE.txt`. Native theme license notice retained verbatim in
  `native/LICENSE.md` (its old package-release-pending wording is not rewritten).
- Bundler: owning assembly's existing Rolldown (Vite dependency). No package edits.

## Build and public files

Run `node design/theme-panel-style/webgl/build.mjs` from the assembly checkout.
The engine dependency is resolved from the canonical Aqua checkout at build time.
The output includes the engine/native helper code; a public browser does not
resolve node_modules or sibling repositories.

Public runtime closure: `../webgl-panel.js`, `panel.bundle.js`, `../panel.js`,
the parent's existing environment images and font files. Keep this source folder
and both license notices with the distributed review source. The engine bundle
has no external ESM import except `../panel.js`. Unused engine worker factories
contain Node worker fallback strings; this renderer never invokes those paths.

## API and costs

`await createWebGLPanel(canvas,{tokens,environment,padding:0})` returns:

- `await setStyle(tokens,environment)`: builds one1520×1300 static face texture on
  selection, after fonts are ready. Scenery uploads only when its URL changes.
- `setTime(seconds)`: changes one shader uniform, never paints/uploads a canvas.
- `render()`: one explicit PlayCanvas scene draw; no internal requestAnimationFrame.
- `resize()`: uses the caller-owned canvas width/height without changing its CSS.
- `projectFace(x,y)`: projects top-left-origin760×650face coordinates using the
  actual face entity world transform and native camera worldToScreen. Frozen
  result x/y are top-left-origin backing-buffer px; cssX/cssY are canvas-local CSS
  px, and depth is native camera depth. For GL readPixels flip y with height-1-y.
- `dispose()`: destroys the application/device resources.
- getters `parts` (same19source parts) and `stats` (read-only engine observations).

The scene has three mesh instances: a background quad, the native rounded slab,
and the static face quad. Native slab has7086vertices/13312triangles; the two
quads add4triangles (13316source triangles, not a measured GPU submission count).
The production engine does not aggregate draw/triangle statistics under manual
rendering, so those counters are deliberately not exposed or reported as zero cost.
Gold/Winter retain their existing static edgePaint in the same once-generated
face texture. Both face and frame materials share that one texture; the face quad
clips away the10px border, while the real rounded slab samples its decoration.
Gold preserves its filigree and white star shapes, whose brightness is time-driven;
rising champagne bubbles are added analytically in the fragment shader. Winter
preserves its static green wire and colored bulb/highlight shapes, with bulb
brightness driven by shader time. Neither adds meshes, textures or per-frame
uploads. Other static options retain their rim on the face quad.
Additional animated Aero modes use that same slab: `aero-bevel` is chrome/aqua
with a slow white highlight sweep; `aero-aurora` has gliding green/blue ribbons;
`aero-droplets` is clear glass with condensation lenses and a time-driven flare.
Both Original white and Current dark use the identical selected shader mode.
Stats also expose actual selected borderStyle, shader time, environment
{src,kind,width,height} (loaded native texture dimensions), environmentSrc URL
alias, faceTextureWidth/faceTextureHeight, render count, face texture creation
count and texture source upload count.
The panel remains760×650; optional padding exposes more actual scene background.
A panorama is direction-sampled in the WebGL background shader, not a CSS crop.
The image also supplies a cheap reflected highlight on the rounded frame.

Default readback is preserved. Parent owns the shared render loop, pause and
reduced-motion policy: stop advancing setTime while paused, render unchanged time
when needed. An unchanging time must produce identical pixels. No physical Quest
performance or full production-theme parity is claimed by these source facts.
