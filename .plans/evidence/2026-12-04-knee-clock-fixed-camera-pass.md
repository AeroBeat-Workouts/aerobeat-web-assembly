# Rebuilt upper-body knee: six camera cases pass

During the December 4 approved 08:10–08:20 ET window, the normal application build passed all six approved camera cases. Both hands, left-only and right-only each scored once in Normal and Seated play. This closes the observed equal-song-clock regression at the real application boundary. VR and physical-device acceptance remain separate.

## Tested build

- Assembly: `8d45b215bd6b136c6df9c74fc40517e447657a4a`.
- Gameplay: `18ebb92e3b268ec8c24a45fc10f4423a8d795564`, including the accepted stationary-song correction.
- Authoring: `4bade497e4ab99f37a83c8fef2989820446f70cc`; content: `8536475b247bf16b51839c8965222ed1a80b8e51`.
- Normal Vite build: 1,376 modules, existing configuration and dependency checks. HTML SHA-256: `8d0fa96c4c6c3fe6e842459bf22faeba7a879ff328343d7a03da0b5c31c09768`.
- Built JavaScript: `index-UoOvwKMp.js`, SHA-256 `b019a47fbafe8b8ed6c586b1f0d652a0e3311a6861e3799503b54f4ce0dd972f`.
- Unchanged scored-play driver: commit `67e928`, SHA-256 `35f9a2f61979fb66a5ecab9df6ea29bc9eaa00b4f7aa063ab92becf236940b4a`.
- Owned job `bash-341`: exit 0; service runtime 93.706 seconds. No case was retried.

The first Both/Normal case passed before the remaining five were allowed to run. The runner retained the agreed timing, confidence, freshness, calibration, geometry and scoring requirements. The source fix gives fresh samples at an unchanged song position no additional hold, path or terminal credit.

## Actual case results

These are results from this test run, not a replacement live acceptance matrix.

| Case | Native score increase | Result |
|---|---:|---|
| Both / Normal | 50 | PASS |
| Left-only / Normal | 50 | PASS |
| Left-only / Seated | 50 | PASS |
| Right-only / Normal | 100 | PASS |
| Right-only / Seated | 100 | PASS |
| Both / Seated | 50 | PASS |

Each case imported real version-2 package bytes, persisted and selected the library entry, used the genuine downloaded playable, calibrated through the normal application and entered play through guarded menu Start. Assertions checked the shared native render/judge sequence, no leg or Flow ghost, one native hit, and the exact contact-time sign → tier → points policy. Early/on-time contact scores 100; late contact within tolerance scores 50. A score of 50 is not a degraded pass.

The fixture contains a real OGG and synthetic analyzed candidates. Camera output is explicitly controlled at the existing test seam using upper-body landmarks. This proves the compiled application flow, not optical pose-model accuracy, musical-analysis quality, human reach or physical timing comfort. The tested chart is Boxing; this run does not establish all-mode acceptance.

## Screenshots and retained raw results

Local root: `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3/.tmp/knee-clock-r3/`.

- `first/result.json`: Both/Normal, including the bounded native frame record.
- `onehand/result.json`: the four singleton cases.
- `twohand-seated/result.json`: Both/Seated.
- Each case has a real `*-prepare.png` and `*-scored.png`; twelve PNGs total.
- `containment.json`: actual browser cgroup, 8 GiB limit and all owned thread affinities, checked before creating the test context.
- `absence.json`: independent cleanup observation.
- Full build/run output: `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3/.tmp/clock-r3-run.log`.

C19 inspected all twelve preparation/scored PNGs. The scored images show combo 1 and the expected 50/100 score. Singleton images show only the chosen hand; Normal and Seated preparation preserve the same reach. Both/Normal and Both/Seated show the same two-hand action and paired trails. This is visual inspection of actual states, not an approved-golden pixel-comparison claim.

The Both/Seated preparation image also reveals fractured blue/green faces where paired shield targets overlap. Its SHA-256 is `1673e96dfdf8a03840b00ca8084ae92584a30b3bae8f47dca1d4b319ed644d9e`. The actual cause is not established. Follow-up `aerobeat-web-assembly-cj4yw.5` tracks the smallest repair before the Quest-ready handoff. This visual finding does not invalidate the six native functional hits, and the already-frozen VR cases will run unchanged.

## Resource completion

C4 owned claim `73d5a4365c8c401380ef2db53256bccc` on spark-c, CPU 4–7, 8 GiB, no GPU. All results and screenshots were copied locally before completion was reported.

Independent observation at 08:14:19 ET found the exact service not found/inactive, MainPID 0, its cgroup absent, PIDs 795554/795657/795675 absent, profile `OHIBLC` absent, no owned processes and no listeners on 36926/36927. C4 released the claim at 08:15:22 ET. Both C4 and Spark Center received completion; there is no carryover.

## Next approved slice

C4 requested the existing IWER VR cases and a Quest-ready review build for Derrick. Prepare the existing runner locally, obtain a new Center window and C4-owned claim, then exercise the same six VR cases. Do not repeat the passing flat slice or source suites. Physical feedback, broader modes/future paths and remaining refusal/retry checks are still pending. Public 0.1.3 and the accepted Boxing comparison remain untouched.

The live required matrix remains in C19 session `session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc`; row keys and scope are referenced by the parent plan.
