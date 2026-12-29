# Make review tests reachable

Owner: session-1916e207-b959-47b5-9d19-a0b68fb43901 · assembly cg4q6.2 under cg4q6 · release process 2026-12-01.

Derrick requires every review build or test page to be linked from the real `/review/` index when it goes live. Start with the deployed index, preserve other reviews and follow the published links before reporting success. The legacy theme gallery in `design/index.html` is not the live index. Do not publish it over the hub.

1. Publish `design/quest3-preview/index.html` beside the existing game. Leave Latest, the preview game and version pointers alone.
2. Update `review/index.html` from `design/review-index.html` only after reconciling with the live object. This change added the Quest link and made the existing portrait card name camTune, HUD sizes and Moto.
3. Verify public navigation (tracker keys `review-quest`, `review-portrait`), then document the rule in Beads. Both directory and index aliases matched. All four Quest choices and all 15 distinct portrait page hrefs returned 200 without redirect. This tests HTTP delivery, not visuals or gameplay.

Fresh QA: dcde6ec1-0216-456a-9604-d8b1d89edc49 confirmed running to independently follow both public paths and inspect the labels and queries.
