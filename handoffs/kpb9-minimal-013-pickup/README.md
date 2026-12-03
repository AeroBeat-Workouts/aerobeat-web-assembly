# Minimal kpb9 pickup for Integration 0.1.3

Status: source candidate only. Artifact Bead: aerobeat-web-assembly-szt5, discovered from aerobeat-web-assembly-kpb9. The parent kpb9 and hjsk Beads stay open.

## Apply this, not the QA branch

Exact base: `a232899ed520419582ee8c0809f5ce3fa363a48c` (uniquely resolved locally from a232).
Owning plan: `.vr-height-dec3/.plans/2026-11-30-vr-gameplay-input-audit.md`.
Artifact branch: `qa/kpb9-minimal-013-pickup`.

`consumer-product-test-pins.patch` is the single squashed source/test/pin delta against that base. Apply it with `git apply --index consumer-product-test-pins.patch` in an exact clean a232 checkout, or cherry-pick the source commit named in `validation.txt`. Do not both cherry-pick and apply. Do not cherry-pick 022 or the whole QA history.

The delta changes only five product files, five producer pins, the two named regression registrations, and four test files. The five product files are `src/index.js`, `src/integration/{app,api-content,next-song,package-import-client}.js`. It keeps current native-menu/Friends/DMCA/auth/account/0.1.3 identity code. The existing fixed-difficulty early return stays before adaptive sibling activation. No menu, Friends, DMCA, auth or theme source is replaced.

Manual reconciliation kept both sides at six overlap points: current DMCA messagePageCard import plus next-song import; current lastResult reset plus preparation clear; current difficulty/flat-menu teardown plus hostedStarted reset; current flat gameplay mount plus successful hostedStarted; current library flat mount plus successful XR/flat hostedStarted; current fixed-difficulty return before private sibling reuse. Existing Friends fixture gains the real update-listener boundary; new next-song fixture supplies current menu-only hooks. Assertions are retained.

## What is already present

The common ancestor of a232 and 022 is `64d92da9c8111e2047ec2e1390ae051394ba95a5`.
Initial worker import and acquisition fixes are already integrated in a232 through `b140e05e5366fc51b81323bf2247432ff3654ec7` and `8637d2cd14bbbdae050490b985a528a08d426361`. Their original commits `8d920f1baa090cd7ea86022ccf3dbfdbf4ea610f` and `5dacb7e2df83422b80da547c1bf211585059d8df` are not literal ancestors, but their integration commits are. Those fixes are not reimported.

None of the following later original consumer product/test commits is an ancestor of exact a232. Their necessary final net source is included, not their plans or historical logs:

| Original producer commit | Purpose |
| --- | --- |
| 793e0105047ed8e70d5b4a532fd9995f849fecd6 | Prepare next API song during current playback |
| ec1a0e5608a00c5e800d27ae9a858ea43686273c | Warm validated next family |
| 8451f868381349ec55e48387a5cfac392d59dd50 | Actual hosted eligibility trigger |
| 1feb78b6f29265e74e750d5554e7b493e35d3ef4 | Same pending work at advance; superseded priority machinery not retained |
| fe6f53c30ac015b3f347e70f761042eb6f7f6f61 | Final cooperative host-task implementation |
| 63d59b7dfd19e9d9d8c474b253d90d61f6224d16 | Private library snapshot/read/apply |
| b625f10006ee0365a7c2c82438cc5fd70b0632e0 | Private prepared decoded-audio handoff |
| 0def4e698b73fdbef949cbf1ef6fb8122490a6dc | Actual private-audio regression |
| 7483afbc74b40dcd5aa3c3cb02e307162970ac3c | Official-write freshness reuse and strict fallback |
| 9f8d0ab5447a15b289ba97cfd9a669235b455655 | Native completion feedback/conditional dwell |
| 23af51e2db2cf66eaabd026f8fbf18702926c09c | Reuse existing freshness seam |
| f36ad7f8467918926e215649826bd1334d05bc62 | Correct countdown generation binding |
| 8dda43aa03137d50c2fbbafd2e597ab809c7b277 | Final actual-authoring/audio late-variant regressions |

QA integrated final consumer through `93082ee2d85f00ca647c3c821a149042d420d8d1`; QA pin tip is `02219025679a9f46a5101294a49a1be682ecc58e`. They also are not a232 ancestors. The pickup uses final net product files from 022 relative to the common ancestor, three-way reconciled with a232, not a232-to-022 wholesale replacement.

Phase correction `85eada28f01573905c0aab337dda73d9a9b99a3b` integrated through `793267d2994ca838d62cf0bd0c43af9cdee9b10e` is QA runner code, not required consumer product. It is intentionally excluded, as are all hosted/Spark observers, measurement tests, screenshot baselines, QA plans/history and build helpers. The original phase prefix is historical context only; the exact integration commit is the unambiguous retained identity.

## Producers and pins

The patch changes only:
- authoring to `8f345677b89e04b276f6f9d8bc0520463986a1d2` / tree `549c92e87e4bfa792708713b8f6ba2f83ee1e01a`;
- audio to `0038445dcd6b5c32c2a512eeab08fe492dddf31d` / tree `3e53aef8382bfd74eb2e0cf17e54867e8ccf3c33`;
- content to `8401eca1588839bc43afeb620bc60c3d51c51777` / tree `8bf39cf96fbe2a6be5f833b92261d060c125b68c`;
- BeatSaver vendor to `86f98830332253cf4fef596865e6e5deececeb8d` / tree `badb2f38d843f0bb7538b4e266d40c9f1e7ade81`;
- UI to `3622204d10d6541be1c4d4ca133d223723239e16` / tree `d862c9a15d56c4107c8131d90424223d6e1b6cf6`.

UI product commit `dab683df5f01dcfde241efa7c8d87124ffbbf8c9` is verified ancestor of UI362. Its only product change is 15 added lines in AeroFlowHud.render, retaining DOM/style nodes and updating values/ring attributes; its other files are producer tests/plan. No UI source is copied into assembly: consume the approved producer pin. No new behavior or framework is authored here.

`tested-tuple.json` records all 19 FULL commits from the actual stable-HUD build metadata, not current producer HEADs or just release-fingerprint pins. Its reconstructed emitted-stamp SHA256 matches `da3c5e4fe4bb34b68ea5e9197b0b0c322827254ea7ac6d5e0753eaa74c9db654`. The actual tested contracts stamp is 5b6e536, already a232's pin, even though 022's release pin file says 93da740. Do not copy that unrelated drift. Do not roll current integration themes backward to the historical tested theme tuple.

## Validation and limitations

See `validation.txt` for exact source commit, apply-check tree identity and commands/results. Source checks only: affected actual-producer suite 109/109; protected native-menu/Friends/auth/DMCA/fixed-difficulty suite 81/81; five product parsers and four nonbrowser static gates pass. The first source run exposed missing current-menu fixture hooks, and the protected run exposed the new update listener missing in its fixture; these test setup mismatches were reconciled without changing product behavior or dropping assertions.

No browser, build, install, remote claim, publish, canonical edit or live integration-worktree/window change was performed. Existing node_modules was linked read-only in this isolated worktree; no package install or dependency patch. check:console/full npm test were not run because they invoke browser work. This source patch has no built, installed or visual acceptance.

Parent's actual UI362 natural run: 5320.1–5397.8ms latency PASS5500; inclusive 82-interval boundary126.6ms PASS250; whole2442 intervals337.1ms (also250.1ms) FAIL250, overall11/12. Source HUD booleans11 PASS. No new visual pass: old022 2.06%/1.69% is not UI362 evidence. Parent owns real evidence/checkpoint files. kpb9 stays OPEN. Further SwiftShader spike chasing is stopped by Coordinator instruction; this artifact does not revive it.

Next owner: parent C19 sends this one handoff to Integration467 for deliberate pickup and its normal combined-assembly validation. Do not alter Integration's bounded live slot or infer runtime acceptance from successful patch application.
