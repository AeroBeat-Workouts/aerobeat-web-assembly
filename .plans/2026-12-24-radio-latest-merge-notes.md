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
