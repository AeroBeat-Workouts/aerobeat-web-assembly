# Review page: pick a song in the VR menu and play it

VR slice 6 (Bead `aerobeat-web-assembly-m5ix`). On the Quest: Enter VR, open a playlist, hold the trigger on Play. You stay in VR the whole time. Gameplay fades in, shows "Loading song" while the playlist's first BeatSaver map downloads, then asks for a T-pose and plays.

How the page is put together:

- `index.html` + `handoff.js`: the helvetica-aqua menu fills the screen. The built game (`<aero-game>`) is in the same document, full size behind the menu canvas, with `pointer-events: none`. A WebXR session belongs to one WebGL context, so both must be in one document; an iframe would not work.
- `handoff.js` `onPlay`: in VR it calls `menu.xr.end({ restoreFlat: false })` and then `game.playInVr(item.playlist)`, both inside the WebXR select event (the user activation Quest needs to start the gameplay session). Flat Play only shows a note for now. When the game's VR session ends, the menu comes back in its flat view (`menu.xr.end()`). `<aero-game>` has no public "VR ended" event yet, so the page watches `game.xrPresentation`.
- `lib/menu/`: copy of `src/menu` (runtime, hands, xr, content, themes, index) at `5ef8c72`. It needs `onPlay` and `xr.end({ restoreFlat })`, which the older `theme-demo/helvetica-aqua/lib/menu` copy lacks.
- The theme, PlayCanvas and the menu contract come from `../theme-demo/helvetica-aqua/` (no copy). Covers and playlists come from `../hand-ui/assets/`.
- `game/`: friend-game build of `5ef8c72` (src as in `41447c2`) with relative paths, minus `assets/mediapipe` (camera-free VR Play does not use it). Rebuild:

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
