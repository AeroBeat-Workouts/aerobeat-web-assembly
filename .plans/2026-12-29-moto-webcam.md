# Moto webcam gameplay fixes

Dec 29. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Derrick reported three failures on Latest CsbG4KRA. Start from assembly 31b8e2e68 and UI ebf2c91. Coordinate portrait work with 35d5. Use real gameplay, not a mockup. Next: locate the takeover and side countdown triggers and trace the webcam feed from setup through pause.

1. aerobeat-web-assembly-stofm: remove the obsolete tracking-lost screen and UI hiding when starting without an athlete. Keep the requested initial Webcam T-pose, touch and mouse behavior.
2. aerobeat-web-assembly-eq54l: identify the intermittent side countdown trigger and use only the existing gameplay sign for 3-2-1. Preserve timing.
3. aerobeat-web-assembly-zqttw: connect the live camera to in-game Calibrate. Match the flat pause menu size, including portrait wide field of view. Leave VR unchanged.
4. Update affected documentation and regression checks. After the private avatar clips, exercise each fix on Chip at 412×810 and desktop in a local Latest-game build with silent fixtures. Capture screenshots and functional results for tracker keys moto-loss, moto-sign and moto-feed. Get fresh review, then bb75 GO before 81cf installs. Verify installed behavior separately. No new permissions or release changes.

References: Dec 29 Moto reports via bb75, 35d5 portrait guidance, Dec 28 calibration flow plan and assembly verification standard. Keep 35d5’s pause, playing, portrait camera and webcam HUD edits separate.
