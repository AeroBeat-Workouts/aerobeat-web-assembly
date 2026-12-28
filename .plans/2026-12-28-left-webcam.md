# Desktop Left webcam: start once and reach Boxing targets

In progress. Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275, assigned by bb75 at 7:56 AM ET Dec 28. P1 30xyy and 4hx67. Functional checks passed on combined Latest. Fresh reviewer 8e13342c-13a1-4bc3-b06f-8960f40620a0 confirmed placement and emulated VR scoring. Next: compare one full desktop and one full emulated VR frame at fixed time and input. Animated captures do not establish pixel identity. Derrick approved guard placement at 9:02 AM ET. bb75 authorized only the combined replay. Sent 81cf isolated Assembly 0d8fdfe50 and final renderer 4151e52 (mp25v → e7ixq.2 → guards), notified 35d5. Stop for bb75 if the replay changes product behavior or diff. After integration check Latest Left and Right guard scoring with only that arm and one matching shield, plus the paired control.

## Installed guard comparison, 1:48 PM ET

On Chip, Latest and stage 1d806670d both loaded CfBZcxfX. Left, Right and paired guards passed all 12 desktop and emulated VR runs without page errors. Only the selected controller(s) moved to the target. Each of the six VR runs scored Great on the first guard. The desktop camera held a T-pose, so it checks glove and shield placement, not hits. Two desktop captures recorded misses and four ended before judgment. No physical headset was used.

Evidence: ../guards-CfBZcxfX/{current,stage}-{left,right,both}-{flat,vr}-boxing*. The 27 matched frame pairs were not time-locked. At most 4.204% of pixels changed by more than 25/255 in any channel. The largest difference was the rotating Right shield at contact. Raw non-identical pixels ranged from 8.071% to 37.042%. See ../guard-diff28.py.

## Guard contact, 8:57 AM ET

On the same local build, IWER scored Great for Left alone, Right alone and both together. Moving only the selected controller gave one matching shield and hit label. Two controllers gave paired shields. All three scored 100 with no page errors. See ../guard-proof/B2MJ8HI5-hit-{left,right,both}-vr-boxing.json and matching -after.png. This supplements the earlier approach frames, not installed or physical headset proof.

## Preview checkpoint, 8:46 AM ET

4hx67.1: Assembly 0d8fdfe50, content 26a2ace, gameplay 873643b and renderer 4151e52. Local combined replay 50c54a8ff on bfaf48368 includes portrait defaults. Only that combined replay pins the new renderer. README now describes guard and hook behavior. The six guard-{left,right,pair}-{flat,vr} rows passed locally on B2MJ8HI5. See ../guard-proof for the six guard1 frames and matching reports. Tracker guard-installed remains open.

Fresh QA 98546213-766e-4561-9a27-55f0fc393ca3 (verified running, now finished) reviewed six captures and reran scoring, scene, projection and effects checks. GO for preview. Desktop held pose missed and IWER sampled no judgement. The validators, not the browser captures, show selected wrist hits, inactive misses and single-shield feedback. No preview defect. Left volume settings inside the wrist check to avoid unnecessary computation on rejected history. Next: after preview decision coordinate the combined renderer pin with 35d5 and 81cf, then check installed play.

1. 30xyy: Desktop Left webcam, fresh measured preshell T-pose, playlist launch should start without asking again. Observe every transition and preserve real loss recovery and explicit recalibration. Tracker left-start.
2. 4hx67: Derrick reported Expert Mixed I'm Here Flow correct, Boxing left-to-right hook placed on unreachable right lane. Clarified 7:58 AM ET: keep both lanes. Only correct impossible opposite-lane hooks for Left and mirrored Right. Preserve other strikes including jabs in either lane, Flow and two-handed play. Trace from variant to hit geometry with one-arm and generator owners. Tracker left-boxing.
3. Use silent test maps and synthetic camera, no external song downloads. Record evidence vs actual reported case. Diagnose before editing. Add narrow regression coverage, run real local flows, review independently, send for GO then verify installed. Document findings and affected contracts here and update relevant docs as needed. References: verification standard Nov 30, release process Dec 1, generated chart API Dec 12 decisions. No new UI or visual design.

## Debug checkpoint, 8:10 AM ET

30xyy: 79a68b6a traced the mismatch. Chip slot 2, Latest Bf3EcSNb, synthetic two-song Mix, Left measurement then Preview Left. In ../left-proof/Bf3EcSNb-a-left-mixed.json Play rejects restore at 18.51 s despite measured profile, same graph, camera and standing posture. Setup stored null workout separately from measured Left. Play changed only the workout to Left. The current guard rejects that change and requests fresh measurement. Held T-pose satisfied it, masking the visible wait. No tracking loss or camera switch observed. Retain unchanged-workout behavior and allow a newly selected single arm matching the measurement; confirm native restore on non-T-pose frame, incompatible cases and real local Play.

4hx67: e010d36b reproduced Left cell 6 and Right cell 5 opposite hooks in web-content 86808b6. Full-grid reassignment changes suffix only; both rendering and scoring consume retained cell. Prior turn-final correction covers only turns. Coordinator approved filtering opposite hooks after reassignment, not reflecting or collapsing lanes. Both eh6w4 contacts confirmed no conflict. At 8:08 AM ET Derrick added single-arm guards. Current transform unconditionally strips guards. 73d13bea tracing downstream judgement. Synthetic Mix run contained no hooks. Need real catalog chart counts for both hands vs each single hand; requested chart only from Backend3. No generator changes.

## Integration checkpoint, 8:27 AM ET

30xyy 8f5c57fc1 passed 168 tests and local Bv78cAEH restored the profile before countdown. 4hx67 cee60b588 pins content 30c38de5. Catalog 29be2 version 1.2.8 chart-only Expert Mixed: opposite hooks Left/Right fell from 20/32 to zero (knees on 12/21 to zero). Other punches remain on both sides. Flow and two-hand results match. Reviewers 3154abde and e2ec93f2 gave GO, as did bb75. 81cf will replay those two commits only. Installed verification remains open.

4hx67.1: content strips guards, judgement requires both wrists, projection forces both shields and effects emit paired feedback. Keep ordered cells and select only the active side for contact, shield and aftermath. Gameplay 873643b and renderer 4151e52 on 2dcd3a6 passed supplier checks. Coordinate the single renderer pin with 35d5. Test content, projection and effects; capture desktop and IWER Left, Right and pair (tracker guard-left, guard-right, guard-pair per platform). Fresh review and Derrick preview before any guard install. Document one-arm behavior.
