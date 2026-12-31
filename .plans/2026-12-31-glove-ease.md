# Webcam Boxing: apply the rotation settings Derrick tested

Bead `aerobeat-web-assembly-7jafd`. Owner: `pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275`. Derrick requested 200 ms Ease time in Latest Game on Dec 31 at 6:02 PM ET. Use the tuner export, not a new set of angles.

1. Start from Latest `52814d32b`. Compare the standalone tuner `CLu1vedw` and the game. The game has five poses. The tuner also has Idle, retraction and constrained turns. Confirm that boundary before changing behavior.
2. Apply the approved settings. Preserve Flow, scales, scoring, manual pause and XR controller handling. Check exported values and the turn at 100 and 200 ms. Document results here.
3. Publisher stages on exact current Latest. Check flat, emulated VR (IWER) and a silent synthetic webcam turn at 200 ms. Get fresh independent review of staged evidence. Keep the previous installed build for rollback. Publisher installs only after all pass, before 11:20 PM ET or after the next Daily. Confirm installed pin and result.

Baseline: config and identity pass. The glove test expects a direct frame argument but Latest submits displayFrame. The live-state test fails at line 86 on an unrelated aftermath assertion before changes. Worker 0131d60d-f201-43cc-ab9f-bdb72aa6b221 owns only the glove tracker regression check.
