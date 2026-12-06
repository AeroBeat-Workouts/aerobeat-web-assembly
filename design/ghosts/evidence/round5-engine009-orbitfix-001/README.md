# R5 review orbit crop fix

**PASS:5/5 functional checks. Browser contexts closed; lane FREE.**

The review camera now moves from radius7 at front/back to8 at the sides using7+sin(angle)^2. It retains the original target, height and FOV30. Pause freezes the current angle/radius. No visible controls were added. No fit camera, fixtures, model, renderer or defaults changed.

## Actual affected-build result

- All twelve desktop combinations and existing mobile checks PASS, with zero browser/resource errors.
- Four real Mesh side views cover both LODs and both design poses. Every view has zero nonblack RGB pixels in its bottom8 native WebGL rows. Inspected low Flow/Boxing and high Boxing screenshots show full toes with space beneath them.
- All twelve locked-front framebuffer hashes match the prior009 build exactly. Front and Comparison still use the original radius7 camera. Mobile comparison image also remains unchanged.
- Actual uploaded stream/index parity, finite sixteen-matrix palettes/binds/inverse-binds, native index formats and actual GL draw counts all PASS. One body draw plus four Boxing equipment draws; zero body maps. High150178triangles/75466vertices; low5990/2982.
- Existing missing-model source check, JavaScript syntax checks and git diff --check PASS.

This is actual local-built SwiftShader evidence, not hardware-GPU or physical Quest proof. High surface speckles/pinhole-like artifacts and pinched arms/wrists remain. No anatomy or silhouette>=.90 acceptance is implied. Parent scoring remains separate.

## Outputs

Final seven-file bundle: `dist-ghosts-r5-rig009-orbitfix/ghosts-r5.html`. The owned review symlink points there; the fit symlink was not changed. `bundle.json` records exact seven filenames, sizes and SHA256 hashes. Both GLBs and original concept PNGs match the supplied009 assets exactly.

`result.json` contains the actual browser results. `front-parity.json` contains twelve exact prior-front hash comparisons and measured side radii/margins. `diagnosis.md` was written before source edit and now includes the verification result. Previous007/009 evidence remains unchanged.

## Repeat

```
node scripts/build-ghosts-r5-review.mjs --high design/ghosts/evidence/round5-rig-001/rig-build-009/high.glb --low design/ghosts/evidence/round5-rig-001/rig-build-009/low.glb --out dist-ghosts-r5-rig009-orbitfix
AEROBEAT_R5_QA_OUT=design/ghosts/evidence/round5-engine009-orbitfix-001 AEROBEAT_R5_QA_HIGH_BYTES=5128268 AEROBEAT_R5_QA_SIDE_VIEWS=1 node scripts/check-ghosts-r5-browser.mjs
```

Run only with the explicitly assigned contained browser and exclusive context lane. No browser/server launch is part of the script. Build1220modules/824ms. Linked P2 bug: aerobeat-web-assembly-ukq6u. No staging, commit or publication performed.
