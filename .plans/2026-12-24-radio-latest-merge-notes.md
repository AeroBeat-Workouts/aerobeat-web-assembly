# Radio (`radio/latest`): how to re-merge onto a new Latest

Bead `aerobeat-web-assembly-4cfzk.6.5`. Merge the served heads into `radio/latest` in assembly, web-ui, renderer and gameplay. web-api stays on its Radio head.

## Last re-merge (step 9, Dec 24)

Latest: assembly `2542a873`, web-ui `4fe638f1`, renderer `f8e3260a`, gameplay `8c5ce541` (already merged in `b3c32a1`).

## Conflicts and the rule for each

- `assembly scripts/release-fingerprint.js`: always conflicts. Take the Latest side, then re-pin web-renderer, web-gameplay, web-ui and web-api to the `radio/latest` commit and tree of each.
- `web-ui src/screens/menu/search-grid.js`: Latest repaints a tile only when `painted(record)` changes. Keep that, keep Radio's `place()` wrapper (off-air fade) and `peek`, and keep `r.station` in `painted()`.
- Any new fact a tile paints must be added to `painted()`, or the tile will not repaint.

## What repaints what

- Off air: `chartLabel` changes, so the tile repaints; the fade is set in `place()`.
- Station cover arrives: `artwork` changes, so that tile repaints.
- Pro lock: the For You and Radio Stations category rows repaint in `search.js`; the open grid is replaced by the Pro offer.
- Bookmark: grid tiles paint no bookmark mark. A change to the Bookmarks list rebuilds the grid. The bookmark icon is on Preview.

`web-ui scripts/validate-menu-kit-api.js` checks all four.

## Integration merge onto the sm00j bases (Dec 25, branch `radio/sm00j-integration`)

Bases: assembly `f4c6efed`, web-ui `766427e5`, renderer `987130fa`, gameplay `ab374f62`. These bases are not final.

- web-ui `search-grid.js`: take Latest's `page` option and batched build, keep Radio's `peek` and `place()` wrapper.
- web-ui `search.js`: keep `b.lock?.()` inside Latest's skip-when-hidden redraw; lock rows keep `paintOnShow`. `peek` is off on phones (one scrolling page).
- renderer and gameplay `package.json`: keep both sides' check scripts.
- renderer `gameplay-scene-model.js`: keep `livePreview` and `liveExcludedThroughMs` on the frame type.
- gameplay `session-coordinator.js`: keep Latest's reused snapshot records and Radio's `live` field.

## 35d5 Library batch 1

Radio lands first. Do not restack Radio onto web-ui `phone/7vab9-library`; 35d5 adapts afterwards.

## Recent and station runs

Station plays never list in Library Recent. A station run is marked `singleSong` (it keeps `songPending` and the Home week refresh), so both Latest paths need a station guard:

- `device-recent.js` `rememberRecent`: returns early when `playlist.station` is set.
- `library-v2.js` `recent()`: the `lastWorkout` song is added only when `!last.playlist.station`.

Any new Recent path on Latest needs the same guard. Tests: `test/integration-settings-v2.test.js`, the two `4cfzk.6.5` cases.
