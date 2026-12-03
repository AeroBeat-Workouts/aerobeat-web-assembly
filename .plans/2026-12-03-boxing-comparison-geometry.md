# Infinite comparison shared geometry

Approved coder slice under `aerobeat-web-assembly-hjsk.1`, parent `hjsk`; source base `ebeadccc12460137a9ac183c9834f7c43d135b95`. Parent comparison plan is `.vr-height-dec3/.plans/2026-12-03-vr-boxing-infinite-comparison.md` (14:36 approval, 15:08 bounded coder assignment).

## Current action

Implement private opt-in Expert comparison presentation: 34 WU / 1100 ms and ±.40 WU tiers around accepted middle plus existing family offsets. All three variants use the same opt-in. Shipping difficulty speed policy stays unchanged: existing Expert ~1.09–1.10 s and Hard ~1.26–1.36 s visible lifetimes do not establish common configured lead. No new recording/media pass is justified.

1. Complete: read approved plans/README/status; create isolated detached assembly and gameplay worktrees; claim hjsk.1 in assembly ledger.
2. Complete: shared target-height helper in gameplay; assembly render/judge/aftermath wiring and private comparison speed/distance.
3. Complete: named nonbrowser checks and existing tests pass against accepted renderer/contracts pins. Actual normal-config Vite build passes (1369 modules, 1.25 s) in isolated sibling layout, preserving all 10 release provenance checks. No canonical dependency/cache changes.
4. Ready for integration: owned assembly source commit `b8218c9feb41629c728259e768ffb909308672ba`, plus this plan, on `qa/boxing-compare-geometry-dec3`; gameplay ref is recorded below. Parent owns converter, review page, composed browser checks, publication and physical Quest acceptance.

SDK worker: ordinary coder `297ffa94-5840-4fff-b63f-1d723626d572`, launch verified running, isolated `.vr-boxing-compare-gameplay-dec3` from tested `10b294c1784e412fa922813da5f52f4c01ee797f`. Owns exported boxingTargetHeightWorldY and optional tierSpacingWorldUnits on existing height setter, default zero, plus scoring tests/docs. Assembly owns all other files. No new independent peers or acceptance dashboard. Screenshot/product acceptance remains with parent C19 tracker; this slice reports source/build evidence only.

## Scope and integration

Preserve Flow, webcam, recorded replay, explicit distance overrides, row family classification, event times/density/floors, calibration, accepted family anchors and no-hop. Source rows/cells and variant identities are parent conversion work. No UI/schema/framework, browser/remote/install/publish or node_modules/package/cache patch. Renderer exposes canonical profiles, not configurable speed: comparison uses its existing private `tuning.worldUnitsPerMs` model input, restored when comparison is inactive; no shipping profile changes.

Documentation is this handoff plus SDK API notes. Product README/reviewer UI is parent-owned. No claim that 34 WU means metres or that recorded visibility proves exact ShadowBoxr configuration.

## Review integration API

Before starting each review run, call `game[Symbol.for("aerobeat.web-assembly.internal-boxing-comparison")]("infinite-expert")`. All three variants use this identical opt-in. Clear it with `null` when leaving the comparison page. It is live XR Boxing only, rejects explicitly non-Expert difficulty, and is inactive for Flow, webcam and recorded replay. It is not saved as a Game Setup setting. Teardown clears it. Use only the fixed Expert chart in the approved review entry. No replay schema was added for comparison-only speed.

The opt-in selects 34 WU appearance, speed 34/1100 WU/ms, ±.40 WU around accepted calibrated middle plus existing family offsets, sky off and zero hop. An explicit distance override still wins; at the same comparison speed its chosen distance changes visible lead. Disable that override for the approved 34 WU / 1100 ms comparison. Speed restores when inactive, preserving other live renderer settings.

Gameplay dependency: `49c1c242f9250cfb2c4052e8bde8eecf849e1620`, pushed and confirmed on gameplay `qa/boxing-compare-geometry-dec3`. Import `boxingTargetHeightWorldY(placement,family,tuning)`; optional `tierSpacingWorldUnits` is additive on `setBoxingHeightTuning`. Invalid/missing cell means middle tier. Omission retains historical flattened heights; no tuning retains existing row reach. Assembly uses it for targets and aftermath, and passes the same tuning to judging. Assembly's `scripts/release-fingerprint.js` gameplay pin is updated to this exact commit/tree because the new shared import requires it. Parent must include both commits in the review build. Package metadata, dependency installation and canonical node_modules were not changed.

## Actual validation and remaining acceptance

Passed: `node scripts/validate-gameplay-visual-runtime.js` (real headless renderer facade/model at 34/17/0 WU, exact onset, no-hop, speed restoration, explicit override, mode/replay/difficulty exclusions and old difficulty timing regressions); `node --test test/xr-equipment-source.test.js` (26 tests, includes real XR coordinator hit-band bisection for all three tiers and two calibrated athlete heights, rendered/judged/aftermath agreement); `node scripts/validate-gameplay-frame-effects.js`; `npm run check:jsdoc`; `npm run check:imports`; `npm run check:components`; `npm run check:docs`; `git diff --check`.

The first aggregate `npm run check` attempt stopped at unresolved Playwright in check:console, before launching any server/browser. That aggregate contains a browser suite and was not retried. The authorized named nonbrowser checks above were run instead. No browser, remote, physical Quest, golden or installed acceptance is claimed.

The isolated source worktree has no node_modules. Tests use process-local `registerHooks` to resolve the new gameplay helper plus exact accepted renderer `445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba` and contracts `93da740fa80a6d77334279e2d5bd7b48816b848c` from existing `.vr-height-fix` worktrees. This performs no installation, copying, linking or dependency mutation:

```bash
HOOK=$(printf %s "import{registerHooks}from'node:module';const roots={'@aerobeat/web-gameplay':'/home/derrick/.dsh/projects/aerobeat/.vr-boxing-compare-gameplay-dec3','@aerobeat/web-renderer':'/home/derrick/.dsh/projects/aerobeat/.vr-height-fix/aerobeat-web-renderer','@aerobeat/web-contracts':'/home/derrick/.dsh/projects/aerobeat/.vr-height-fix/aerobeat-web-contracts'};registerHooks({resolve(s,c,n){const k=Object.keys(roots).find(k=>s===k||s.startsWith(k+'/'));return n(s,k?{...c,parentURL:'file://'+roots[k]+'/src/index.js'}:s.startsWith('@aerobeat/')?{...c,parentURL:'file:///home/derrick/.dsh/projects/aerobeat/.vr-height-fix/aerobeat-web-assembly/src/index.js'}:c)}})" | base64 -w0)
export NODE_OPTIONS="--import=data:text/javascript;base64,$HOOK"
node scripts/validate-gameplay-visual-runtime.js
node --test test/xr-equipment-source.test.js
node scripts/validate-gameplay-frame-effects.js
```

First build attempt failed at `scripts/release-fingerprint.js:79` because canonical contracts had advanced. Resolved without changing a gate: existing exact accepted worktrees were validated and linked read-only into new `.vr-boxing-compare-build-dec3` beside a detached assembly build worktree at `b8218c9feb41629c728259e768ffb909308672ba`; gameplay points to the new helper commit. No node_modules directory was created or patched. No dependency installation or canonical source/cache modification occurred.

Actual affected build PASS: Vite 8.2.2, 1369 modules transformed, built in 1.25 s. Normal `vite.config.js` and all 10 provenance checks ran intact; an ephemeral resolver locates existing external dependencies because this worktree has no node_modules. Expected warnings: PlayCanvas node:worker_threads browser externalization and >500 kB chunk. Output: `/home/derrick/.dsh/projects/aerobeat/.vr-boxing-compare-build-dec3/aerobeat-web-assembly/.tmp/geometry-build/index.html`. Existing build fingerprint: `e89a9e215623a50136b78468c8fefc19cdbce36284ad136740a5044a93fdd850`.

Build command, from `/home/derrick/.dsh/projects/aerobeat/.vr-boxing-compare-build-dec3/aerobeat-web-assembly`:

```bash
node --input-type=module <<'JS'
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {existsSync} from 'node:fs';
const dependencies=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json');
const {build}=await import(pathToFileURL(dependencies.resolve('vite')));
const {default:base}=await import('./vite.config.js');
await build({...base,configFile:false,cacheDir:'.tmp/geometry-vite-cache',plugins:[{name:'isolated-existing-dependency-resolution',enforce:'pre',resolveId(source){if(source.startsWith('@aerobeat/')){const name=source.split('/')[1],pkg=new URL('../aerobeat-'+name+'/package.json',import.meta.url);if(existsSync(pkg))return createRequire(pkg).resolve(source);}if(!source.startsWith('.')&&!source.startsWith('/')&&!source.includes(':')&&!source.startsWith('\\0')){try{return dependencies.resolve(source);}catch{}}return null;}},...base.plugins],build:{...base.build,outDir:'.tmp/geometry-build',emptyOutDir:true}});
JS
```

Next executable parent step: compose conversion/review-entry changes with both geometry commits and run the all-three-variant Quest-emulated journey/golden checks. Physical Quest remains final acceptance. Source/build checks do not close those parent acceptance rows. The private comparison speed is not serialized into the existing recorded replay format; replay intentionally retains its historical path, not a new comparison replay contract.

