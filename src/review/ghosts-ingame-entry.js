// @ts-check
import { bootstrapGhostReview, waitForGhostReviewReady } from "./ghosts-ingame.js";

const game = document.querySelector("aero-game");
// Subscribe before registration upgrades the element: ready is emitted after the
// real graph/surfaces/leases are bound. Do not silently skip a slow connection.
const ready = waitForGhostReviewReady(game);
await import("../index.js");
await ready;
try {
  await bootstrapGhostReview(game, __AEROBEAT_GHOST_REVIEW_CAPTURES__);
  // Existing product shell owns the menu, world, hosted Play/XR and developer-control retirement.
  await import("../integration/app.js");
} catch (error) { game.handleError(error); }
