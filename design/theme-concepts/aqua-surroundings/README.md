# Aqua surroundings: concept prototypes

Ideas only, for Bead `aerobeat-web-assembly-j8ug`. Derrick's feedback: in the helvetica-aqua 360° menu, there is only water behind and around the athlete. These four quick prototypes add early-CGI / Trapper Keeper glass shapes that float and slowly turn. **The theme is not changed.**

The page runs the real theme in the shared menu runtime. It reuses the review copy in `../../theme-demo/aqua-360` through the import map, so no files are copied. `concepts.js` then adds extra objects through `menu.context`. They use the theme's own glass shader (`VS` + `FS_GLASS`: sky-photo refraction, fresnel rim and sun glint), lit by the theme's sky textures. Objects near the water also get the theme's sea reflection (`FS_REFL`). No object enters the menu band in front (north ±50°, below 25° elevation). Every object turns slowly (one turn per 20–60 s) and bobs gently.

| Concept | URL path | Idea |
|---|---|---|
| A | `theme-concepts/aqua-surroundings/index.html?concept=a` | Glass cubes: rounded clear-glass cubes of mixed sizes float 8–30 m away all round and tumble slowly. A few rest half-sunk in the sea and a few drift overhead. |
| B | `theme-concepts/aqua-surroundings/index.html?concept=b` | Trapper Keeper: cubes, tetrahedra, pyramids, octahedra and tori in clear glass. Some are pastel-tinted and some have bright neon edges. |
| C | `theme-concepts/aqua-surroundings/index.html?concept=c` | Monoliths and arches: tall glass slabs and giant half-sunk glass arches (big cousins of the hero ring) stand on the horizon behind and to the sides. |
| D | `theme-concepts/aqua-surroundings/index.html?concept=d` | Orbits: glass bubbles and rings orbit slowly at varied heights, with a gyroscope of glass rings overhead. Low ones sink into the sea as they pass in front and bubble up again behind. |

Paths are relative to `aerobeat-web-assembly/design/`. Serve that folder over HTTP, for example with `python3 -m http.server` run from `design/`.

## On the page

- The **A B C D** buttons switch concepts.
- **Front / Right (E) / Behind (S) / Left (W) / Up** turn the camera on a flat screen.
- **Enter VR** appears where immersive VR is available, for example on a Quest browser over HTTPS.
- Add `&clean` to the URL to hide the buttons.

## Screenshots

`node shots.mjs [a b c d]` renders each concept in VR on an emulated Meta Quest 3 (IWER). It looks front (N), right (E), behind (S), left (W) and up. Wrap it in the shared browser lock:

    flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node shots.mjs

It writes `shots/<concept>-<N|E|S|W|up>.jpg` and `contact-sheet.jpg`, with one row per concept.

Note: Chromium is launched with the GPU flags (`--use-angle=vulkan`), but on pico it reports `llvmpipe` (Mesa software Vulkan). The sandbox has no `/dev/dri`, so these frames are software-rendered. The shaders and output are the same as on a GPU, but performance is not representative.
