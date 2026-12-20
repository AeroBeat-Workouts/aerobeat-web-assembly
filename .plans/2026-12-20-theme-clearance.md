# Aero clearance and New Year's interactions

Approved changes delivered and verified on Latest Game. Owner pico/session-6d349cb9-597f-4f0c-8c7e-162b14e1dbec; maximum rounds: Maximum safe integer. 467 owns integration. Aero h2qm4 closed. New Year's 54632 remains open only for administration: Beads rejected the close because the default actor differed from the assignee. The result is recorded. Do not retry or override the refusal.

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

Reviewers 5febfcff and e5670732 inspected all 28 gameplay images, both rim views and 14 run records. No hill or plant intrusion, fixed mowing or rim regression. Handed Aero to 467 at 4:40 AM ET. After bb75 cleared integration, 467 confirmed publication.

## Latest Aero, Dec 20

Guest previewed both themes in Latest Game 37e7dd45+ with Aero 4d86725, New Year's b58d4c2 and UI e3f410e. For gameplay: served interactions, mocked auth. The first capture hit the black theme transition. The overlay was still enabled after 12 frames, so the runner now waits for the fade to finish. Both eyes then rendered. Game change bffdb2b9 downloads every song before starting. Blocking the second song (75ba) stopped the four-song workout. The browser fixture therefore lists only the approved cached 56fc song. This checks the theme, not full playlist downloads or authentication.

Cookie /home/derrick/aerobeat-review/themes/6d349cb9/served-* holds Guest and 28 gameplay images from 14 successful starts. Six used Game 37e7dd45+; 120–330° used 73d591f1+. Both used renderer ba7833b, Aero 4d86725 and New Year's b58d4c2. Every record showed Flow 360 playing, active audio past 1.5 seconds, both track meshes visible and facing and track heading within 0.00001° of the requested angle. Interrupted starts at 120° and 150° were set aside, not counted. This is a sample of starts, not continuous rotation, performance or physical headset testing.

Independent reviewers passed Guest and the approved white rim (2c4f4e3e, 10 images), gameplay through 90° including the waterfall (6237bdd9, 12 images), 120–210° (4699d02b, 8 images) and 240–330° (3f45975f, 8 images). Both eyes and all 14 records passed. Grass remains without fixed mowing. No hills or flowers crossed the lane. Distant gaps remain separate under o6jd4; check the renderer later. Spark C scratch was removed except the 15 MB chart cache and one-fetch marker in /tmp/ab6d/chart.

Decisions left for Derrick, not implemented: 5wfcs touch-to-scatter dandelion puffs instead of balloons; gcy1p music note and heart bursts with champagne, cyan, coral or violet; rj9ne beat and Fever ideas (Aero turbine glints and meadow wave, Winter lights and aurora, New Year quay lights and finale).

References: verification standard (Nov 30), theme kit and release plans (Dec 1), n8emn, h2qm4 and 54632. Owner session tracker keys: aero360, guest, stick, bursts, latest-aero, latest-ny. Use existing tests and candidate captures, not new golden pins.
