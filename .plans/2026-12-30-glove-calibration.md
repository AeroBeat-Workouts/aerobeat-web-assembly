# Glove rotation: return to play after calibration

P1 aerobeat-web-assembly-t0zke, discovered from ffqhu. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Dec 30, 10:06 PM ET. Diagnosis in progress, no glove failure confirmed. Existing tracker keys tuner-webcam and tuner-mouse remain historical, not new results.

**Next check:** Compare the knee reproduction with the hosted glove page. Coordinator confirmed standalone Mouse and Webcam only. VR/AR is an unapproved decision follow-up (2ddq9). Baseline: the Dec 29 hosted CLj7KNH7 baseline (fix/ii7yr-tuner at 6841ee17f) exposes Mouse and Webcam only. Game 3e6925d8d has knee-tuning but no glove-tuning entry. Do not add XR buttons without an explicit scope decision. Knee Lead owns knee and shared runtime fixes first. Glove Lead owns glove-specific tests and changes only. During Daily, offline and code work only.

1. Reproduce using the assigned browser window, silent fixture and genuine camera setup. Check framing without a T-pose, measured pose, cancel and camera refusal. Record what is visible and whether play and controls return. No external song access.
2. Compare with knee findings. Apply only a demonstrated glove-specific correction after the knee handoff. Protect Mouse, static note, rotation and seek. Run targeted tests and the actual built page.
3. Capture visible calibration and advancing playfield, request fresh review, then use the approved publisher and verify the hosted page. Document outcomes here and in the Bead. No direct publication.

## Initial trace

Derrick observed the knee playfield disappear after Webcam. Glove behavior is suspected, not observed. The prior glove run reached 7.68 seconds after a synthetic T-pose. In src/glove-tuning/main.js, chooseInput queues playWebcam; leaveHosted hides the field, calibrate reveals setup and waits while bodyCalibration.running. Only measured status with a profile returns true and triggers startFlat. A non-measured exit removes setup in finally without restarting play. A pending request or missing pose instead leaves setup active. Distinguish these by inspecting request outcome, status, visible controls and session state before making changes. No attempted fix yet.
