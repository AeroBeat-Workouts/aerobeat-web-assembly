// @ts-check
import { bootstrapGhostReview, waitForGhostReviewReady } from "./ghosts-ingame.js";

const game = document.querySelector("aero-game");
// Subscribe before registration upgrades the element: ready is emitted after the
// real graph/surfaces/leases are bound. Do not silently skip a slow connection.
const ready = waitForGhostReviewReady(game);
await import("../index.js");
await ready;
void bootstrapGhostReview(game, __AEROBEAT_GHOST_REVIEW_CAPTURES__).catch(error => game.handleError(error));
