# Review page: pick a song in the VR menu and play it

VR slice 6 (Beads `aerobeat-web-assembly-m5ix`, `m5ix.14`). On the Quest: Enter VR, open a playlist, hold the trigger on Play. It is one continuous scene and one VR session: the menu's bubbles sink into the sea, the sky, sea and glass shapes stay, and the song plays right there. Notes come from the front over the water, with the lane below them. You see "Loading song" while the playlist's first BeatSaver map downloads, then a T-pose prompt, a countdown, and the song. B pauses; B again on the pause panel (or the system button) leaves VR, and the menu comes back flat.

How the page is put together:

- `index.html` + `handoff.js`: the frutiger-aqua menu fills the screen. The built game (`<aero-game>`) is in the same document, full size behind the menu canvas, with `pointer-events: none`.
- One PlayCanvas application and one WebXR session. On Quest 2, ending the menu's session and requesting a second one for gameplay threw the player out of VR, so the game now plays inside the menu's scene:
  - the menu is built with the game's own PlayCanvas (`game.playcanvas`), so both share one engine copy;
  - `onPlay` (in VR) calls `menu.setHidden(true)` (targets sink away; rays, wrist markers, Exit VR control and bubble popping switch off) and `game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, item.playlist)`;
  - the renderer's hosted mode (`attachHosted`) builds the gameplay world under the menu's athlete rig, placed by the same VR calibration as standalone VR, and runs gameplay frames from the menu session's XR update. No second `requestSession`.
  - Playlist advance (`m5ix.20`): after each completed song the game ends the hosted run inside the session (`aerobeat-hosted-play-end {reason:"completed"}`) and the page calls `playInHostedVr` again for the next map. The gameplay world is parked and reused (no teardown, no new PlayCanvas application: `m5ix.19`), and the T-pose is kept.
  - Flat Play (no headset) plays in the same menu world too: `game.playInHosted(host, {maps:[map]}, {purpose})` draws gameplay in the menu's app and canvas from the menu camera, driven by the menu app's update.  It starts only once the imported song's library selection has settled and is playable (m5ix.24). This page uses Visual Test (`?flat=play` for webcam Play; the page ships no MediaPipe model).
  - `?maps=<id>,<id>` replaces the playlist's maps (short maps for the E2E).
  - When the session ends (Exit VR), the gameplay world is parked and `aerobeat-xr-change { presenting: false }` brings the menu back (`menu.setHidden(false)`).
- `lib/menu/`: copy of `src/menu` (runtime, hands, xr, content, themes, index) at `a5ec34e`.
- The theme and the menu contract come from `../theme-demo/frutiger-aqua/` (no copy). The page also fetches the theme's `theme.json` (its theme kit) and calls `game.setThemeKit(kit)` before any play, so notes, playfield and the VR floor join use the aqua colours (`m5ix.22`). Covers and playlists come from `../hand-ui/assets/`.
- `game/`: friend-game build of `832ecf6` (m5ix.22 theme gameplay colours + VR track ramp onto the floor, athlete score dev mode; renderer `445e1d1`, content `471902d`) with relative paths, minus `assets/mediapipe` (camera-free VR Play does not use it). Rebuild:

```sh
# from the repo root, with every linked @aerobeat/web-* repo clean (the build refuses otherwise)
repo="$PWD" wt=../aerobeat-web-assembly-handoff-build
git worktree add --detach "$wt" HEAD && ln -s "$repo/node_modules" "$wt/node_modules"
(cd "$wt" && npx vite build --config vite.friend-game.config.js --base ./ --outDir "$repo/.tmp/handoff-game-out" --emptyOutDir)
git worktree remove --force "$wt"
rsync -a --delete --exclude 'assets/mediapipe/' .tmp/handoff-game-out/ design/vr-menu-handoff/game/
sed -i 's#href="/favicon.ico"#href="./favicon.ico"#' design/vr-menu-handoff/game/index.html
# then update the two hashed file names (index-*.js, index-*.css) in index.html
```

End-to-end tests: `node scripts/e2e-vr-visual-test.mjs --local --journey=handoff` (see `design/REVIEW.md`) and `node scripts/e2e-hosted-scene.mjs` (VR playlist advance, flat hosted play).
