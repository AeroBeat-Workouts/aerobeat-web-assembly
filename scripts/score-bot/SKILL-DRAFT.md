---
name: aerobeat-score-bot
description: Use when an AeroBeat browser test (Playwright with IWER VR or fake webcam) must land a chosen score, letter grade or Fever result instead of 0%. Examples: testing Results grades, leaderboards, badges, Radio boards, or Fever awards.
---

# AeroBeat score bot

This is a test-only bot. It plays the real AeroBeat build in Playwright, hitting or missing each note on purpose so the song lands a chosen grade and Fever result. It changes no product code. The bot moves only emulated input, and the game's own judge decides every hit.

## Where
- Repo `aerobeat-web-assembly`, branch `test/score-bot` (base: Latest 2776dabd), folder `scripts/score-bot/`:
  - `plan.mjs`: `planOutcome(notes, target)` picks which judged targets to hit.
  - `vr-actor.mjs`: `installScoreBot`, `readScoreBot`, `stopScoreBot`. Writes IWER controller and headset poses only.
  - `webcam-actor.mjs`: `FAKE_VISION_BUNDLE`, `installWebcamPoseSource`, `installWebcamScoreBot`.
  - `run.mjs`: the proof driver (synthetic fixtures, full song to Results).
  - `README.md`: short reference.
- Unit test: `test/score-bot-plan.test.mjs` (`node --test`).

## Targets
`{ grade: 'S'|'A+'|'A'|'B'|'C'|'D'|'E' }` or `{ accuracy: 0..100 }`, plus optional `fever: 'kept'|'lost'`.
- The rules mirror the game. Accuracy = hits / (hits + misses). Bands: E <60, D <70, C <80, B <90, A <95, A+. S needs a perfect run.
- Fever is on while combo ≥ 8. It counts as kept when it is on for at least half the first-to-last note span.
- There is no F letter in the game. Use E.
- The plan aims at the middle of the band and spreads misses through the song. Fever kept: one long hit streak, then spread misses. Fever lost: misses spaced so combo never stays at 8 or more for long.

## How to call
VR (IWER page, after VR calibration, during the countdown):
```js
import { planOutcome } from './score-bot/plan.mjs';
import { installScoreBot, readScoreBot, stopScoreBot } from './score-bot/vr-actor.mjs';
await page.evaluate(installScoreBot, { target: { grade: 'B', fever: 'kept' }, planSource: planOutcome.toString() });
// ... wait for the results route ...
const stats = await page.evaluate(stopScoreBot); // plan + the game's real judgements (planned hit->hit etc.)
```
Webcam (flat). Set these up before `page.goto`, then install the bot after calibration:
```js
import { FAKE_VISION_BUNDLE, installWebcamPoseSource, installWebcamScoreBot } from './score-bot/webcam-actor.mjs';
await context.route('**/assets/mediapipe/vision_bundle.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE_VISION_BUNDLE }));
await page.addInitScript(installWebcamPoseSource); // holds a T-pose so the real calibration passes
// Chromium still needs --use-fake-device-for-media-stream with a Y4M camera file
await page.evaluate(installWebcamScoreBot, { target, planSource: planOutcome.toString() });
```
If your driver has a catch-all `context.route('**/*')`, have it call `route.fallback()` for `vision_bundle.js`.

## Proof (December 23, 2026)
Spider Dance fixture, Latest 2776dabd dist, IWER Quest 3, full song to the Results screen. The game's Results grade matched the target in 13/13 VR runs:
- S in Flow, Boxing and Mix.
- A in Flow, Boxing and Mix (about 92%).
- C with Fever kept (share 0.59–0.61) in all three modes.
- C with Fever lost (share 0) in all three modes.
- E (about 30%) in all three modes.

Webcam Boxing C with Fever kept also passed.

## Caveats
- Webcam Flow is not yet exact. A few two-hand chord notes still miss, so S lands A+ (about 97%). Use VR for exact S and A targets until this is fixed. Owner: Bead aerobeat-web-assembly-pqv52.
- Boxing Off refuses a package whose musical annotations are the Mix plan ("Boxing Off requires a constant Boxing plan"). The proof driver drops `musicalVariants` for Boxing.
- The bot never holds a level T-pose during play, because that pauses the game.
- On shared Sparks, run under the browser-slot rules. One full song takes about 2.5 minutes, plus about 30 s of setup.
