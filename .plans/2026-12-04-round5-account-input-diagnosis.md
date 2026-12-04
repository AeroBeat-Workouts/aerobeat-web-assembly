# Account capture stops because the recorded hands select Settings

## Exact observed failure

The first actual flat/free case ended17/18 FAIL in46seconds on built9d782df1, test2a6ecb2a. The failed assertion was `actual server free identity applied with completed setup; no implicit Play`. Its state was signedIn=true; server/auth/appliedTier=free; ageRequired=false; overlay=false; route=settings; mode=menu; run=false; session=idle. It expected Home. This is not evidence that credentials or free entitlement failed.

Returned evidence: `.tmp/013-account27-capture.log`; `.tmp/integration-e2e/local-20261204-114728/metrics.json`, `round5-account-free-flat-native.json`, and `failure-round5-account-capture.png`. Parent read them and viewed the actual1600×1000 failure image: Settings visibly displays FixtureFree/Free. No signed-free Home anchor or paid/VR case completed. The exact rightsAccepted predicate was not printed; do not separately claim it passed.

## Expected behavior

Keep real server identity/setup/entitlement checks, actual production camera/CV, native input and same-world lifetime intact. Remain on Home for the genuine free Home capture, and traverse native Preview/Options for the paid Fixed3 capture. No implicit Play, state mutation, mock identity, consent write or forced route is allowed.

## Execution path

1. Original24-line Pico adapter privately mints both existing fixture tokens, then starts only the first flat/free child. The child uses the existing memory-only `setApiToken` boundary.
2. Native Setup→Webcam→Allow camera reaches real production video/CV and native Continue→Home. Source `src/menu/webcam.js:102–108` continuously supplies the recorded camera wrists to native hands; mouse clicks remain a parallel path.
3. `scripts/e2e-integration.mjs:1514–1543` uses a real mouse click for Continue because tracking is active, then calls the normal mouse `rest`. `rest` moves the mouse, not the tracked camera wrists.
4. Actual native timeline has two hands hovering `strip-settings#0:17` at19.556s on Home. Later `strip-settings#0:37` arms at22.360s and is genuinely consumed at22.936s, changing route to Settings. Repeated native Settings consumption is retained in the trace. This precedes the failed Home assertion.
5. `applyAccount` awaits genuine auth/API work and `route('home')`. The static held recording keeps interacting while the driver waits. The final state still has genuine free identity but Settings, so the unchanged assertion correctly fails.

## Most likely root cause

The account-capture input recipe leaves a held recorded pose over the global Settings control during passive authentication/capture waits. Production CV/native dwell behaves as designed. Neutralizing only the mouse does not neutralize camera wrists. The trace proves the immediate causal transition; this is not a reason to change sign-in routing or relax the Home assertion.

## Alternatives

- Auth deliberately routes to Settings: contradicted by the explicit native Settings consumption and source `applyAthlete` preserving the current Round5 route for Home/Options. Its completed-rights branch does not route to Settings.
- Invalid or wrong-tier token: contradicted by actual signed-in/free server/auth/applied state and rendered account card. The whole completed-setup predicate is still not separately certified.
- Duplicate mouse click: native camera tracking selected the click branch for Continue; the later autonomous hand dwell/consume has a different target. No second driver Settings selection exists in the three recorded intended inputs.
- CPU startup admission: both proven all-thread checks passed70/70 on8–15. This failure is not attempt26's admission problem. Continuous post-context affinity was not measured; no performance claim follows.

## Why previous fixes did not address this

Earlier fixes protect genuine mouse/ray dwell identity and native520ms Resume; those worked in their scoped guest runs. They do not move real recorded camera wrists during long account waits. No account-recipe fix or product-code fix has been attempted for this new failure. Do not blindly retry or race the dwell with a faster screenshot.

## Unknowns

An existing genuine neutral recording, or a normal visible camera/input action that leaves hands clear during account captures, still needs selection. Legacy Stop camera exists but its DOM widgets are hidden by the Round5 controller; programmatically clicking the hidden button is not the proposed normal-user fix. No new UI/control is proposed. C4 was asked to approve an existing neutral real recording, or bounded real-video reframe, under a NEW Center-cleared recipe. C4 approved the genuine-neutral recording/reframe and standard SSH ControlPath07:03. Worker6ce subsequently prepared the real0.4–1.2s source trim/reframe in3.28; the owning plan now records exact selected bytes/recipe and parent media checks. No synthetic pose, default replacement or live workload was created. Actual production CV and Home retention remain unverified until the NEW07:25–07:45 reservation and assigned live claim.

## Minimal reproduction and distinguishing verification

Use the original retained held recording and original account-only flat/free journey: native Continue→Home, then genuine account application/passive wait. Observe native Settings dwell and route change without a driver Settings action. The returned run supplies that reproduction; do not rerun it merely to reconfirm.

For the corrected recipe, keep every identity/setup/entitlement/no-Play/native/error guard. The genuine build must remain on Home with real camera hands clear, then produce the actual signed-free Home screenshot and observations. Paid Fixed3 and real free downgrade remain required; source tests alone cannot certify them.

## Recommended smallest fix

Choose genuine neutral camera input for account-only captures if C4 clears it; preserve actual production CV and the existing fixture/account boundaries. Prefer an already-existing recording. Do not alter product auth/navigation, disable native dwell/tracking through state writes, invoke hidden controls, fabricate poses, change the canonical viewport/world or weaken assertions. Owner/Center readiness must name the selected recipe before another run.

## Separate observed cleanup failure

The exact owner unit auto-stopped at06:48:15 (exit0), but the cross-job PID identity guard refused tunnel termination with AssertionError. The exact managed tunnel job290 was then stopped at06:50:35 and collected as SIGTERM. The guard did not kill an unverified process. The precise cross-job PID mismatch is not yet independently established. Smallest operational alternative: an explicit unique standard SSH ControlPath and `ssh -O exit` for the same owned private tunnel, not a new transport or token destination. C4 has the proposal. No new cleanup implementation or extra proof framework has been added.

## Resource return before analysis

Owner289expected143/driver291exit1/tunnel290SIGTERM are collected. NEWSSH06:50:48.943657 verifies Node2466387/Chrome2466399/control-group/profile06pNjL absent and remote45875/5173 refused; local43931/5301 refused. C4 OWNERreleasedd1ad616574574b2baa1f183b10251566 at06:52:31.269630; native registry independently confirmed it06:54:42. Product-log analysis began06:54:59. No extra Center acknowledgement gate or retry. No resource/token remains.

## Debugging record

Problem: Genuine account captures cannot passively remain on Home.
Observed symptom: first flat/free17/18FAIL46s; genuine free identity rendered in Settings.
Root cause: recorded camera hands genuinely dwell on the Settings strip during account waits; mouse rest cannot move them.
Evidence: native arm22.360/consume22.936→Settings; real failurePNG/card; source webcam/driver/native chrome paths.
Failed approaches: none for this new defect; previous guest input repairs solve different boundaries.
Corrective action: select an approved genuine neutral input recipe; keep product and guards unchanged.
Verification test: real new-build free Home and paid Fixed3/free-downgrade in flat/IWER, original four serial cases under a NEW GO/claim.
Related files/components: scripts/e2e-integration.mjs; src/menu/webcam.js; src/integration/app.js; original24-line adapter; owning Round5 plan/Bead3.16.
Remaining uncertainty: selected neutral recording/action; exact rights predicate in failed case; exact cross-job PID mismatch; unattempted paid/VR cases.
