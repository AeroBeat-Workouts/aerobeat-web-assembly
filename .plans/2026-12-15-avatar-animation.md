# Avatar animation

Derrick’s decision, December 15 at 4:18 PM ET: jab-v2 is the boxing animation base. VR replay preserves the player’s real hand timing. Premade poses supply a clean guard and contact. Webcam replay uses premade animation only. This is a design decision, not a runtime implementation.

## Animated jab proof · aerobeat-web-assembly-5jxpu

Derrick approved jab-v2. Proof on A first, then B only after review. At 120 BPM show two bars of forward/back idle, an orthodox jab, return to idle, a two-beat switch, two bars in southpaw, a right jab and recovery. Approved switch: shift left, step right forward, transfer weight, step left back. Pin the supporting shoe with inverse kinematics. Only turn a lifted shoe. Hips lead shoulders; keep guard up. Render matched front and three-quarter views at normal and quarter speed with a footwork caption. Check contact, review independently and deliver to Cookie and Explorer. Owner Pico session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4. Tracker keys proof-left, proof-switch, proof-right.

Build from design/ghosts/evidence/meshy-review-fixes-001. In Blender execute `tools/jab_proof.py` and call `run()` with an empty output directory, then `python3 tools/jab_video.py proof jab-proof-v1/jab-proof-v1.mp4`. Only authored poses drive the proof. The 12-second sequence runs at 60 fps and repeats at quarter speed. Switch at 0:06 and 0:36. The beat counter starts at zero. In 192 distinct poses the ankle target and planted sole errors stayed below .0001 scene units. No glove/helmet or glove/glove intersections; both camera views stayed in frame. All 3,600 video frames decoded. Fresh review of 43 samples passed. The fixed three-quarter camera nearly superimposes southpaw shoes, so judge that plant in the paired front view. Cookie and Explorer copies matched. Derrick approved the jab and switch at 4:40 PM ET.

## Idle decision and proof results

Derrick chose the original forward/back bob on December 15 at 5:03 PM ET. Use it as the standard idle for both avatars in orthodox and southpaw. The vertical bounce is comparison-only. Both existing jab proofs already use the chosen idle.

1. aerobeat-web-assembly-2zs6n: compare A orthodox idle with a knee-driven vertical bounce, both at 120 BPM, normal speed with paired front and three-quarter views. Fresh review passed 480 frames and all four bars. Shoe baselines stayed fixed; helmet travel was 8 versus 21 pixels vertically. Cookie and Explorer matched. Tracker: idle-compare.
2. aerobeat-web-assembly-0bhmu: B repeats the approved motion, retaining the original idle. Use `run('proof-b', style='female')` and `python3 tools/jab_video.py --avatar B proof-b jab-proof-b-v1/jab-proof-b-v1.mp4`. All 3,600 frames decoded. Fresh review of 44 samples confirmed both jabs, retreating opposite shoulder, guard returns and planted switch at both speeds. Use the front view to separate the southpaw shoes. Cookie and Explorer matched. Tracker: proof-b.

## Cross review · aerobeat-web-assembly-mzas1

Delivered `cross-v1/index.html` to Cookie and Explorer. All 66 files matched. Reduced hip rotation to correct a .00844-unit sole lift on A. Reopened all 20 static scenes: maximum sole gap .000004, ankle depth within .0001 of guard, no actions or tested intersections. Both shoulders and the rear wrist progressed as intended. All four base poses matched jab-v2. Fresh review passed all 60 views and gallery navigation. Use `cross_sheet()` then `python3 tools/jab_gallery.py --cross` to rebuild. Derrick approved the sheets at 5:06 PM ET.

## Cross animation and lead hook

1. aerobeat-web-assembly-tfs4y: animate both approved crosses on both avatars with original idle and approved switch. Match jab timing, paired views and speeds. Check geometry, get fresh review and deliver cross-proof-v1 to Cookie and Explorer. Tracker: cross-proof-a, cross-proof-b. Delivered matching copies. Use `cross=True` in `run()` and `--cross` when composing each video. Both decoded 3,600 frames. Checked all distinct poses for shoe placement and glove clearance. Sampled idle and switch frames matched the jab renders pixel for pixel. First review found touching header text. Shifted the caption and re-encoded both. Fresh review passed both speeds and contacts.
2. aerobeat-web-assembly-pgzc8: then pose the lead hook on both avatars in both stances. Repeat static gallery checks, review independently, deliver and stop before animation. Tracker: hook-a, hook-b. Delivered `lead-hook-v1/index.html`. Adjusted B’s hook depth to clear the guarding glove in southpaw follow-through. All 20 reopened scenes passed: no actions, matching base guards, contact elbow angles 93.9–96.4°, opposite shoulders retreating, sole gap at most .000003, and no tested intersections. Fresh review passed 60 views. All 66 gallery files matched on Cookie and Explorer. Rebuild with `hook_sheet()` and `python3 tools/jab_gallery.py --hook`.

Derrick approved both cross videos and B’s jab at 5:32 PM ET. He approved the lead hook sheet at 5:35 PM ET.

## Hook proofs

1. aerobeat-web-assembly-4odqe: animate the approved lead hook from both stances on A and B with the same bob, switch, views and speeds as the cross. Verify the poses, review independently and deliver lead-hook-proof-v1. Tracker: lead-proof-a, lead-proof-b. Delivered matching copies on Cookie and Explorer. Use `hook=True` in `run()` and `--hook` in the video composer. Both videos decoded 3,600 frames. All distinct poses passed shoe and glove checks. Sampled idle and switch frames matched the approved cross exactly. Fresh review passed 34 timestamps per avatar.
2. aerobeat-web-assembly-z2r91: then render the rear hook pose sheet for both stances and avatars. Check the static scenes and gallery, review independently and deliver. Stop before animation. Tracker: rear-hook-a, rear-hook-b. Delivered `rear-hook-v1/index.html`. All 66 files matched. Reopened all 20 scenes: approved guards, no actions or tested intersections, sole gaps at most .000004, lead shoulders retreating and contact elbow angles 95.4–98.4°. Fresh review passed all four sheets. Use front and three-quarter views to see the sweep clearly. Rebuild with `rear_hook_sheet()` and `python3 tools/jab_gallery.py --rear-hook`. Await Derrick’s approval before animation.

Pico session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4 on ghosts/helmet-fit. Approved static work only. Stop for Derrick’s review before any in-betweens.

1. Start from each jab-v2 guard. Drive the rear hand forward and rotate the opposite shoulder away. Keep orthodox and southpaw only on both A and B. Preserve prior art.
2. Render guard, windup, contact, follow and recovery in the same three views. Reopen scenes to check feet, rotations, clearance and absence of actions. Tracker keys cross-orthodox-a, cross-southpaw-a, cross-orthodox-b, cross-southpaw-b.
3. Document in the gallery, inspect the sheets, obtain fresh review, push the static art and deliver to Cookie and Explorer. No runtime or release changes.
