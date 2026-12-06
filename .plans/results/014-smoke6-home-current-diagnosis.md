# Private 0.1.4 smoke6 — Home recovered; test sampled twice

## Outcome and next check

Smoke6 is **FAIL and consumed**, not acceptance. The trusted Continue action worked. Home had genuine measured/current tracking128ms later. The driver then failed on a different sample during a brief tracking loss.

C4 approved the smallest test correction at03:51 ET on December6: wait for Home and genuine measured/current tracking together within the existing four seconds, then assert on that same returned sample. No extra wait, freshness relaxation, manufactured readiness or source-profile injection is allowed. Fresh7 uses the exact frozen6 application bytes, copied to its own output directory. Current native HUD/App source work belongs to future8 and is not included in7.

## Actual result

- Continue:31,609.700ms, trusted native canvas click, exact `camera-continue#42`, live/unblocked/enabled/alive, show1/want1, exact consumed ID.
- First recorded Home/current:31,737.800ms, measured/webcam, fresh/tracking true, genuine calibration ID and measured profile present. Delay from click:128.100ms.
- Seven recorded Home/current samples lie within4,000ms of the click. They do not require another T-pose: arms-level/qualified are false while current tracking is true.
- The failure status sample at32,203.700ms shows Home, live640×360 video, preserved measured profile, and a brief native tracking loss. It does not show another disabled Continue failure.
- Fifteen recorded Home samples have CV estimate durations372.800–532.300ms. The longest recorded native runtime duration there is448.900ms. This is substantially below smoke5's3,370ms estimate, but it is not a controlled performance benchmark or a Quest pass.
- Zero page errors and zero network violations. Reload, Search and Preview were not reached.
- The recorded `failedStage` remains `native input camera-continue`; that label is stale. The actual failed assertion is `Home has measured/current tracking`.

The actual driver first calls `await route('home')` and then obtains a second status for the freshness assertion (`.tmp/014-menu-smoke6-driver.mjs`,239–240). The four-second bound belongs to the route wait, not a combined route/current predicate. Earlier plan/README descriptions calling this a combined Home/current gate were inaccurate. Source7 must keep the same bound while eliminating that two-sample race.

## Original return completed before product reads

Native6 ran once03:25:40–03:27:50 ET. Local controller invocation `f87dfb98b58e49cc99c2363b09a19efd` exited1; remote invocation `da94f8a69cf343fd9bcf00a8ae49d657` stopped with143. No controller error was recorded.

Parent personally reviewed all255 original checks:19 local,192 remote,9 source comparisons,33 source4/5/6 hashes and2 frozen6 build hashes. Parent independently derived the full remote union from every actual lifecycle/admission/repin/boundary source:10 processes,59 threads and59 recorded owner pairs. It includes the READY owner/browser omitted from later snapshots and the late process. Both local HTTP thread records and all local process owners are covered. All24 lifecycle records match the actual metadata. All current source bytes and old4/5 return files match.

Four actual ports44146/45146/46146/38105 are absent across all TCP/TCP6 states. Units have MainPID0 and empty/absent cgroups. Control socket, recorded profiles and artifacts are absent. Initial254/255 failure is retained: only two closed owned Singleton nodes remained. Exact Parent-authorized no-follow removal deleted those two nodes and their same empty parent; the complete original255 checks were then repeated successfully.293 visible file descriptors were scanned;480 inaccessible process directories remain explicitly disclosed, not represented as inspected.

Full proof: `.tmp/014-menu-smoke6-independent-absence.json`. Product result: `.tmp/m14s6/product/014-smoke6-result.json`. Claim9d6 remains C4-owned and held. No retry, reconnect or rebuild of6 is authorized.

## Frozen affected application

- Entry `integration.html`:2,197B, SHA256 `8678a36b17d7e8691a27b534d6cbb0e20fd31db55854946ffd513bfa40e7046c`.
- Main `assets/integration-B0g53ytg.js`:4,282,716B, SHA256 `ed88e0a58b1f0dae21f38e04e5769a25df4b1c02938919d1ab621925de27c05f`.
- Source Home correction: unchanged or unused-cover updates36→0 paints; changed visible cover/account updates36→1; startup52→39.95 affected source checks and the actual1496-module build passed before6.

No source check, screenshot or artifact hash establishes physical, angular, golden or whole-workout acceptance. No paid generation, account test or public deployment was performed.
