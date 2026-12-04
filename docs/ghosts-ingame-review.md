# Private in-game Ghost review

This build is only for `review/ghosts-ingame/`. It uses the existing real game,
normal world, controls, audio gesture and XR calibration. There is no account,
Premium override, alternate renderer or automatic Start.

The private build uses the existing `integration.html` shell (not the standalone
developer drawer). After seeding/import it starts `src/integration/app.js`, whose
normal `hideGameControls`, Round5 menu, theme switcher and hosted Play/XR own the
presentation. No extra hiding CSS or replacement menu is added. A review-only
content binding supplies Bad Hatter in all four existing playlist slots (the menu
contract requires exactly three recommendations). Its ordinary preview mode pills
select Flow/Boxing; ordinary Play uses the existing hosted world and controls.
The private resolver runs before Vite's default resolution. The actual build
checks that the integration app imported this single-song content binding.

## Build

From the assembly repository:

```sh
AEROBEAT_GHOST_BOXING_CAPTURE=design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz \
  npx vite build --config vite.ghosts-ingame.config.js
```

Output: `dist-ghosts-ingame/`, with `index.html` and relative assets. Publish the
contents into the private review folder only. Normal `npm run build` and the
normal HTML entry do not import the review bootstrap.

`AEROBEAT_GHOST_BOXING_CAPTURE` must name the genuine completed numeric Boxing
XR capture. `AEROBEAT_GHOST_FLOW_CAPTURE` optionally overrides the existing Flow
capture at `design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz`.
Neither capture is converted or relabelled. The runtime uses each recording's
original chart/setup identity and actual score in the existing local best store.
A different mode, input, chart or setup does not become compatible.

The entry subscribes to the real `aero-game-event` ready event before importing
`index.js`, which registers the component. `connectedCallback` publishes ready
after binding the graph, surfaces and leases; its initial library refresh starts
after that event. The bootstrap awaits ready, then explicitly awaits its own
library refresh before deciding whether a browser-side BeatSaver import is needed.
Both supplied captures' setup identities exactly match the fresh runtime default.
No preference reset or configuration override is needed or performed.

## Play on Quest

1. Open the private review page in a fresh browser profile, over HTTPS. Allow the
   ordinary import progress to finish. First load needs BeatSaver access; later
   visits reuse the downloaded library entry.
2. The selected song is Bad Hatter, BeatSaver `1dcf4`, pinned version
   `ebcf0c8780551bfe0feb96fbc255accad548798b`, Easy, about176seconds. The existing
   review hook keeps this chart fixed, so adaptive changes cannot leave the
   recorded ghost's chart behind.
3. The existing product initially opens Setup, not Home. Choose VR, then Enter
   VR. After XR activates, choose the same button now labelled Continue to reach
   Home. Open Bad Hatter, select Flow or Boxing on the preview mode pills, then
   Play and complete normal calibration. Personal best is already selected
   internally. Audio and XR still require your gesture.

   For the parent's existing runner: `window.__integration` appears after menu
   creation. Initial ready is `round5.route === "setup"` with a live `round5.kit`
   and `menu`; `contentShown` resolves the menu's single-song content. There is
   no Round5 feature flag. Native part keys are `setup-vr`, then `enter-vr`
   (Enter VR, then Continue after XR activation), `daily` on Home, and
   `mode-flow` / `mode-boxing`, `play` on the preview.
4. Stop and choose the other mode through the same controls to review both.
   These are XR ghosts; ordinary webcam play intentionally has no matching seed.

Keep the default game settings when comparing these recordings. An existing
profile with changed scoring/presentation settings can correctly show “No
matching personal best yet.” Do not change a capture's key to hide that mismatch.
The existing Clear control works normally; reloading this private review entry
seeds its two review recordings again. No other bests are cleared or downgraded.

## Focused checks

```sh
node --test test/ghosts-ingame-review.test.js test/ghost-playback.test.js test/ghost-session.test.js test/ghost-best-store.test.js
```

These are source checks, not Quest acceptance. The parent Lead owns real built
browser and Quest/IWER QA, screenshots and publication. In a browser failure,
inspect the game's existing error/status output and `game.lastError`; import,
storage and capture errors use the ordinary error path, with no added visible UI.
