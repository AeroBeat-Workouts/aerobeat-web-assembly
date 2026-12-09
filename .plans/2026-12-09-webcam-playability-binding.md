# Webcam playability binding: bounded investigation

Status: bounded pass complete; requested general unreachable-target proof remains open.
Owner: ordinary worker 2e87262a-30bf-4dbf-aac4-6dbc847bde7c, reporting to Lead467.
Parent plan: `.plans/2026-12-08-daily-quest-p0.md`.
Bead: aerobeat-web-assembly-fz8cg.11.
Branch: menu-integration.

## Decision and next check

Do not claim that webcam-unreachable cells are generally remapped. The actual functions tested preserve an isolated cross-body Flow target. Existing approved authoring documentation specifies a narrower simultaneous-pair hand correction, not relocation based on the athlete's calibrated reach. No product behavior was changed.

Next: Parent supplies the exact approved webcam playability rule and a target declared unreachable by its real calibration oracle. Backend2 confirms the current deployed helper/pin. Then test that target through the named server derivation and the genuine installed webcam path. Do not invent reach thresholds, rewrite signed packages, or change VR authored behavior.

## Scope and custody

Read README and parent plan; inspected current Git status and claimed the child Bead. Only this plan and `test/webcam-playability-binding.test.js` are owned. App/index, preview, scripts/e2e-integration, feature-proof-scenarios, run-feature-proof, pins, README and parent plan remain other owners' work. No browser, server, deployment, models, configuration, raw/default files or customer data were changed.

## Tasks and actual results

1. Locate policy and integration boundaries — complete.
2. Exercise actual conversion and client import/runtime receiving functions — complete within source scope; no general physical reach pass.
3. Record results and handoff — complete; installed proof remains Parent-owned.

### Client source test

Command: `node --test test/webcam-playability-binding.test.js` — **3/3 PASS**.

Actual path: public `convertDifficulty` -> Root `materializeConvertedSong` -> official `exportConvertedPackages` -> Root `persistPackages` / `readAeroPackage` integrity check -> official memory persistence -> authoring `loadPackage` / `exportPackage` -> native content `loadPersistenceHandle` -> package/audio/hash validation -> `getSnapshot().resolvedEvents`.

Concrete results at beat4 / 2000ms:

- Flow simultaneous L11 + R8 becomes L8 + R11, by swapping hand labels while keeping each source note's position/timing.
- Flow simultaneous L2 + R9 becomes L9 + R2 by the same policy.
- Isolated Flow L11 stays L11, both after conversion and after the real Root import/native receiving path.
- Source input remains unchanged, sole Flow ruleset remains `flow_colliders_v1`, and signed package hash survives reception.

These tests exercise production functions and validators, not a copied remapping implementation. Memory storage and synthetic source/audio are explicit fixtures. They do **not** prove calibrated physical reach, rendered contact, real Worker transfer, bsgen-selected rulebook profiles, browser or installed behavior. The observed-preservation case documents a limit; it is not a new product requirement to preserve an unreachable target forever.

Existing exact staged source tests also PASS:

- `node .tmp/theme-snapshots/aerobeat-web-content-authoring/scripts/validate-flow-x-corner.js`
- `node .tmp/theme-snapshots/aerobeat-web-content-authoring/scripts/validate-authoring-service.js`

`npm run check:imports` PASS. `npm run check:jsdoc` exits1 because foreign new tests `test/menu-native-webcam.test.js` and `test/menu-shoulder-pointer.test.js` lack `// @ts-check`; owned test has it. No unrelated tests were edited. Initial binding test rejected missing audio with `audio_missing`; supplied an ordinary hash-bound synthetic audio asset rather than disabling that validator. Final3/3 pass uses actual Root import and official persistence.

### Installed versus current source

Parent's installed S1 is bundle2639a001 / runtimebd252368+, content e4f42d7, gameplay d8b8600, input d030218, authoring2ada. The test resolves normal package imports to staged `.tmp/theme-snapshots` used by this assembly. No supplier staging/reinstall was performed. Later foreign camera/menu work does not establish a new installed pin. This is source-only evidence, not proof that these fixtures have passed through S1 in a browser.

Pinned authoring README describes exact-simultaneous Flow hand swaps. Converter lines68–70 describe Boxing reach mapping as render/judge responsibility; lines408–412 say the old subcell reachability filter was removed in0.0.89, leaving obstacle coverage. Boxing still generates own-side inner-column targets. None of these alone establishes a calibration-aware general Flow relocation policy.

### Server bounded QA

Read-only worker dc44ea09-1aa3-466b-9008-0c3139d53965 was launched and verified running; its completed report was collected. No server files changed.

Inspected canonical `aerobeat-bsgen-service` main5ef7ca4d0d5a5db6eb48f0250450c630ea2a26d1; `.recordings-production-service` a7a3418974f0340c1847b4c0e005fd80b4475650 and `.backend2-integration` a7dd7115b8967fc89aac4a87217cbb90af45b7a6. Canonical local service loads frozen authoring `.tmp/aqda6-frozen/authoring`, converter identity `web-content-authoring@0.1.0+src.be5a84239b5a`, profileHash `default`. This is not confirmation of the currently deployed Lambda or newest rulebook pins.

Actual server path: GET `/v1/maps/:provider/:mapId/package` -> `pipeline.lookup(ref, recipe)` -> `pipeline.fetchPackage(record)`. Lookup reads the exact key; fetch retrieves/gunzips immutable stored bytes. No calibration or wrist geometry enters that serving function. Generation uses `src/pipeline/convert.js:convertGeneratedPackage` -> `prepareAllStandardSourceMaterials` -> `executeWorkerConversion` with modifiers[] / optional converter profile -> authored validation.

Worker ran the actual `convertGeneratedPackage` with the existing `test/fixtures/bsgen-two-diff.zip`, replacing difficulty entries only in memory with one v2 note `{_time:4,_lineIndex:3,_lineLayer:2,_type:0,_cutDirection:8}`. Easy and Normal both emitted `{start:4,type:'note',hand:'left',placement:3,requiresDirection:false,angleOffset:0}`. Thus source bottom-left-index11 becomes canonical top-right3 without changing the left hand. This is a concrete no-general-correction result, not a declaration of physical unreachability without calibrated geometry.

Parent worker independently reran the same production conversion and confirmed both outputs and identity (exit0). Exact reproduction, from canonical `aerobeat-bsgen-service`:

```bash
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {convertGeneratedPackage,converterIdentity} from './src/pipeline/convert.js';
const entries=unzipSync(await readFile('./test/fixtures/bsgen-two-diff.zip'));
const info=JSON.parse(strFromU8(entries['Info.dat']));
const paths=info._difficultyBeatmapSets.filter(s=>s._beatmapCharacteristicName==='Standard').flatMap(s=>s._difficultyBeatmaps.map(d=>d._beatmapFilename));
for(const path of paths) entries[path]=strToU8(JSON.stringify({_version:'2.2.0',_notes:[{_time:4,_lineIndex:3,_lineLayer:2,_type:0,_cutDirection:8}],_obstacles:[],_events:[]}));
const bundle=await convertGeneratedPackage(zipSync(entries),{provider:'beatsaver',mapId:'synthetic-read-only-cross-body',sourceVersionHash:'0'.repeat(64)});
console.log(await converterIdentity());
for(const pkg of bundle.packages){const note=pkg.package.charts.find(c=>c.mode==='flow').beats.find(b=>b.type==='note');assert.equal(note.hand,'left');assert.equal(note.placement,3);console.log(pkg.difficulty,note);}
JS
```

Focused loaded-authoring tests PASS: `validate-opposite-lane-defaults.js`, `validate-flow-x-corner.js`, `validate-boxing-vr.js`. `validate-task11-source-matrix.js` is INVALID before assertions: missing frozen sibling `aerobeat-web-content/src/index.js`; no link repair or behavior-failure claim.

## Next genuine installed check (Parent actor)

Use Parent's sole already-assigned browser and the next coherent genuine candidate; no second browser or injected readiness. Select Webcam normally, complete genuine native calibration, then acquire a genuine current BeatSaver/bsgen package through normal UI. Choose one exact authored event that the approved real calibration oracle labels unreachable; record its package/chart/event/hash, input kind and unmodified source target. Observe the real receiving/runtime/render target and verify it is the policy's concrete reachable result. Feed the normal tracked hand to that target and require native hit, then deliberate miss, with media/native evidence. Repeat for server-served and any genuinely supported client-conversion entry; if server-only mode excludes the latter, report that scope honestly instead of forcing a retired fallback. VR must retain its genuine authored behavior.

Until an approved rule/oracle and current deployed derivation are named, that positive assertion cannot honestly be authored. Existing paired-hand tests are not a substitute.
