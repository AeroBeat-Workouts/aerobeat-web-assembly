# Opening the game with no internet

After one online visit, the game opens without a connection and reaches Home, which shows the workouts saved on the device.

- `offline-worker.js` (source: `src/offline-worker.js`, built into one file with the shared hash package) is a service worker. The page always comes from the site first. The stored copy is used only when the site gives no answer within 4 seconds, cannot be reached, or returns a server error.
- `offline-files.json` is written by the integration build (`scripts/offline-files.js`). It lists every built file with its hash, and which files each device needs. A new file is stored for everyone unless `ON_USE` in that script names it.
- The menu asks for storing 10 seconds after Home opens, and stops it when a workout starts (`src/integration/offline-open.js`).
- A release is stored as a complete set. Every listed file is checked against its hash. The old set stays in use until the new one is complete.
- The worker never handles the API, other sites, writes, `latest.json` or `status.json`.

## Publishing

Upload `offline-worker.js` and `offline-files.json` with the other root files, before `integration.html`, with `Cache-Control: no-cache`.

## Taking it back

- To a build that also has these two files: publish that build as usual.
- To an older build, or to turn the feature off: publish the build, and publish `src/offline-worker-remove.js` under the name `offline-worker.js`. On its next online open, each device deletes the stored game files and removes the worker. Workouts, covers and sign-in stay.

Do not simply delete `offline-worker.js` from the site: devices could keep the old worker.
