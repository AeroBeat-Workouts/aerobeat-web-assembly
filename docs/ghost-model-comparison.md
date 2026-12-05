# B Contour surface comparison studio

This is the existing private model studio, not another game scene. It renders the pinned production `GhostActor` with the production XR/webcam recording readers and motion source. Only its review page, controls and measurement commands change. The ordinary game UI and playable review remain unchanged.

For initial camera framing only, the studio reuses the renderer-owned current-pose custom `actor.bodyInstance.aabb` and unions the currently enabled tool mesh bounds (never the first16transform-only bones). The floor stays at the body's foot baseline. The renderer computes that bound from the same skin palette/weights as the GPU body; the studio does not duplicate that calculation or use a static bind-mesh box. Framing is cached after a source change, and both treatments retain exactly that same camera.

The renderer owns the shared skin, both surfaces, rig and geometry counts. The studio calls `actor.setStyle('shader' | 'particles')`; it never constructs a replacement body or pose solver. When the pinned actor exposes `setEffectTime(songMs)`, the studio supplies the original recording clock after each pose; paused/seeked views never use wall time for shimmer. The selector changes only the surface. Missing actor APIs, missing recordings and failed renders are errors, not fabricated comparisons.

## Genuine recordings and build

`vite.ghosts-model.config.js` defaults to:

- XR: `design/ghosts/evidence/round3-seeds/xr-flow.abxc.gz` and `xr-boxing.abxc.gz`.
- Camera: unchanged `design/ghosts/evidence/round2-seeds/camera-flow.jsonl.gz` and `camera-boxing.jsonl.gz`.

Existing `AEROBEAT_MODEL_{XR,CAMERA}_{FLOW,BOXING}_CAPTURE` overrides remain available for an explicitly assigned original. Each file is bundled unchanged. Only numeric recordings are bundled; no camera footage is added. The production parsers validate ordinary completed Play identity and selected mode.

The parent owns renderer pinning and builds the existing studio with:

```sh
npx vite build --config vite.ghosts-model.config.js
```

Output remains `dist-ghosts-model/ghosts-model.html`. The parent serves/captures that actual build and owns publication. Do not substitute a Vite dev-server scene or call a source test built-browser acceptance.

## Studio controls and API

The visible Surface selector shows GPU points first, then Cyan shader, per the approved particles-first direction. Recording, original song time, play/pause, orbit and front/side/back controls are the existing studio controls. Read-only geometry metrics use the actor's `bodyTriangleCount`, `bodyPointCount`, `bodyVertexCount` and `bodyTextureCount`. Body/equipment draw counts instead use actual engine submissions: the studio forwards `GraphicsDevice.draw` unchanged and attributes successful counter increments to the exact current body/tool mesh primitives. An actor-declared count is not substituted for an observed draw. Unknown values display **unavailable**, not zero or a passing estimate.

GLB byte counts use the actual `exportGhostBodyGlb(style)` Uint8Array's `byteLength` from that same pinned renderer. The studio offers those exact bytes as a downloadable binary glTF2 geometry+skin file. The custom GLSL surface treatment is not promised to look identical in a general GLB viewer. This generated export size is **not** the renderer's runtime JS download cost or compressed HTTP transfer size; the actual actor renders its shared generated surface, not a second imported scene. The renderer's `node scripts/export-ghost-body.mjs <outdir>` also writes the real `shader.glb` and `particles.glb` for the parent's gallery.

`window.__ghostModel` retains `selectSource(id)`, `renderAt({songMs, orbitDegrees})` and `describe()`. It adds:

- `setStyle('shader' | 'particles')`: switch the actual actor at the current original time and camera.
- `describe().bodyMetrics`: actual current body triangles, points, body draws and GLB download bytes; unavailable fields are `null`.
- `describe().renderSettings`: actual backing resolution, camera transform/lens, PlayCanvas device type and available WebGL renderer strings.
- `benchmark({styles, startSongMs, frameCount, warmupFrames, stepMs, orbitDegrees})`: advance the real production recording source through the same bounded original-time sequence for each treatment. This is deterministic sampling for a comparison, not an input recording, score replay or extra rig.

Query parameters `source`, `songMs`, `style`, `width` and `height` select the original and initial view. Capture preserves the drawing buffer; the separate benchmark requests `preserve-buffer=0` so it does not measure screenshot-buffer preservation cost. Reported antialias/preservation values come from the actual WebGL context attributes, not assumed requested settings. Width/height set the actual fixed render target, with pixel ratio1. Both treatments retain exactly the same source, rig, camera, render target and antialias settings.

## Captures

Use the parent-assigned BrowserServer; neither command launches a browser or claims hardware.

```sh
AEROBEAT_E2E_BROWSER_WS="$ASSIGNED_BROWSER_ENDPOINT" \
node scripts/capture-ghosts-model.mjs \
  --url="$BUILT_STUDIO_URL" --out="$NEW_OUTPUT_DIRECTORY" \
  --source=xr-flow --style=particles --time-ms=24000 --seconds=12 --motion-fps=24
```

Run the same command with `--style=shader` and a different new output directory. Filenames include source and style. Front/side/back stills and both videos use identical original times and camera angles. Default motion uses24 original-time samples per recorded second, independent of rendering speed. `--fixed-view` keeps the front camera; `--freeze-pose` retains the selected original pose and orbits only. These options remain mutually exclusive.

The canvas recorder captures actual browser wall time. Steps are paced to at least their original-time deadline, so a fast renderer cannot compress the passage. Manual canvas-frame requests follow each rendered pose instead of an independent30fps capture clock; `renderedFrames` is not a verified encoded-frame count. A slow software renderer can still make the movie longer/slower than the original-time segment. The capture report records recording duration (excluding decode/export work) and source-time coverage; it does not label that video physical-device or guaranteed realtime performance. Its bounded canvas readbacks verify actual nonblank cyan content. Those readbacks and video encoding are **not benchmark timings**. Studio images do not satisfy actual in-game VR/webcam scene proof.

## Actual timing command

```sh
AEROBEAT_E2E_BROWSER_WS="$ASSIGNED_BROWSER_ENDPOINT" \
node scripts/benchmark-ghosts-model.mjs \
  --url="$BUILT_STUDIO_URL" --out="$NEW_BENCHMARK_DIRECTORY" \
  --sources=xr-flow,xr-boxing,camera-flow,camera-boxing \
  --width=1832 --height=1920 --cpu-rate=4 \
  --start-ms=24000 --frames=240 --warmup=30 --step-ms=13.88888888888889
```

These are explicit **Quest-class settings**, not a Quest emulator:1832×1920 is one Quest-2-class eye-sized render target, not stereo XR. The original-time step is1/72second; the display/RAF is not forced to72Hz. CDP4×CPU slowdown is a browser stress setting, not a calibrated Quest CPU. GPU speed is not throttled or equated with Quest. The result includes actual renderer strings. Software rendering on Spark remains software rendering; it is never physical Quest GPU proof.

Both surfaces use the identical original-time sequence, warmup, fixed camera, render target, CPU setting and browser context. The default runs particles first. Optional `--order=shader,particles` reverses the order for a second actual run; it does not invent an estimated result. No movie, screenshot, per-frame pixel readback or `gl.finish` runs in this command.

The existing renderer app supplies these separate measurements:

- **CPU render submission wall time:** `performance.now()` from actual PlayCanvas `prerender` to `postrender`. This measures CPU-side scene preparation/submission, not completion on the GPU.
- **RAF interval:** intervals between natural `requestAnimationFrame` callbacks during measured motion. Includes browser scheduling and source-sampling work. This is not an isolated GPU duration.
- **Render-at wall time:** source sample plus actor update and waiting for an actual render. Explicitly includes frame wait; it is not called CPU execution time.
- **GPU frame timer:** native PlayCanvas asynchronous disjoint timer queries, only if supported. Results are matched to measured render versions. Unsupported, pending or disjoint data remain `null` with a reason/missing-sample count. No CPU fallback masquerades as GPU time.
- **Draw calls:** body, equipment and other studio submissions are instrumented separately through actual `GraphicsDevice.draw` counter increments. The whole-studio total is the actual engine frame counter, including body, held tools, floor and ruler. Exactly one body draw does not mean one total scene draw. Instrumentation adds small CPU overhead to both treatments; it is not a zero-overhead physical-device profile.

Before timed frames, the command also records actual Resource Timing values for loaded shared studio JavaScript: transfer bytes including headers, encoded payload bytes and decoded payload bytes. The shared bundle includes the renderer/body generator, both treatments and studio code; no body-only JS allocation is invented. A zero transfer count may mean a cached response. Actual runtime `.glb` resources are listed separately (none are expected for the current JS-generated body). These load observations are not GLB-export bytes or per-frame timings.

Each distribution reports sample count, minimum, median,95th percentile, maximum and mean. Output is `benchmark-result.json`; its `pass` means the actual measurement completed with valid source/style/geometry observations and no unexpected browser/resource errors. It is **not a performance-budget pass or production-treatment approval**. The parent owns final actual results, limb-readability judgement, in-scene captures and comparison gallery.

## Source checks

```sh
node --check src/review/ghosts-model.js
node --check scripts/capture-ghosts-model.mjs
node --check scripts/benchmark-ghosts-model.mjs
node --test test/ghosts-model-comparison.test.js
```

These check summary arithmetic, safe command interfaces, comparison hooks and exact original bytes emitted by the Vite config. They do not render pixels or measure the physical hardware. The next real check is the parent's newly pinned compiled studio in its assigned browser, followed by both actual commands above.
