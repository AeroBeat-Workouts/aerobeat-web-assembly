# Pinned Boxing height review

This review-only page binds BeatSaver map `304ea`, version `cdc4954fd328c760e246da7d43e26a6a22157978`, Standard Expert, to camera-free VR Play. Adaptive difficulty is disabled through the existing fixed-chart review hook. This is a chosen reproducible fixture, not a reconstruction of Derrick's earlier unknown difficulty. Production gains no difficulty selector.

## Candidate and actual verification

The frozen `game/` is the clean friend-game build of source `be503d4`, entry `game/assets/index-CwBl0KWr.js`. All fourteen sibling dependencies were at their pinned commits; no provenance guard was bypassed. Build command: `npx vite build --config vite.friend-game.config.js --base=./ --outDir .tmp/height-review-built`. The game runs directly in the document because public CSP forbids an iframe.

The existing pinned journey passed **8/8** on this actual composed build through software Chromium on Spark-c (CPU4–7). It imported the real chart, used the visible Prepare/Play buttons, calibrated, and reached `boxing_collider_vr_v1` with no webcam or adaptation. At eye1.60m, shoulders were1.398291m and judged/rendered contact heights both1.314530m. At317ms before a punch, drawn height already matched judged height and bounce was0. The test saved straight offset+1 through the real production control, reloaded, and verified storage remained unchanged while all five effective review offsets were0. No page errors occurred.

Evidence with the owning Lead: `.tmp-pinned-spark-final-approach.log` and `.tmp/vr-e2e/local-fixed/pinned-boxing-playing.png`. Earlier failed observer attempts are retained: wall-time sampling arrived after the beat; a second sample caught the separate authored sky prelude too early. The final check samples the actual song/render clock during final approach, without time warping or changing a golden threshold.

The coder's exact built Boxing journey passed31/31, including real punches and pre-beat draw/judge alignment. Flow passed33/33; geometry/config tests passed25/25. These are browser/source checks, not a physical Quest comfort verdict or established ShadowBoxr height parity.

## Behavior

VR Boxing's shared judge/render anchor is about8–9cm lower, at the upper chest. Its final-approach bounce is disabled through the existing renderer configuration seam. The separate authored sky prelude is unchanged. Flow, webcam, flat Test and authored presentation settings are preserved.

Production family-offset controls remain live. **Only this wrapper** pins all five effective Boxing height offsets to0 through its element's shared tuning method. It never writes localStorage or changes the production control. The page visibly says: “Boxing height offsets ignored for this test (set to 0)”.

Run the existing journey against the served page: `node scripts/e2e-vr-visual-test.mjs <served-boxing-height-test-URL> --journey=pinned-boxing`. Remote Spark mode uses `--browser-ws=<owned-Playwright-server>`; a reverse-forwarded local static check also uses `--local --local-port=<owned-port>`. This destination-specific journey is excluded from generic `all`. Final acceptance needs Derrick's Quest playtest.

Publish only this folder and the Integration Lead's single index card through the designated publisher; never the broad review sync. Beads: `aerobeat-web-assembly-biqx`, `aerobeat-web-assembly-9be4`, `aerobeat-web-assembly-m5ix.26`.
