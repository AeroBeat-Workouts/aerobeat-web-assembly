# Actual equipment images — art review pending

These are private built-renderer pictures, not an installed release, final silhouette score, or art acceptance.

## Read the result correctly

The original `result.json` is unchanged. **`captureChecksPassed` remains FALSE.** All 120 raw pictures were captured and 60 before/after camera pairs matched exactly. Full-body framing was restored, equipment disabled, and both the context and browser connection closed.

The only recorded console error was a missing `/favicon.ico` (HTTP 404). The retained server log shows that the models, real game equipment, scripts, styles and references loaded successfully. That error correctly prevented the original capture process from generating its panels. The parent subsequently approved running ONLY the existing offline panel helper on the preserved pictures and manifest. This is not a browser retry or a retroactive global PASS.

The C browser's shutdown snapshot also failed: a child exited during its final process enumeration (`/proc/1685867/cgroup` ENOENT). No final live-browser snapshot is claimed. A separate physical-return check nevertheless confirmed that all observed C/local processes and threads, both cgroups, owned HTTP server and tunnel were gone. Both units were inactive/dead with MainPID 0. See `../production-control/physical-return.json`; its `physicalReturn` is TRUE. Standing claims were retained.

## Image inventory

- `before-*.png`: actual baseline 011, not a placeholder.
- `after-*.png`: actual final corrected taper 001.
- Each set has 60 original 1024×1024 canvases: Flow/Boxing × HIGH/LOW × front/side/threeQuarter × full context, both hand details, and both elbow-through-wrist details.
- `panels.json`: the existing helper's literal-panel inventory and 24 forearm difference records. Each row names its original input files. `index.html` presents those panels; it is a long diagnostic index, not the parent's curated human-review boards.
- `panels/b-*.png`: untouched concept B on the LEFT and actual rendering on the RIGHT. Same-side hand crops retain their original 190×190 pixels; full references retain 1024×1024 pixels. Images were not resized, mirrored, retouched, or alpha-composited over replacement content.
- `panels/before-after-*.png`: 24 matched forearm panels, baseline 011 LEFT and actual taper 001 RIGHT.
- `panels/diff-*.png`: 24 unamplified absolute RGB difference images. Mean absolute RGB and differing-pixel fraction measure intentional candidate changes, including changed normals. They are NOT silhouette scores, tolerances or acceptance thresholds.
- `image-inventory.sha256`: a frozen inventory of raw/reference/panel/difference images and the original manifest.
- `offline-panel-summary.json`: separate offline execution summary; it does not alter the original result or claim a global PASS.

## Limits that remain visible

Concept B supplies the FRONT only. Side/three-quarter attachment and hidden contact are inferred. rigLeft means imageLeft; no image was mirrored to create a missing view. Real game assets, production factories, material assignments, child transforms and default scales were retained. Black hilts have low contrast on this black background. Gloves appear as dark, flat tinted silhouettes in this private preview and obscure hand/cuff anatomy; do not treat glove-hidden anatomy as proven. No lighting or material change was made after capture.

The preview's `metrics.equipmentDraws` counter incorrectly reads 0 because it queries a different root from the actual factory. Both role GLBs visibly render and the factory state reports two actual GLB instances. This diagnostic counter is not evidence that the equipment is absent. It is a nonblocking preview follow-up, not an art/mesh failure.

Final supplied 001 inputs: HIGH `dbd30a92d04e274f822458210202e2142d437870fa46a46dbfd93685f3d23587`; LOW `e9cb21651f43fdb816a0b2619c44504aeab66325a2d26fa7bd265ec5dac0514f`. Actual SDK source: `1a45a04246db69e57af34d0e3fe9082f29d8eb17`. Fresh build: `dist-ghosts-r7-equipment-taper-001-fixed`, main JS `ghosts-r5-CCn_VcKr.js`. The earlier pre-repair combined build remains INVALID and was never served.
