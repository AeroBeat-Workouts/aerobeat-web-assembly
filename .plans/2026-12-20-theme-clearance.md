# Aero clearance and New Year's interactions

In progress. Owner pico/session-6d349cb9-597f-4f0c-8c7e-162b14e1dbec; maximum rounds: Maximum safe integer. Continue the approved theme kit under h2qm4 and 54632. Next: verify Aero on Latest Game once 467 integrates the reviewed pin. Spark C shared with bb75, software rendering only. 467 owns Latest integration after approval.

1. Claimed both Beads. Retain the approved n8emn rim. Proposed dandelion puffs, beat/Fever effects and extra shapes/colors via bb75; wait for Derrick before adding them.
2. h2qm4: remove fixed grass lanes, move flowers and waterfall hills clear. Check production geometry and IWER rotations, including off-axis starts.
3. 54632: attach sparkler to grip, place sparks at tip and trace existing glove and saber icons for trigger bursts. Research child 2d6cf6c6-f362-4598-9049-850182bee33d verified running: locate existing icon sources only.
4. Update affected theme READMEs. Run real Guest and IWER flows remotely, budget checks and independent screenshot review before handing passing topic commits to 467. Verify served flows before closing. No headset or publishing authority.

## Diagnosis (h2qm4)
Problem: off-axis 360 starts. Observed symptom: Derrick reports “The play fields In 360 can appear at different rotations then what the mowed grass expects.” Root cause: the ground shader rounds polar angles to 30° while index.js supplies only twelve fixed corridors to plant placement. A heading between those corridors crosses the untouched wedges. Prior corridor checks assume a fixed start, not arbitrary yaw. No previous fix tried here. A different yaw origin explains the offset but adjusting a single origin cannot cover every heading. Reproduce at a 15° offset and compare with zero. Verify a full circular sweep against the track's outside corner and real IWER views before acceptance. Corrective action: remove the stripe mix from shaders.js and use radial clearance in grass-depth/plant-placement.js. Remaining uncertainty: check the actual waterfall foot against the rendered track before adjusting geometry. Keep the ground, flower counts and wind clearance.

Research result: the existing preview wrapper uses paintTransitionSign at phase 1. Both mode paths are available from web-ui/transition-signs. No new artwork needed.

## Dec 20 checkpoint

Aero 4d867254 moved the waterfall and its inlet, kept the approved platform and cleared a circle around the 43.2 m track. The closest waterfall triangle is now 47.49 m away. Clock and cliff checks pass. New Year's b58d4c2 uses the grip and a 36 cm wire; trigger launches use the two sampled icons. Kit and theme checks pass. Both READMEs updated. Game topic/6d-interactions 2c6f0d78 pins both. The Spark C build passed, as did all 86 menu verb and XR tests.

Worker 42329fe4-65e3-4122-95a2-1aeb3c310c9c prepared the IWER navigation. Spark C /tmp/ab6d/guest4 captures show both locked Guest previews, then Home in Aqua, not the Aero rim. Stereo mode is required for the right eye. None of the 19 daily playlists listed a theme. Backend2 confirmed previously verified synthetic Pro fields. Local replay uses only synthetic values and blocks writes; no login or signed installed proof. No credential on Spark. Aero now shows the white rim in sweep2/0-paid-rim-left.png. Guest remains on Aqua. An unauthenticated daily Flow 360 request correctly returned 403. Do not resubmit it. Replay only the matched response and metadata/package. Release the shared browser lock between starts.

New Year's: independent reviewer 91985d13-9129-4072-87d6-93c9e9a01c42 inspected 12 stereo pairs and both run records. The 36 cm stick followed the grip, kept sparks at its tip and disappeared on release, leaving only the fading trail. Three glove bursts and one crossed-saber burst showed white, champagne and gold. No visual blocker. Guest preview navigation passed; no claim of testing lock enforcement. Cookie holds guest4 and ny5 under /home/derrick/aerobeat-review/themes/6d349cb9. Handed 54632 to 467, withholding the Aero pin until the gameplay sweep passes.

## Served check, Dec 20

Latest Game b9178733+ has New Year's b58d4c2 but still Aero 02382ef. Guest saw both locked previews. Served interactions, mocked auth: a 36 cm sparkler followed the grip, emitted at its tip and disappeared on release. Five glove bursts and one crossed-saber burst showed four colors. Reviewer fd35e274 checked 22 stereo images, with no visual mismatch. One background package request was aborted without affecting the interaction. Cookie holds latest-guest and latest-ny beside the local captures. No login or physical headset claim. Latest UI demo stayed on Aqua after both theme selections; this demo did not prove either interaction.

Backend2 supplied the approved 56fc chart and metadata. Its package matched the supplied SHA256. The public audio loaded once. Reuse the cached response only. No further Pro calls.

## Aero gameplay, Dec 20

Local build 0afc8c7+ (before the Game commit), Aero 4d86725 and New Year's b58d4c2: all 14 stereo starts passed on Spark C. The twelve clock headings, 15° and the waterfall at 79.823° each had active audio and both track meshes visible in Flow 360. At 150° the first sample caught a playback transition at 1.2 seconds. Waiting past 1.5 seconds before checking again passed with the original assertions. Cookie holds all view-* folders beside the New Year's evidence. Separate renderer follow-up o6jd4 records small gaps in the distant translucent lane; no change to the renderer in this work.

Reviewers 5febfcff and e5670732 inspected all 28 gameplay images, both rim views and 14 run records. No hill or plant intrusion, fixed mowing or rim regression. Handed Aero to 467 at 4:40 AM ET. At 4:42 AM ET, 467 confirmed that bb75 must clear integration first. Latest still served 02382ef. The cached audio and replay scripts are ready.

After bb75 clears integration and 467 confirms the new pin, run /tmp/ab6d/latest-sweep.sh guest 0 15 waterfall 30 60 90 120 150 180 210 240 270 300 330 on Spark C. Check served-* records and get fresh independent stereo review.

References: verification standard (Nov 30), theme kit and release plans (Dec 1), n8emn, h2qm4 and 54632. Tracker keys at adoption (no captures yet): aero360, guest, stick, bursts, latest-aero, latest-ny. Use existing tests and candidate captures, not new golden pins.
