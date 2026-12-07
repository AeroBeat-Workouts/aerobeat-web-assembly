# Future003 sampler launcher (source only)

The repair is ready for parent integration, not workload execution. Capturers, SDK, renderer, metric code, masks, camera, body checks,31-joint/max4 constraints and0.90 thresholds are unchanged. No old evidence is modified. Source lives outside the score output root because the unchanged scorer requires its output directory not to exist.

## Reuse and interface

`observe-driver.cjs` reuses the retained002 browser's `owned()`/`proof()` process and ALLTID enumeration, the existing `actual-during.json` object fields (`at`, `processes`, `memory`, `hostMeminfo`) and the sampler-before-operation lifecycle already demonstrated by `scripts/ghosts-r6-resource-probe.py`. It is an84-line local003 launcher adapter, not an app hook or browser replacement. Keep the existing44-line browser startup/final mechanism, copied to a fresh003 root/unit/port only by the owning integrator. Do not edit that immutable002 helper.

Interface, inside the existing bounded local transient driver service:

```text
node observe-driver.cjs CONTROL_OUTPUT LOCAL003.service COMMAND [ARGS...]
```

Environment: `AEROBEAT_R7_BROWSER_HOST` is the existing SSH host (`dgx-spark-c`); `AEROBEAT_R7_BROWSER_CGROUP` is the exact active browser003 cgroup from its startup snapshot. The local group is read from `/proc/self/cgroup` and must match LOCAL003.service. Existing capturer variables pass through unchanged. No new browser protocol, context, model, installation or remote helper is needed. SSH sends the same small snapshot function to existing remote Node via stdin. Remote inspection is read-only.

Outputs in CONTROL_OUTPUT: original-schema `actual-during.json` (C browser), existing `driver-during.txt` systemctl fields, and actual local-kernel snapshots `driver-before.json`, `driver-actual-during.json`, `driver-final.json` with the SAME JSON schema. Comparable application `result.json` remains exclusively the unchanged capturer's output. These are resource samples, not a second acceptance/receipt layer.

## Why this is not a post-unload sample

The observer promise starts BEFORE `spawn(COMMAND)`. It samples the local cgroup, obtains the remote browser snapshot, then samples the local cgroup again. Both local snapshots must contain the actual driver child; that child must still be non-zombie after remote observation AND after systemctl. The remote sample requires an actual live Chromium renderer in the named browser cgroup; startup with only a BrowserServer is not accepted as active capture. Polling stops after the first complete overlap. A driver that exits too soon produces a missing-overlap error, never a mislabeled post-exit sample. The wrapper awaits observation and records final local kernel state BEFORE its transient service can unload. Normal native unit runtime bounds still bound the entire wrapper/child. Driver signals are forwarded; systemd still owns full-cgroup cleanup.

This guarantees live driver/browser overlap, not a particular screenshot instruction or synchronous GPU execution. No capturer hook was added to claim that stronger fact. The renderer belongs to the fresh sole-purpose browser and the wrapper owns the sole capture child. It does not prove physical Quest/GPU performance. Sampling remains a point-in-time enumeration; a process disappearing during enumeration fails rather than silently declaring it observed. Actual integration is still required.

## Exact next integration command — DO NOT RUN without separate parent GO

After the owning parent has built/started the approved003 browser through its existing admission/containment/absolute-stop/forwarding recipe, supplied the endpoint file and exact live cgroup, and inspected the candidate as required, replace ONLY the local service's executable with this wrapper. Example for functional QA (retains existing150s local bound):

```bash
repo=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
systemd-run --user --wait --pipe --collect \
  --unit=aerobeat-r7-trellis-driver-003 \
  -p "WorkingDirectory=$repo" -p RuntimeMaxSec=150 \
  -p MemoryMax=8589934592 -p MemorySwapMax=0 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
  --setenv=AEROBEAT_R7_BROWSER_HOST=dgx-spark-c \
  --setenv=AEROBEAT_R7_BROWSER_CGROUP=/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-r7-trellis-production-003.service \
  --setenv="AEROBEAT_R6_ENDPOINT_FILE=$repo/.tmp/round7-trellis-production-003/browser-endpoint.txt" \
  --setenv=AEROBEAT_R6_QA_URL=http://127.0.0.1:37401/review/ghosts-r5.html \
  --setenv="AEROBEAT_R6_QA_OUT=$repo/design/ghosts/evidence/round7-trellis-production-003/qa-001" \
  node "$repo/design/ghosts/evidence/round7-trellis-source-003/control/observe-driver.cjs" \
  "$repo/.tmp/round7-trellis-production-003/control" aerobeat-r7-trellis-driver-003.service \
  node scripts/check-ghosts-r6-browser.mjs
```

Port37401 is an example future identifier, NOT reserved or checked. The parent must use its freshly admitted actual URL/cgroup, endpoint and absolute-stop handling. This command does NOT start C or provision files. Copy collected control outputs to the new QA control location only after completion. Keep physical cleanup and existing final browser samples/independent checks unchanged.

For the separately approved ONE scoring lane use the SAME wrapper interface, fresh scorer003 unit/control folder/browser003 cgroup, and unchanged command `node scripts/capture-ghosts-r6-silhouette.mjs`. Pass existing `AEROBEAT_R6_ENGINE_EVIDENCE` to reviewed production003 QA, `AEROBEAT_R6_SCORE_OUT` to a NONEXISTENT fresh score003 root, and the actual endpoint/URL. Do not create the score root to store this source or controls before the scorer's exclusive mkdir. No scoring is authorized here.

## Source validation

```bash
node --check design/ghosts/evidence/round7-trellis-source-003/control/observe-driver.cjs
node --test design/ghosts/evidence/round7-trellis-source-003/control/observe-driver.test.cjs
```

Eight focused source regressions cover schema/ALLTIDs/descendants, CPU/memory/swap/escape rejection, zombie detection, observer ordering/live brackets and absence of browser/app/metrics replacements. Fake filesystem fixtures do not run a workload or establish actual confinement acceptance. No build/browser/native/C/QA/scoring/dependency/claim/stage/commit was run. Parent owns the plan/Bead integration; this bounded assignment explicitly prohibited claims and shared appscript edits.
