# Camera probe

`theme-camera-probe.mjs` checks a theme review copy with a real webcam path. It opens the exact page, clicks "Use camera" and lets the production CV service track a recorded athlete fed in as a fake webcam. It is the generic form of `aqua-360-camera-probe.mjs`, which stays as the Aqua probe.

```sh
node design/theme-demo/theme-camera-probe.mjs <page URL> <y4m> [outDir] [--seconds N]
node design/theme-demo/theme-camera-probe.mjs --check-args <page URL> <y4m> [outDir]   # parse only, no browser
```

- `page URL`: the exact page, for example `https://www.aerobeat-workouts.com/review/theme-demo/new-years/index.html`. The page must be a `--camera` review copy (it sets `window.__camera`).
- `y4m`: the fake webcam video (below).
- `outDir`: screenshots `camera-wrists.png`, `camera-hover.png`, `camera-selected.png`, `camera-end.png`. Default `./camera-probe-shots/<page folder>`.
- `--seconds`: sampling time after the CV starts, default 30.
- `PLAYWRIGHT=/path/to/playwright/index.js` overrides the fleet Playwright path.

It passes when poses arrive (at least one a second), both wrists are seen in at least 10 samples, the wrist markers travel over 150 px and sit within 2 px of the wrists the menu used, a two-wrist hold changes the menu screen with the mouse parked off the targets, and the page logs no errors. Nothing is injected: no `setWrists`, no fake CV results, no synthetic activation. The screen comes from `window.__screen`, or `window.__menu.screen.id` on pages that do not set it (the pilot review copies). Exit 0 pass, 1 fail, 2 bad arguments or a page that never became ready.

## The fake webcam

A recorded athlete from `aerobeat-input-camera-tracking`, shifted so that his raised wrists land together on a recommendation:

```sh
mkdir -p /tmp/wc
ffmpeg -i "<aerobeat-input-camera-tracking>/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4" \
  -vf "scale=640:360,fps=15,crop=608:240:32:0,pad=640:360:0:120:black" -pix_fmt yuv420p /tmp/wc/person-shifted.y4m
```

The hold lands where this athlete's wrists meet. That was checked on aqua-360; on another layout the hold may miss every target, which fails the last check without meaning the camera path is broken. Read `camera-hover.png` and the `screens:` line before calling it a product fault.
