# My Music visual candidates — not approved goldens

The real glass-kit game journey passed **34/34** on Spark-a Chromium on 2026-12-02 at 13:24 ET. This is a **locally built game using the live API**, not a published-build acceptance result.

- Product source: `my-music-kit-hook` **7bf69b2** (the later 3beeed9 changes only published-URL runner support).
- Journey log: project-local `.mm-logs/kit-spark-rights-fix.log` (not committed).
- Real captures: the ten `../01-...png` through `../10-...png` files. They include paid Songs, upload rights/form/progress/ready, actual owner gameplay, sharing, free Shared with me and actual free gameplay.
- Playback was measured, not inferred from calibration: owner audio clock **0.21→3.35 s**, free friend **0.33→3.57 s**, both actual game state `playing`.
- Camera input was a held frame from the existing recorded athlete, passed through normal webcam/CV calibration. No game or pose state was injected. Scoring was not tested; the still-camera gameplay captures show the measured-wrist warning.

## Side-by-side for Derrick

`side-by-side-free.png`: **left = unapproved mock**, **right = actual game**.

The original mock image is retained as `mock-free-ab58ab0.jpg`, copied byte-for-byte from `design/menu-layouts/shots/51-music-free-flat.jpg` at mock commit **ab58ab0**. Its source viewport was 1600×1000. The real image is `../08-my-music-free.png`, captured at 1280×720. The composite scales the mock to 1280×800 and pads the real image below; it is for human review, not a pixel comparison.

Coordinator ruling on 2026-12-02: Derrick has not yet approved the My Music mockups as design truth. There is **no strict fidelity tier or pixel-parity verdict**. Required evidence for now is the functional journey, candidate captures and this side-by-side. Round 3 is not a silent design-reference update.

## Visible differences to review

- Mock uses a glass title plate, account tile and footer controls; this pre-consolidation game has a plain heading and existing camera control. Shared chrome is still being consolidated.
- Real Back returns to Library, where My Music was opened; the mock returns Home.
- Live data has one shared playlist, with a music-note icon. The mock has three illustrative playlists and colored cover art.
- Data, viewport, water animation and capture hosts differ. No numeric diff or token-parity claim is made.

Published review verification, final consolidated chrome, and Derrick's visual disposition remain pending.
