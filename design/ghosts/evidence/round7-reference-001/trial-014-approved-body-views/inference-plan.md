# Approved 012 body: angle edits — CPU preparation only

012 front SHA256 ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228 is Derrick's approved body reference. Failed 013 is private evidence and is NEVER an input or publication candidate. No further 2D hand corrections: known finger defects will be corrected directly in Blender on the R6 skeleton. Hand defects alone are not an angle-blocking gate. No body geometry in this preparation slice.

## Smallest source edit

Existing single-view helper gains mutually exclusive opt-in `--approved-body-view`, only side/back/three-quarter with an existing source image. It uses the original existing `Flux2KleinPipeline` single RGB image path, not the inpaint helper, not multiple conditioning images or generic mass guides. The standard reference path/hash and full actual prompt are recorded; opt-in metadata honestly marks approved012 body, inferred unseen surfaces and planned Blender hand correction. All legacy default prompts/modes and existing model call remain unchanged.

## Exact orientation convention and prompts

The character rotates; camera/framing stay fixed. “Left” means the image's left edge. Side is 90° from front, back 180°, front-left three-quarter 45° from front (NOT 135° rear). No mirrored/cropped post-processing.

Side: “Rotate this exact character 90 degrees to face the LEFT image edge. Strict left-facing side profile: head and torso edge-on, near and far shoulders overlap. Both arms remain straight in the world-space T-pose at shoulder height, directed toward and away from the camera, end-on and overlapping; neither arm hangs beside the torso.”

Back: “Rotate this exact character 180 degrees into a straight-on BACK view: back of head, shoulders, torso and legs visible, not chest or front. Both arms stay straight horizontally sideways in the T-pose at shoulder height.”

Front three-quarter: “Rotate this exact character 45 degrees to face toward the LEFT image edge. FRONT LEFT THREE-QUARTER view: the FRONT of the torso and its side are both visible, not a rear three-quarter view. Both arms stay straight in the same world-space T-pose at shoulder height, foreshortened according to this 45-degree view.”

Shared exact suffix: “Preserve this approved source character identity, exact athletic build and proportions, muscle widths and distribution, head size, dark material and cyan contour-line style. Keep the source straight-leg stance and the same body height, vertical position and scale within the 1536-square frame, with all head, hands and feet inside the frame. Keep the dark background and lighting. One character, orthographic-style view, no equipment. Change only the viewing direction; do not redesign or thin the body.”

## Next command, NOT executed

After parent source/prompt review/checkpoint and separate GO, first ONE side call:

```sh
/home/derrick/aerobeat-remix/venv/bin/python ghosts-r7-flux-single-view.py trial-014-approved-body-views/side --reference trial-012-concept-b-pose-reference/front/front.png --approved-body-view --view side --seed 7120621
```

Paths are relative to the existing remote R7 working directory. Existing local cache/Klein4B Apache-2.0/1536²/4 steps/guidance1/bfloat16 CUDA unchanged. One invocation per view, sequential actual parent inspection and cleanup before separate back/three-quarter authorization. Proposed later seeds7120622/7120623; never launch them automatically. Each angle always conditions on approved012, never a failed intermediate. No retry loop/new weights/dependencies. The hidden side/back volumes and linework remain inferred, not measured original3D truth.

## CPU checks and current state

16 historical prompt selections (14 legacy plus both concept-edit single/two-reference prompts) byte-identical to HEAD. All three new prompts route actual012 pixel-identical RGB as a SINGLE image. Eight invalid mode/path combinations reject exit2. No neutral/unisex/mannequin wording in new prompts. py_compile and diff check pass. No angle model load or inference performed.

Before each authorized load: fresh actual B14933e47/C GPU false registry, hostname/helpers/GPU/headroom. Same native110GiB/noSwap/CPUs0–7/900 seconds/watchdog850 seconds/stop102GiBhostused-or-available<8GiB; Torch4/inter-op1 and all actual live kernel threads0–7. Retain actualPNG/fullprompt/inputhash/resources/native/allthreads, collect job and prove physical cleanup; claim retained/unrelated untouched.

013 is already physically clean: 19:33:01 unit inactive/MainPID0/success; PIDs1344158/1344159 absent/cgroup absent/no helper/GPUcomputeempty0%P8/displayonly24MiB/115GiBavailable. Job2121 collectedexit0; actualRGB outside its binary hand mask exact. This does NOT convert failed hand art into acceptance. Parent closes .7 after raw/cleanup checkpoint. Worker does not commit/stage or publish.
