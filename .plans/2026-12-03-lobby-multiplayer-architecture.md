# Lobby and multiplayer — approval proposal

Date: December 3, 2026 (ET)
Status: DRAFT; planning authorized, production implementation NOT authorized.
Owner: Lobby Task Lead; Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Bead: aerobeat-web-assembly-bvqxc (planning only).

## Current decision and next check
Recommend private, friend-only workouts for 2–4 signed-in athletes, mixing webcam and VR. Ship presence and existing activity first, synchronized workouts second, live numeric avatars third. Voice is a separate decision, not a launch dependency. Keep local gameplay authoritative for each athlete; the server owns membership and the shared start schedule, not collision simulation.

Derrick must approve room size, access/Pro policy, live-presence privacy and this delivery shape before implementation. Next planning check: reconcile existing Friends/Ghosts source contracts and the exact Home v2 reference. Next product check AFTER approval: two actual clients enter one private room, load authorized identical content, ready, start together and complete a song without changing solo scoring.

## Goal and scope
Make working out together simple without adding public matchmaking, ranked competition, a second recorder, shared audio distribution or a new social network. Every official mode must work on webcam AND VR. Multiplayer must use the same theme world as menus, gameplay and results. Personal calibration and local input settings remain independent.

## Known references
- `.plans/2026-12-01-friends-design.md`: free Friends, privacy, teen controls, no text chat, reporting and moderation.
- `.plans/2026-12-03-ghosts-design.md`: proposed Ghost A rim/bands body; existing XR pose accessor and numeric webcam capture. Design/render performance is not automatically approved for multiplayer.
- `.plans/2026-12-03-safe-harbor-execution.md`: both-input policy, Boxing Pro with replacement Home, no multiplayer pricing promise yet, no shared song store.
- `.plans/2026-11-30-aerobeat-verification-standard.md`: actual published journeys, webcam/IWER, candidate/accepted goldens.
- `aerobeat-web-api/README.md`: existing identity client and four independent mode/input rating keys.
- Coordinator assignment: Home Friends online first, JOIN/current activity; Activity heart/100/fire; Lobby bottom navigation currently Coming soon. Exact Home v2 file/commit requested; earlier next-home candidate is NOT substituted as that reference.

## Proposed user journey
1. Home Friends lists reachable friends first; remaining friends retain the existing deterministic order. Show In Menu or current public/authorized playlist only when sharing permits it. Unknown/offline is not a failure. JOIN appears only for a currently joinable room, not every online friend.
2. JOIN resolves fresh server access, then opens Lobby. A stale button gives a neutral unavailable message and returns safely; it never changes friendship or content rights.
3. Lobby offers Host workout, invitations from accepted friends and the athlete's current room. Sign-in required; guest solo play stays intact. Existing friend codes add friends, not bearer access to a room. Invitations cannot bypass acceptance or blocks.
4. Room shows host, 2–4 member slots, input badges, playlist, per-person content/loading/calibration status, Ready, Leave and host Start. No camera/microphone starts from an invitation. Every athlete explicitly readies after loading, local calibration and audio activation.
5. A room revision locks playlist, song order, mode and speed. Any host edit clears readiness. Difficulty can remain personal/adaptive; results are encouragement, not a fair ranked contest. Private/missing music is unavailable until each participant independently has access; no host audio relay.
6. Host Start schedules a shared countdown. All ready clients acknowledge the same revision/start. Room resumes between songs for readiness and local comfort. Results show own workout plus privacy-permitted friend progress, never global placement.
7. Activity on Home reuses the existing friend feed and reaction write path. Heart/100/fire are presentation choices within the existing fixed reaction set, not new reaction data or chat. Failed reactions roll back and can retry.

## Architecture outline (draft)
- Existing authenticated HTTPS API remains the authority for create/invite/join/leave/ready/start/snapshot. Proposed WebSocket channel delivers presence, room revisions, countdown and bounded live score updates. Clients always recover from a server snapshot, not an unbounded event log.
- Reuse existing identity and accepted-friend/block/privacy/moderation checks on each action and subscription. Membership is not permission to read a private song or stored ghost. Re-check sharing/revocation while connected.
- Keep durable friendship separate from short-lived presence/room state. Heartbeat 30 seconds while visible, expire after 90 seconds; enforce expiry on reads even if database TTL cleanup is delayed. These are initial tuning values, not measured guarantees.
- Proposed room state: waiting → preparing → countdown → playing → results → waiting, with closed terminal. Server owns a monotonically increasing revision and run ID. Commands include expected revision and retry-safe request ID; stale readiness/start cannot launch a different song. No new event-sourcing platform.
- Clock: sample server round-trip offset several times, favor low round-trip samples, then schedule against a local monotonic clock and the Web Audio clock. Schedule at least 5 seconds ahead only after content/audio readiness. Assets are loaded before countdown; do not depend on packet arrival to trigger each beat.
- Initial target: scheduled audio start within 100 ms between stable clients; control delivery under 250 ms p95; visible remote motion 100–200 ms behind source. These are engineering targets requiring measurement, not shipped claims. Reject/retry a start when clock uncertainty or late acknowledgement exceeds the agreed threshold; do not silently call it synchronized.
- No shared collision simulation. Local judgement/ratings use existing mode/input rules. Live accuracy/combo is advisory and cannot become a verified competitive ranking. Final activity uses the existing activity route once per actual run; source implementation must inspect current dedup semantics first.
- No global pause on one athlete's tracking failure. Pause/calibrate locally and mark that participant paused/partial; others continue. Returning to the shared clock needs an explicit countdown at a safe song boundary. Seeking/restart/skips are solo-only or require a new group run revision between songs, never silently scrub everyone.

## Disconnect and safety defaults
- Late join during a song waits in the room for the next song; no invisible spectator or mid-note spawn. Reconnect restores membership/status then waits for a safe re-entry point. A short reconnect grace (proposed 60 seconds) does not grant new content access.
- Host leaves in waiting: oldest connected eligible member becomes host. Host leaves during a run: the server schedule survives; remaining athletes finish, then choose next host. Never make the host's browser the timing authority.
- Offline/network stall: hide stale live scores/avatars; offer Finish solo or Leave. Do not pretend remaining local playback is still synchronized. Browser suspension, audio interruption and XR exit invalidate readiness; never auto-resume physical play.
- Block/remove/Friends-off/moderation restriction immediately denies future interaction and hides presence; define and test room removal across already-connected peers. Stop live motion delivery as soon as access is revoked. Retain existing report and safety actions without adding voice/text moderation scope.

## Privacy proposal requiring approval
Existing teen feed has coarse time labels; live presence reveals exact availability. Do NOT treat existing workout sharing as consent for live presence or motion. Recommend a separate adult live-presence opt-in, and live motion opt-in per room. Until a specific teen live policy is approved, teens keep existing Friends/feed and do not publish live presence or join live rooms. This is a proposed conservative launch boundary, not a claim that existing Friends bans teens.

Presence carries only permitted handle/status and an authorized playlist label, never a private song title, birthday, region, room token or viewing history. No last-seen timestamp. Rooms are friend-only, not public or link-discoverable; members must be accepted friends with the host and no blocked pair may share a room. Explain the roster before Ready. Presence withdrawal must also remove JOIN hints cached on Home.

Live avatars reuse a normalized numeric head/hands/equipment shape, not raw camera frames, video or audio. Webcam has no genuine XR head quaternion: use an explicitly derived neutral head orientation, never invent tracked certainty. Render Ghost A laterally, outside notes and personal safety space; remote bodies never collide, score or recenter the local playfield. Smooth briefly, drop stale samples, then fade; do not extrapolate a missing athlete indefinitely. Stored Ghost download URLs and captured replay files are NOT a realtime transport or new sharing consent.

## Transport choice and cost (to finalize)
Recommend AWS API Gateway WebSocket for control, because the service already uses AWS. Compare managed pub/sub and WebRTC before the live-avatar phase; no new paid account or infrastructure is authorized by this proposal. Use HTTPS for mutations so the WebSocket does not duplicate application authorization. Voice remains separate and off.

## Delivery and approval boundary
1. Presence + Activity: existing feed/reactions, privacy states, expiry, online-first Home and accurate JOIN hints only when rooms exist. No fabricated availability.
2. Lobby + synchronized start: friend rooms, independent content rights, readiness/revisions, shared clock, disconnects and results. Webcam↔webcam, VR↔VR and webcam↔VR in both official modes.
3. Live avatars + scores: Ghost A renderer reuse, bounded numeric stream, revocation, real Quest 2 budget. Do not gate useful phase 2 on avatars.
4. Optional voice: separate explicit adult consent, mute/block/report, microphone lifecycle, provider/region/cost and teen decision. No recording/transcription, text chat or always-on microphone.

Pricing proposal: presence/feed/reactions stay Free with Friends. Recommend Pro hosting, Free accepted-friend joining, no friend-count cap. Participants still need their own mode/content entitlements; Pro hosting does not silently unlock Boxing or redistribute private music. Live render-only room avatars are distinct from downloading Pro friend ghosts. Ask Derrick whether to include them with joining; do not silently widen Ghost entitlement. No guest anonymous room entry, no claim that this is current policy.

## Work record and recovery
- Planning only in isolated detached origin/main worktree `aerobeat-web-assembly-lobby-plan`, starting at 7f0c8f0a. Canonical main is extensively dirty/divergent and is untouched. Commit only this plan; push fast-forward to origin/main without changing the canonical branch.
- Parent inspected Friends/menu/Safe Harbor/Ghosts plans and current API README. Exact Home v2 reference remains pending; continue architecture without replacing it with stale daily/discovery layouts.
- Research worker d3863d47-2627-4edd-9258-689f5921b404: read-only backend reuse inventory; launch verified running with list_agents. No source/edit/commit authority; parent integrates findings.
- DSH goal goal-99a14752-2ad4-474a-a4c0-b6aabb35131e; maximum safe integer rounds. Milestones: inventory in progress; proposal draft in progress; final source alignment and push pending. Hourly check timer armed.
- December 3 23:44 ET checkpoint before scheduled DSH restart: this draft is coherent planning work, not approval. Next: collect backend worker, pin Home v2, finalize transport/cost estimates and owner-specific implementation slices, validate documentation-only diff, commit/push and report.

## Validation and documentation
This is a nonvisual architecture document, not delivered gameplay. No build, screenshot, golden or installed-product pass is claimed. Final planning checks: source-reference review and git diff --check. Runtime acceptance must later use actual two-client published journeys with fake webcam and IWER, candidate/accepted flat/VR goldens (5% default), real network fault cases and Quest 2 performance. Register approved UI design truth before production UI work. This document is the documentation deliverable; product README/public marketing changes wait approval and actual delivery.
