# Always open input selection on load

Urgent · aerobeat-web-assembly-2ecsn · session-1916e207-b959-47b5-9d19-a0b68fb43901 · tracker mouse-refresh, mouse-latest.

Derrick requested recovery by refreshing. Remove the saved Mouse override at startup and its write. Keep saved calibration, account data and the current page’s Mouse browsing restrictions. Update the host test and README. Check a built Guest session on Spark-D with webcam calibration, Mouse, refresh, input selector and working webcam. Assembly cb7c1d51 with this patch and UI 2f7e3a59 passed all 133 host tests. Spark-D Guest passed measured webcam → reload → Mouse Home → reload → input selector → restored webcam Home, with fresh tracking and unchanged calibration. The early harness looked for setup video after Home had already restored tracking; use the native calibration state there instead. Evidence: /tmp/home-b1916/mouse/recover.log and 01–08 PNGs. Next: reviewed standalone handoff to 467 and repeat on Latest.
