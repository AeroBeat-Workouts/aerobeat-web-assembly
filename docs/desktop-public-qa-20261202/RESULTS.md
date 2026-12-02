# Public review QA — hdov, 2026-12-02

## Result

PASS: existing full public E2E 65 OK, exit 0 after parent-authorized refresh of only two Aero flat CANDIDATE references. Existing public mouse/touch look probe 17 OK, exit 0. No human visual approval or GPU/frame-budget acceptance is claimed. Native QA tracker 3/3 grouped required checks passes; parent product acceptance remains separate.

Actual target: https://www.aerobeat-workouts.com/review/
Public build: assembly d408499, Aero theme 805f54e (0.4.1), recovery tree d89953217f5130a4fc8d295930f72db4b254972e, source 40d2079. Parent publication 13:48:35 ET; tests started after publication go.

## Golden comparison

| State | First run, original pinned refs | Rerun |
|---|---:|---:|
| aqua-flat-home | 0.11% | 0.12% |
| aqua-flat-preview | 0.15% | 0.13% |
| aqua-vr-north | 0.05% | 0.06% |
| aqua-vr-hero-water | 0.03% | 0.03% |
| aero-flat-home | FAIL 22.81% | 0.15% |
| aero-vr-north | 3.26% | 3.55% |
| picker-frutiger-aqua | 0.51% | 0.51% |
| picker-frutiger-aero | FAIL 22.88% | 0.28% |

Unchanged thresholds: 5% of pixels, any RGB channel >40/255. All eight original refs retained in goldens/ and design/theme-demo/goldens/. First-run actuals/diffs in first-run-diff/. Rerun actuals/diffs in candidate-run-diff/. Parent inspected the two failing actuals and authorized their refresh as candidates at13:52 ET, not human-approved. The passing Aero VR and five Aqua PNGs and manifest entries are unchanged, verified byte-for-byte by verify-handoff.py (reference-verification.log).

## Explicit commit handoff (parent only)

Copy ONLY these three candidate-handoff/ files to assembly design/theme-demo/goldens/:
- aero-flat-home.png
- picker-frutiger-aero.png
- manifest.json

These are the exact references/manifest used by the passing rerun. Candidate manifest entries retain current source805f54e/reviewd408499 metadata and explicit software renderer/candidate status. SHA256SUMS includes the two PNG hashes. Do not copy final-goldens/diff or any other PNG into source.

## Evidence and commands

- review-e2e.original.mjs: unmodified runner from origin/main 25a91c2fc2be342e8f163a2fb78b139eff8a1794; ls-remote confirmed this pin before preparation.
- review-e2e.mjs and review-e2e.adaptations.diff: temporary existing-runner adaptations (Playwright/IWER/fixture paths, CPU flags, truthful build metadata). Assertions and tolerances unchanged.
- look.original.mjs, look.mjs and look.adaptations.diff: existing tools/look.mjs from recovery d899532, adapted from local serve to actual public Aero page, CPU flags, and three screenshots. Existing final pop/spin segment registers its own runtime objects; preceding mouse/touch drag, target picking and reset checks use the real public page.
- review-e2e.log: initial 63 OK, two stale visual FAILs, exit1; all57 functional assertions pass.
- review-e2e-candidates.log: 65 OK, PASSED, exit0, including camera poses4.3s, both wrists10/17 samples, alignment0.00px.
- look.log:17 OK, exit0; screenshots look-mouse-drag.png, look-touch-drag.png, look-final.png.
- run-context.txt and saved public HTML/entry source give additional publication context.

Executed via ssh -o ControlMaster=no -o ControlPath=none spark-c, working directory /tmp/aerobeat-hdov-qa-20261202:

```
export PATH="$HOME/theme-kit-pano/gate/node/bin:$PATH"
export PLAYWRIGHT_BROWSERS_PATH="$HOME/theme-kit-pano/gate/ms-playwright"
export PUBLISHED_BUILD="assembly d408499; theme 805f54e; recovery tree d899532; source 40d2079; published 2026-12-02T13:48:35-05:00"
timeout --kill-after=15s 900s node review-e2e.mjs https://www.aerobeat-workouts.com/review/
timeout --kill-after=15s 300s node look.mjs
```

Read-only Node/Playwright reuse, existing MP4/Y4M fixture copied, local IWER bytes copied. Chromium --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader from start. IWER Meta Quest3 emulation, not real Quest2, no GPU/frame-time verdict. No optional glyph contact sheet/HUD evidence added; source-only glyph results remain separate. No contrast acceptance claimed.

## Cleanup

Both public E2E jobs and look job collected. No owned Node/browser processes remained. Owned Spark directory removed and absence verified at13:56:17 ET, before14:30 deadline. No bsgen/theme-kit changes; no pico browser or .browser.lock. No source repository edits, commits, pushes or publishing by this QA lane. Local evidence retained here for parent integration.
