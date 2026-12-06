# Physical rig010 existing review QA

**Functional PASS5/5. One actual UI run only. All contexts CLOSED; lane FREE.**

`result.json` records twelve real desktop style/LOD/pose states, mobile390×844, actual uploaded streams and GL draws, orbit/pause/front/reference behavior and four Mesh sides. Strict console/page/HTTP/request errors are empty. Each side has zero nonblack RGB pixels in the bottom8 native WebGL rows, with full toes visible in inspected sides. Canonical front remains[0,1.65,-7], target[0,1.65,0], FOV30; same-build front pixels restore exactly. No comparison against old009 pixels was expected because010 intentionally changes the model.

Final tested entry: `dist-ghosts-r5-rig010/ghosts-r5.html`, JS`assets/ghosts-r5-BGkv2frW.js`. `bundle.json` records the exact seven filenames, sizes and SHA256 hashes. Both emitted GLBs and original concept PNGs match supplied010/reference bytes exactly. High150178triangles/75466vertices/5128272bytes; low5990/2982/172760. Actual stream/index parity and finite sixteen-matrix palettes/binds/inverse-binds PASS; high indexformat2/max75465, low1/max2981. Actual one body GL draw, four Boxing equipment extras, zero maps.

## Actual image inspection

Inspected low Flow Mesh front/side, low Flow Particles/Shader, low Boxing Mesh front and high Boxing Mesh side. The hands are now more compact/curled, but front-view finger tips still read as separated jagged prongs rather than a clearly closed fist. Wrists have thick abrupt cuff-like transitions; elbows/forearms remain angular. Side Flow hands look blocky and overlap in projection. There is no Flow tool/hilt drawn in this isolated turntable, so it cannot establish hand-to-hilt contact. Boxing's dark coarse glove silhouettes hide most underlying hand detail. High still shows numerous dark speckles/pinhole-like artifacts. Shader renders the same anchors but has patchy dark/cyan facets around torso and wrists. Particle clusters show hands and limbs, but sparse points cannot establish finger anatomy. These are visual limitations, not an overall improvement or anatomy acceptance.

Parent's unchanged silhouette scoring remains separate and all four scores FAIL0.90: lowFlow0.7652146219608077/Boxing0.7735789965646336; highFlow0.7641022340809972/Boxing0.7734322092917145. Flow is worse than009; do not promote010 or claim overall fidelity improvement. Published/default009 is unchanged. This test is local-built SwiftShader only, not hardware-GPU or physical Quest proof.

## Run

```
AEROBEAT_R5_QA_OUT=design/ghosts/evidence/round5-engine010-001 AEROBEAT_R5_QA_HIGH_BYTES=5128272 AEROBEAT_R5_QA_SIDE_VIEWS=1 node scripts/check-ghosts-r5-browser.mjs
```

Run once after explicit exclusive-context release only. Jobbash-1506 exit0; contexts closed before22:22ET. No source/runtime/fixture/GLB/camera/target/mask/default edit, no additional browser/server/claim, no staging/commit/publication. Parent scoring/motion were not duplicated. Linked QA Bead aerobeat-web-assembly-kmhs4 under6xko0.
