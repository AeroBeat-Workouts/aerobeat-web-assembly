# Review page: pick a song in the VR menu and play it

VR slice 6 (Beads `aerobeat-web-assembly-m5ix`, `m5ix.14`). On the Quest: Enter VR, open a playlist, hold the trigger on Play. It is one continuous scene and one VR session: the menu's bubbles sink into the sea, the sky, sea and glass shapes stay, and the song plays right there. Notes come from the front over the water, with the lane below them. You see "Loading song" while the playlist's first BeatSaver map downloads, then a T-pose prompt, a countdown, and the song. B pauses; B again on the pause panel (or the system button) leaves VR, and the menu comes back flat.

How the page is put together:

- `index.html` + `handoff.js`: the helvetica-aqua menu fills the screen. The built game (`<aero-game>`) is in the same document, full size behind the menu canvas, with `pointer-events: none`.
- One PlayCanvas application and one WebXR session. On Quest 2, ending the menu's session and requesting a second one for gameplay threw the player out of VR, so the game now plays inside the menu's scene:
  - the menu is built with the game's own PlayCanvas (`game.playcanvas`), so both share one engine copy;
  - `onPlay` (in VR) calls `menu.setHidden(true)` (targets sink away; rays, wrist markers, Exit VR control and bubble popping switch off) and `game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, item.playlist)`;
  - the renderer's hosted mode (`attachHosted`) builds the gameplay world under the menu's athlete rig, placed by the same VR calibration as standalone VR, and runs gameplay frames from the menu session's XR update. No second `requestSession`.
  - When that session ends, the game goes back to its own canvas and `aerobeat-xr-change { presenting: false }` brings the menu back (`menu.setHidden(false)`).
- `lib/menu/`: copy of `src/menu` (runtime, hands, xr, content, themes, index) at `a5ec34e`.
- The theme and the menu contract come from `../theme-demo/helvetica-aqua/` (no copy). Covers and playlists come from `../hand-ui/assets/`.
- `game/`: friend-game build of `a5ec34e` with relative paths, minus `assets/mediapipe` (camera-free VR Play does not use it). Rebuild:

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

End-to-end test: `node scripts/e2e-vr-visual-test.mjs --local --journey=handoff` (see `design/REVIEW.md`).
