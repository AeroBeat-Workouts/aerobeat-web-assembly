# Score bot (test-only)

Gets a chosen Results grade and Fever outcome in Playwright runs on the real game build. It changes no product code.

The bot reads every judged target of the running song from `window.__integration`. It picks which targets to hit (`plan.mjs`), then moves only the emulated input to hit or miss each one. The game's own judge scores every hit, and the bot reports those real judgements.

- `plan.mjs`: `planOutcome(notes, { grade | accuracy, fever: 'kept' | 'lost' })`. Grade bands follow web-ui `workout-grade.js`: E <60, D, C, B, A, A+ ≥95, and S means a perfect run. Fever is on while combo ≥ 8. It counts as kept when it is on for at least half the note span. Misses are spread through the song. The plan aims at the middle of the band.
- `vr-actor.mjs`: `installScoreBot({ target, planSource })` runs in the page. It writes IWER controller and headset poses only. Flow uses directional saber cuts. Boxing uses punches above 3 WU/s, plus guards. The headset dodges walls and handles weave and squat checkpoints. Use `readScoreBot` and `stopScoreBot` to read or stop it.
- `webcam-actor.mjs`: the test serves `FAKE_VISION_BUNDLE` for `assets/mediapipe/vision_bundle.js`. `installWebcamPoseSource` then holds a T-pose so the real calibration passes. After calibration, `installWebcamScoreBot` drives wrist and nose landmarks through the real CV service, grid and judge.
- `run.mjs`: the proof driver. It uses synthetic fixtures and plays to Results. Usage: `node run.mjs <dist> <out> <flow|boxing|mixed> <grade> [kept|lost]`. Set `INPUT=webcam` for camera input.

Usage from another driver:
```js
import { planOutcome } from './score-bot/plan.mjs';
import { installScoreBot } from './score-bot/vr-actor.mjs';
await page.evaluate(installScoreBot, { target: { grade: 'B', fever: 'kept' }, planSource: planOutcome.toString() });
```
Install it after calibration, during the countdown.
