# Play the in-game Ghost review

Open **https://www.aerobeat-workouts.com/review/ghosts/** and choose **Play in-game ghost review**. The existing design board remains on that page.

## On Quest

1. Let the ordinary song import finish. First load needs BeatSaver access.
2. Choose **VR → Enter VR → Continue** to reach the normal Home menu.
3. Open **Bad Hatter**, choose **Flow** or **Boxing**, then **Play**.
4. Complete the normal calibration. Play alongside the recorded cyan mannequin.
5. Return through the ordinary menu and choose the other mode.

The song is Easy, about176seconds. Keep the default game settings and use a fresh profile if an existing profile has changed them. No sign-in, Premium override or automatic Start is added. Webcam play intentionally has no matching XR seed.

## What was verified

The corrected normal-game build passed actual Flow and Boxing on the assigned Spark, both before publication and from the real HTTPS page:14 gameplay checks, zero errors per run. The existing-page link was visibly checked and actually clicked. The normal Aqua world, mode equipment, moving ghost and frozen manual pause were captured. All four required technical acceptance rows pass.

This is software-emulated functional proof, **not a physical Quest or hardware-performance result**. Derrick's Quest review remains open in `aerobeat-web-assembly-kx9vq`. In particular, judge the thin cyan rim against the bright water and any foreground-note overlap. No production-root promotion is implied.

## Implementation and rebuild

The review-only entry seeds the existing best-recording store, imports the real song through the normal browser path, then loads the existing `integration.html` / `src/integration/app.js` shell. That shell owns Setup, menu, theme and hosted Play/XR. No replacement menu, hiding CSS, alternate renderer, auth bypass or calibration bypass is added. The one-song catalog occupies the existing daily/three recommendation slots; the normal build is unaffected.

From the assembly repository:

```sh
AEROBEAT_GHOST_BOXING_CAPTURE=design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz \
  npx vite build --config vite.ghosts-ingame.config.js
```

Output is `dist-ghosts-ingame/` with relative assets. The private resolver runs before Vite's default resolver, and the build checks the ACTUAL normal-app import graph contains the single-song binding. Do not overwrite the frozen review without a new approved handoff.

Published product source is `a1107ed548e56f6c217166227b1f8845f071f563`. Only `review/ghosts-ingame/` and one link on `review/ghosts/` were published. Existing landing content, public game root and other reviews were preserved. No master audio is hosted.

## Recording compatibility

- Bad Hatter: BeatSaver `1dcf4`, version `ebcf0c8780551bfe0feb96fbc255accad548798b`, Easy. The existing review hook keeps this chart fixed.
- Flow: genuine complete XR score99750; default capture `design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz`.
- Boxing: genuine complete XR score141600,193judgements/2919frames; capture shown in the build command.

Captures retain original chart/setup identity and actual score. A different mode/input/chart/setup correctly has no matching best; do not rewrite its key to hide that mismatch. Reloading this private entry seeds the two review recordings through the ordinary store without clearing/downgrading other bests. The normal Clear control remains available.

The entry subscribes to the actual component-ready event before importing `index.js`, then awaits its own library refresh. It does not assume Home: a fresh normal host starts at Setup. The QA driver uses existing native keys `setup-vr`, `enter-vr` twice, `daily`, `mode-flow`/`mode-boxing`, `play`, through actual mouse/controller input. It never changes routes or input guards directly.

## Focused checks and evidence

```sh
node --test test/ghosts-ingame-review.test.js test/ghost-playback.test.js test/ghost-session.test.js test/ghost-best-store.test.js
```

Source result:31passed, one browser-only IndexedDB skip. Final build:1447modules. Actual private Spark reports: `design/ghosts/evidence/ingame-review-hosted-spark/`; actual public entry/game reports: `design/ghosts/evidence/ingame-review-installed/`. Freeform reference/actual/diff/metrics/parity/residual packet: `.ui-fidelity/evidence/ghosts-ingame-a1107ed5/`.

Old `ingame-review-spark/` proves the first build's functional XR but also its rejected standalone developer-host presentation. It was not published. Failed initial catalog/readiness checks are preserved separately; the corrected actual compiled binding and ordinary Setup flow passed. Source checks and hashes alone were never treated as installed acceptance.
