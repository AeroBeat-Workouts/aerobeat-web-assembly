# Home stability and saved choices

Assembly lhn2l · session-1916e207-b959-47b5-9d19-a0b68fb43901 · tracker idle, bookmark, theme.

1. Compare Guest webcam idle memory with 5ba9, who owns Avatar disposal. Diagnose from measurements. Verify on Spark-D for at least 20 minutes.
2. Reproduce the daily playlist bookmark with a synthetic signed-in account. Repair toggling and persistence without using real credentials.
3. Read the saved theme before rendering. Check first paint with and without a saved theme.
4. Update tests and documentation, review actual evidence and hand off verified changes to 467. Keep the urgent Mouse fix independent.

## December 18 checkpoint

The candidate on Assembly 0d0a1983 and UI eb0d6fc6 built and passed 168 host and theme checks. The synthetic signed-in test reproduced the disabled bookmark on 1e87c152. On the local candidate, saving and removing survived reload, and a second athlete did not see the first athlete’s bookmark. Storage is per browser and athlete. Saved Aero and default Aqua each appeared on the first and only menu canvas.

Latest Game 7e6b9bf2+ stayed on Guest Home for 21 minutes on Spark-D with a recorded webcam and software rendering. All 43 samples showed fresh tracking and no context loss. Renderer memory went from 518 to 507 MiB, peaking at 554 MiB. This does not explain the Pico crash. Avatar visits were not part of this run. Renderer owner 5ba9 is measuring that case separately.

Evidence on Pico: `/tmp/home-b1916/stability/{baseline1743,evidence,host3.log}` and `/tmp/home-b1916/soak1735/`. Fresh reviewer 3a1bf81d-8e11-412b-9f9e-c1454d421b24 verified running.

Separate test-only follow-up tuv0j: coder f3418499-fe88-4008-b36a-d1501ce04c03 verified running. Remove the obsolete second Continue checkpoint. Require real measurement, fresh tracking, calibration ID, saved profile and Home. Review and send separately after lhn2l.
