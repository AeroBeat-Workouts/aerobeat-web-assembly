# Knee strike: concepts before models or playable review

Status: **approved concept work in progress; no new 3D or playable build.**
Owner: C19, reporting to C4 `session-43415b9f-d800-4133-977e-393b093a76a8`.
Bead: `aerobeat-web-assembly-cj4yw.12`.
Repo: `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3`.
Goal: existing same-session goal, maximum safe integer round cap.

## Decision and next check

Derrick rejected the playable knee review on December4 at14:09 ET. The delivered cue reused guard shields and a synthetic chart over retained audio. An IWER-controlled hit did not establish a human-playable, music-integrated experience. The review-index Play button has been removed by publisher6364; the folder is retained. Publisher reports HTTP200, nine unchanged remaining cards, index SHA `5e48ed6cc347fbbbfab6caf56d34b5bb136dec4e0b334aaed780305f5852a677` and narrow invalidation completed; final proof commit pending.

C4 relayed Derrick's clarified brief at14:20: propose **three NEW visual components**, with **2–3 options each**:
1. Overhead grabber cue.
2. Knee-strike beat/target. The October hover-shell is a reference, not the answer.
3. Trail linking the overhead cue and the target.

Show the three together at a declared physical scale in both VR and webcam framing. Deliver a concept-only page and an index button. **No 3D build until Derrick approves these concepts.**

Next acceptance check: inspect the actual concept page with all nine options and both composed framings; hand it to the sole publisher for the approved folder/index action, then obtain Derrick's concept decision. The page must visibly say these are 2D concept illustrations, not engine screenshots, 3D models, tracking or scoring proof.

## Current checkpoint — December4,14:43 ET

All nine NEW options and both composed views are implemented as a static HTML/CSS/JS/SVG page in `review/knee-strike-design/` (14 files; no game or model build). Both art workers completed their exact files; parent integrated their work and inspected actual rendered grabber/target/trail and composed desktop/mobile images.

C4 explicitly approved one bounded Pico static-page run. Actual job `bash-49` passed, user unit `aerobeat-c19-concept-qa-r1.service`,33.112s/353.6MiB/swap0. The real browser loaded all nine images and both compositions, exercised all nine native radio choices in both views, checked unique IDs and390×844 no horizontal overflow, and reported0 console/page errors and0 failed requests. Actual1280×960/390×844 PNGs and result are in `.tmp/knee-concept-qa-r1/`; reproducible one-off runner `.tmp/qa-knee-concepts.mjs`. These are local-built static-page checks, NOT a CI fidelity pass, installed proof, human look approval, 3D or gameplay. No approved new goldens exist yet.

Browser/server are CLOSED: fresh systemctl reports inactive/dead,MainPID0,empty cgroup,ExecMainStatus0; localhost44317 independently refuses connection(errno111). Job49 output collected exit0. No browser/context/server/claim remains.

Withdrawal final proof is now pushed `4c526f28b45c43be9f5f86514c63a5bc9f4a587c`; Beadyxzcj closed. Private handoff/implementation plan explicitly state rejected human review and no-new-playable gate. Served35 header now states aborted/precontext/claim released, NOT RUN.

Native tracker revision583814 now includes the six explicit new required rows: `knee-concept-grabber`, `knee-concept-new-target`, `knee-concept-trail`, `knee-concept-composition`, `knee-model-turntable-scene-proof`, `knee-human-real-song`. First five await the required human/model proof; the last records actual failed human review. Earlier required rows/evidence were retained. Native calculated current3/19; ever-proven6/19. Denominator increased only for Derrick's new explicit scope, not to inflate completion. No new installed/golden PASS is claimed.

Next: commit/push completed page and corrected own plans; give solepublisher6364 the14-file folder plus approved index label. Wait for actual HTTP/MIME/index proof, then report the concept page to C4 for Derrick's choice. Keep all visual/model/playable gates intact.

## Execution

- [in progress] Produce three grabber and three NEW target concept drawings. Ordinary worker4f31 owns `review/knee-strike-design/assets/grabber-{1,2,3}.svg` and `target-{1,2,3}.svg` only. Bright white, cyan/blue/green glass art direction; no guard-shield substitutions, humans or animals. Parent owns integration.
- [in progress] Produce three trail drawings and two scene scale studies. Worker2686 owns `trail-{1,2,3}.svg`, `scene-vr.svg`, `scene-webcam.svg` only. Projection and dimensions are explicit concept assumptions, not comfort/engine acceptance.
- [in progress] Parent builds the static HTML/CSS/JS review page, integrates all options into composed views, records the prior-art distinction and documents exact limitations.
- [pending] Validate SVG/XML and script syntax, then inspect an actual rendered page at desktop and phone framing using the existing project browser path under an appropriate Coordinator assignment. No IWER/VR session or game build is needed for this static page. Keep one browser on Pico.
- [pending] Give ready static folder and expected index label to publisher6364. Intended folder `/review/knee-strike-design/`, label **View knee-strike design concepts**. Public root, other reviews and the withdrawn playable folder remain untouched. C4's relayed request explicitly authorizes the concept page/index button; publisher retains all publication authority.
- [pending] Record Derrick's choice/revision or requested changes. Do not mark visual approval from source checks, a screenshot or publisher HTTP success.
- [pending] Documentation: correct current status in the implementation plan/private handoff, preserve historical tests and artifacts, update Beads/tracker, commit explicit owned files and push `vr-dec3-recovery`. Do not stage the eight foreign untracked files.

## Human gates after this concept slice

1. **Concept look approval** for grabber, NEW target and trail as a composition.
2. Only then build the chosen 3D models. Before any VR review, provide a real turntable SPIN VIDEO and key in-scene screenshots at real scale, in VR and webcam views, on an indexed review page. These are new explicit Derrick requirements, not satisfied by the old guard screenshots or an interactive CSS spin.
3. Obtain model/in-scene approval.
4. Only then make a playable candidate with knee strikes authored into a real song and demonstrate hits scoring for a human. Do not substitute scripted IWER success for this requirement.

C4 is asking Chip about an image-to-3D generator. No paid tool, model download, GPU allocation or installation is authorized here. Generator availability does not bypass either human gate.

## Design truth and evidence

The new concepts are **unapproved candidates**, not registered approved goldens. After Derrick's decision, pin the selected files/revision as design truth and declare the applicable `ui_fidelity` states before model implementation. No self-comparison or invented 5% fidelity pass is valid now.

The native acceptance tracker belongs to C19 `session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc`. Add pending concept/model/human-play rows under the explicitly expanded scope; do not erase earlier accepted Boxing evidence or controlled knee test history. Existing all-mode knee acceptance is not complete.

Historical distinction: `.plans/2026-10-20-boxing-spacing-repetition-knee-strikes.md` line77 records the floating `hover-shell-strike-v1` target approved “for now,” and the wearable `segmented-lightwrap-v1` separately approved. Neither approves the new overhead grabber or new two-stage composition. The October target is reference-only for this request. Dedicated overhead-grabber design approval was not found in the scoped renderer/December/private review history. December preparation/scored PNGs are functional-test captures, not design approval.

References: renderer `src/gameplay-scene-model.js`635–640 explains the reused guard cue, old target and straight trail. Private `.knee-private-review-c19/HANDOFF.md`48–58 documents synthetic fixture/real audio, IWER result and lack of physical/published-gameplay acceptance. C4 received the plain gap explanation51133dbe and corrected historical distinction1903185c.

## Other scoped work on hold

Served35 `f8q9q` did NOT run a product case: preflight checked a literal package.json that may only be a virtual `createRequire` anchor. No owner/browser/context/driver was created. Fresh independent absence14:08:06.949Z; C4 released claim4cfde3ff6d654b66b5c59cf18ae0e531 at14:09:44. C4 approved resolver-only repair then a NEW booking, but explicitly put this knee triage/concept work FIRST. No off-slot SSH, retries or reuse of the released claim. Three Boxing follow-ups also wait behind this explicit priority.
