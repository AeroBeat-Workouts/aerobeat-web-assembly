# My Music visual candidates — not approved goldens

The actual published game journey passed **53/53** on Spark-a Chromium on **2026-12-02 at15:30 ET**. This replaces the earlier local-built34/34 baseline.

- Public client: **963ad1d**, `integration-DFFb80pa.js`. Paid, free-friend and fresh copyright-check pages each logged that exact loaded bundle.
- Live API: bsgen **d7a422a**, vendor-aws **b082d5d**, worker template **51**. Separate current-service API E2E passed34/34 at13:42.
- Runner: `scripts/e2e-my-music.mjs` at **a746531**, with `AEROBEAT_MUSIC_DMCA=1` and the public integration review URL. No local game server or Pico Chromium was used.
- Committed final run log: `design/integration-goldens/runs/public-963ad1d/my-music/e2e.log`; original project-local `.mm-logs/kit-published-final963-e2e.log`, native job217 exit0.
- Real captures: `../01-...png` through `../11-copyright-removed.png`. These show paid Songs, upload rights/form/progress/ready, actual owner gameplay, sharing, free Shared with me, actual free gameplay and the removed song.
- Playback was measured: owner audio **0.21→3.38s**, free friend **0.29→3.39s**, over3s, both with actual game state **playing**. Reaching calibration alone was not counted.
- Camera input was a held frame from the existing recorded athlete, through normal webcam/CV calibration. No game or pose state was injected. Scoring and physical tracking quality were not asserted.
- Both synthetic accounts and the paid library files were deleted after the run. The owned copyright notice was restored before deletion; audit records were preserved.

## Actual copyright journey

The fresh paid page retained **E2E Game Beat611** as a removed, non-clickable panel with **no Play** target. Learn more opened the real public document, HTTP200, with `Copyright notices and removals`, `How to send a counter-notice`, exactly one `#counter-notice` anchor and the published `Pending registration.` text.

Only the generated test SHA and its one uploader were in the notice plan; no curated playlist or day was affected. Before the global restoration run, the test refused unrelated due counter-notices. The returned restored list contained only its notice. Its retained row became missing (audio must be re-uploaded), then the test deleted its notice and accounts.

## Side-by-side for Derrick

`side-by-side-free.png`: **left = unapproved mockab58ab0**, **right = actual public963ad1d**.

`mock-free-ab58ab0.jpg` is byte-for-byte from `design/menu-layouts/shots/51-music-free-flat.jpg` at mock commit **ab58ab0**, originally1600×1000. The composite scales it to1280×800. The actual `../08-my-music-free.png` stays1280×720 and is padded below. Labels add40px above. This is human review, not a pixel comparison.

Coordinator ruling: Derrick has not approved My Music mockups as design truth. There is **no strict fidelity tier or pixel-parity verdict**. Required evidence is the functional journey, actual candidate captures and this disclosed comparison. Round3 was not silently substituted as the reference.

## Visible differences for design review

- The mock has a glass title plate, account tile and footer controls. The delivered My Music screen has a plain heading and the existing camera control instead.
- Real Back returns to Library, where My Music was opened; the mock returns Home.
- The real test has one shared playlist with a music-note icon. The mock has three illustrative playlists and colored cover art.
- Add/share use the existing flat-screen form overlays; the main My Music lists and tabs use the glass kit.
- Data, viewport, water animation and capture hosts differ. No numeric diff or token-parity claim is made.

## Runner correction

The first published attempt failed16/18 because its readiness check still required the old body `playing` class after hosted-flat integration changed that presentation flag to `hosted`. The recorded song had completed, with successful package/audio requests and no page errors. The runner now watches `hosted`, while retaining strict real game-playing and advancing-audio assertions. A first corrected run passed53/53, then the full journey was repeated against final963ad1d to avoid mixed publication evidence. No runtime change or rebuild was required.

Functional published verification and candidate delivery are complete. **Derrick's design approval remains open**; these are not approved production goldens.
