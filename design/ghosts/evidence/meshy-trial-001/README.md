# Meshy trial — generated and tested; not ready to ship

**Closed NOT YET by Derrick at14:28ET: better than our earliest attempts, but not game-ready.** The Glove is warped and has holes. The Saber is dagger-sized rather than the required in-game length, with a tiny clipping strap and an untextured-looking appearance. No extra credit purchase or permanent credits were used; the trial consumed60included credits. No more Meshy generation or modeling under this trial.

Derrick's diagnosis is that the supplied style renders are not true orthographic views of one object, confusing image-to-3D. The next approved assignment is consistent dimensioned turnaround sheets, before further modeling. Both unfinished critic workers were stopped after his verdict; no completed independent critic verdict or second review pass is claimed.

Open `comparison/index.html` for the original reference / fitted Meshy / previous-best images. It includes front, side, TOP and three-quarter for both detail levels and hands. Image files are unmodified; the HTML only scales their display. TOP has no literal reference, and the original three-quarter views are incomplete or not cleanly isolated. Separate captures are not a certified camera or pixel match.

Derrick approved the Meshy Pro trial on December9 at12:55ET via C4. The prior procedural Saber008/Glove005 package9e2e2aa remains frozen and NOT YET. Pre-paid inputs/client checkpoint267839b was verified against the exact Git remote and Dolt before submission.

## Actual service result

| Asset | Actual triangles | GLB bytes | Service generation time | Credits |
|---|---:|---:|---:|---:|
| Saber |1,500|6,100,172|58.883s|30|
| Glove |2,078|11,064,548|111.387s|30|

Each GLB has one physical material, three embedded texture images, POSITION/NORMAL/TEXCOORD_0 and no node transform or glTF extensions. The Glove target was2,000; the returned2,078 remains below the2,500 final budget. After the single fitting attempt each exported Glove has2,023triangles. Raw output is immutable under`service/{saber,glove}/model.glb`; fitted exports are separate in`fit/`. Parent parsed both actual binaries and personally opened all eight vendor previews. Those512px preview payloads are WebP despite their downloaded`.png` names; bytes were not converted or retouched. They are vendor previews, not images from AeroBeat.

Pinned request: `ai_model: meshy-7.5`, standard geometry, triangle remesh,2K `meshy-7` PBR texturing; no Ultra/low-poly add-on. Saber target1,500. No extra body, remesh, rigging or retry request was sent.

Balance: official free initial check at13:07:31ET returned8,100monthly+10permanent credits. After the two accepted requests and again after both completions:8,040monthly+10permanent. Both task records report30consumed credits. The script's managed job397 completed0; both service tasks are SUCCEEDED and their GLBs downloaded.

## Inputs and limitations

Three pixel-exact views each, front→side→back, in`inputs/`. Parent opened all six and independently repeated6/6 original-crop pixel comparisons. Sheet captions, people and lifestyle panels are excluded; intrinsic product lettering remains. The green Saber variant avoids adjacent products/captions. Its96–106px width meets the API32px minimum but limits recoverable detail. No upscaling, retouching or fabricated contour. Glove three-quarter was originally clipped; a complete single-Saber three-quarter crop included its neighbour, so both were excluded.

`scripts/meshy-trial-001.py` reads the credential from the process environment only. It checks included credits before each request, refuses repeated paid POSTs and omits embedded input bytes/signed output query strings from saved metadata. No credential is stored here. There is no Community publishing call.

## Fitted candidate and remaining failures

The five provisional fitted GLBs are in `fit/`, checkpointed at `c4fd72414df0937311781cf7188a6d7380291386` and verified against the exact remote. Saber has1,500triangles; each HIGH/LOW × LEFT/RIGHT Glove has2,023. Parent independently parsed all five binaries and verified finite attributes, original source binary prefix, images, PBR materials, UVs and reported hashes. Shared upper Glove geometry remains identical. Current body, hands, rig, sockets, scales, seats and SDK are unchanged; other agents' newer body/equipment work is not incorporated.

**Fit is NOT YET.** Finite-ray outside counts are69/73/74/74 for HIGH-left/HIGH-right/LOW-left/LOW-right, including5LOW-left cuff points. `fit/fit.json` preserves every failing witness and unsigned nearest-surface distance. The largest is about.0175asset units; that is not a signed penetration depth. Open-mouth and source topology also limit ray parity as a contact test. No witnesses or failures were removed. Native Blender was unavailable; the optional helper entry is UNEXECUTED, not a Blender roundtrip proof. Actual SDK import is the exercised boundary.

## Actual private-build result

One local build succeeded in2.795s. One D capture produced **80/80images and81/81passing restores**, with exactly the correct two Glove variants in Boxing and no active Gloves in Flow. All five private GLBs loaded with HTTP200 and SDK error=null. Original embedded texture bytes and map bindings survived; this alone does not approve their rendered appearance.

The raw capture gate remains **FALSE** because `/favicon.ico` returned404. The error is retained, not filtered, fixed, retried or waived. See `runtime-fit-001/production-equipment/result.json` and `runtime-fit-001/control/ACTUAL.md`.

The run used the existing software-only Spark D path, CPUs0–7 on all observed threads and the remote kernel,8GiB/noSwap, one browser and bounded native/driver lifetimes. Parent verified complete D/local physical return at14:17ET before any image analysis. Local kernel samples were null and remain **UNPROVEN**. The real2,095-frame fixture was byte-verified, then only its owned D copy and Chromium temporary directory were removed after return. Original footage is preserved and not published. No B/C resources or claims were touched.

Fresh critics `.9.4`/`.9.5` were interrupted after Derrick's rejection, before finishing. No independent visual PASS is claimed. No installed, GPU-hardware, Quest, public or default promotion occurred. Existing body acceptance and helmet hold remain unchanged. Optional humanoid generation stays deferred.

## Saber texture finding

**Meshy returned textures; the export did not drop them.** Parent independently compared all three embedded image payloads in the raw service GLB, fitted GLB and actual built GLB: every byte is identical, with the same normal/base-color/metallic-roughness bindings. Each image is2,048×2,048. The extracted original base-color atlas is `texture-check/saber-returned-base-color.jpg`, personally opened; it contains white/graphite panels, markings and green blade regions. Its original SHA256 is `568eb2edc6cec97c41b6941e3ea6a4d6996c0e2f91b4df0c78df464dee6944ca`. No emissive texture or emissive material factor was returned. The exact cause of the dark, untextured-looking game appearance was not established; no new native run was used to investigate it.

The fitted Saber also reused the prior prototype's authored length.2544010857 at scale2 (about.5088021714world units), rather than first confirming the canonical in-game length. That normalization is not evidence that Meshy could not produce a longer model. The turnaround assignment must confirm the current game asset/config dimensions before labeling them; the solo agent's reported.75world-unit length is not treated here as independently verified.

Closed plan:`.plans/archive/2026-12-09-ghost-meshy-paid-trial.md`; Bead`aerobeat-web-assembly-yddvd.13.31.9` (closed NOT YET, not accepted art).

Official sources read December9:
- https://docs.meshy.ai/api/v2/balance.md
- https://docs.meshy.ai/api/v2/multi-image-to-3d.md
- https://docs.meshy.ai/api/v2/tasks.md
- https://docs.meshy.ai/api/pricing.md
- https://help.meshy.ai/en/articles/10137554-what-is-the-ownership-of-the-generated-models

Paid-plan outputs remain private unless explicitly published to the Community. Only the authorized private API generation/download flow was used.
