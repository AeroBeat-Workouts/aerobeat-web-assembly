# Restore Home weekly workout progress

Active · aerobeat-web-ui-4oux / aerobeat-web-assembly-p1zgo · owner session-1916e207-b959-47b5-9d19-a0b68fb43901 · Maximum safe integer goal rounds.

Decision: repair the game data path on fix/4oux-home-progress from menu-integration 7d85fec6. No redesign, account use or deployment. Next: test a completed catalog workout against the service contract, then verify refresh while Home is open. Coordinate overlapping #1555 with 467.

1. Traced repeat and source. Research child a005b25b-78e1-41b2-b7d9-e5a9e1942836 verified running then finished: search previous reports and designs. Quest playtest Dec 16, Assembly #1555, UI #205 and #228; #1856 implemented server read. Settings #409 / #288 cover saved goal and star. Do not invent Level/Points (#1556) or add unapproved Calories/Time (#277).
2. Repair activity and week refresh in src/integration and extend existing tests. Preserve Guest privacy, partial exclusion and current menu ownership.
3. Capture Guest desktop and phone on assigned Chip claim, independent review and copy to Cookie. Tracker keys workout and guest under owner above. Signed-in installed test remains separate.
4. Document behavior and gaps in README and tickets. Push topic only. Latest requires Derrick.

## Diagnosis
Problem: Derrick: “The home page left panel never changes. I've never seen it work.”
Observed symptom: prior installed recheck found all progress fields null. This is not evidence of a redraw defect.
Root cause: backToMenu → playlistFinished → activityBody sends no completionId or workout context. achievements.onActivity requires both before storing a day. recordActivity discards the response. Home reads the sign-in snapshot, not a fresh week.
Evidence: app.js:1123,2127; api-content.js:646,667; service 059ebf0 achievements.js:37–59 and handler.js:283–286. SDK 9d803d1 supplies local timezone. Guest data is deliberately excluded by home-v2.js.
Failed approaches: read-only week support alone cannot produce history. A redraw alone would reuse stale data. No evidence to infer a point formula.
Corrective action: identify full workouts consistently, refresh after acknowledgement without blocking Results or leaking across accounts.
Verification test: submit a full run via the real activity builder, check day counted once and reflected by Home; contrast partial and Guest. Exercise Guest build separately.
Related files/components: integration activity, auth, Home presenter, service achievements and web API.
Remaining uncertainty: deployed service and real signed-in acceptance; Guest captures cannot prove account updates. Local SDK pin confirmed timezone support.

## Dec 17 decision and progress
467 confirmed no competing work. The new regression failed on missing context and completionId; all six focused activity, Home, flat and XR producer tests now pass. Game Vite build succeeded. The broader suite exposed an outdated videoEnabled fixture (corrected), plus unrelated Mixed and Preview tests under review.

Coordinator approved opening the shared Weekly Goal editor from My Goal. Persist Guest choice on device and signed-in choice in account. Use real weekly completions only. Reuse UI92 shared screen unchanged. Service task aerobeat-web-assembly-z5xtk: coder d3423b8f-be32-4c7e-bd54-cf8b71152d51 verified running to add account preference and HTTP tests. Next: wire game host and prove Guest change and reopen on both sizes; tracker adds account and editor checks.
