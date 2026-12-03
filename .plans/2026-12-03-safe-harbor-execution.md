# AeroBeat — Safe Harbor product transition

Status: **direction and feature policies adopted; detailed execution design/release cut awaiting approval**. Updated December 3, 2026, 15:07 ET from the Coordinator's report of Derrick's decisions. Planning and inventory only: this Lead has made no product, calendar, entitlement, deployment or data changes.

Owner: Safe Harbor Task Lead (this session). Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8. Integration owner: aerobeat-web-assembly; backend, vendor and docs changes remain in their owning repos. Pitch: .plans/2026-12-03-safe-harbor-pitch.md. Beads: epic aerobeat-web-assembly-gzqd (planning in progress); proposed work gzqd.1–gzqd.6 remains open pending approval/Coordinator assignment.

## Decision and next step

Derrick adopted the direction at 11:16 ET, relayed by the Coordinator:
1. Stop new company-curated playlists and drop the proposed shared song store.
2. Already-scheduled dailies keep serving unchanged. When no longer useful, archive their metadata only to cookie's internal drive. No date or deletion is authorized now.
3. Continue approved 0.1.3 work. Design the replacement Home and entitlement transition separately with Derrick.
4. Move Boxing to Pro **in the same release as the replacement Home**.

Next: approve the design/release shape below, then assign the scoped Beads through the Coordinator. No implementation starts merely because this plan exists. Proposed release is the first agreed post-0.1.3 cut; version/date remain Release/Coordinator decisions, not an assumed 0.1.4 commitment.

Legal scope: this plan reduces product risk; it does not determine legal eligibility. The companion pitch corrects the earlier chat's categorical legal assurances. Counsel must assess the actual activities and conditions, not just the UI labels.

## Feature decisions — Derrick via Coordinator, 15:07 ET

These policies supersede earlier tentative pitch limits; they do not mark features delivered or authorize an unplanned release.

- Workout history, graphs and wearable integrations are Pro. Free retains the **7-day calendar stamps from the mockups**, not a detailed seven-day history product.
- Every signed-in athlete earns achievements. **Activating theme rewards is Pro**; earning and activation are separate entitlements.
- Saved playlists: **5 Free, unlimited Pro**. Unlimited saved playlists does not mean unlimited uploaded songs, storage bytes or generation.
- Free upload limits are acceptable. Pro upload conveniences involving YouTube require counsel review; no expanded YouTube capability is implicitly approved.
- Custom avatars: a few Free, full set Pro. Exact free selection and rendering/performance budget remain design work.
- The “Next” designs are approved **to design soon after launch**, not to implement or ship now. Their precise design inventory stays with the Coordinator/Layouts owner; do not infer additional screens from the label.
- Account-based cloud sync already exists. **Remove cloud sync as a new Pro benefit**; do not remove or restrict the existing capability.
- New Pro concept: webcam workout recording with posture pointers and progress over time. This is not the existing numeric debug capture. Whether recording contains camera video, its consent, storage/retention, posture reliability and privacy design remain open before implementation.
- Every official gameplay mode must work on **both webcam and VR**: “workout anywhere.” Candidates include hand-tracking/Flux-style interaction, claps, hole-in-the-wall and SynthRiders-style rails. These are concepts, not verified competitor claims or committed implementations.
- Support phones if MediaPipe performance can be made to work. Phone acceptance depends on genuine device performance; no unsupported compatibility promise.
- New Pro concept: **90° and 360° modes**, with lanes at 12 clock positions and heuristic transitions. Design orientation cues, collision/tracking visibility, webcam feasibility and physical comfort before approval. The both-input policy applies to these modes too; any conflict returns to Derrick rather than silently making VR-only modes.
- DMCA coverage decision: **A+C**, owned by DMCA Lead8f8f563e. Preserve that exact decision label; the detailed option definitions/implementation contract must come from that Lead/Coordinator, not a guessed expansion here.
- **Seated and One-handed remain open** and do not exist in the runtime yet. Keep accessibility free as a pricing principle, but do not advertise these as available or treat their design as settled.

## 1. Replacement Home and library

Layouts Lead 81394790 owns the design proposal; Integration Lead 4672642e owns the real game wiring; bsgen Lead 6364dc40 owns discovery API contracts. Themes/kit owner f68f86c2 supplies existing components, not a new UI framework.

- Home presents Popular / For You / Newest / Top Rated. Layout/card count and row geometry need Derrick's design approval; the earlier conversation used both four slots and four rows and does not pin a mockup.
- Popular uses plays over a documented window. For You uses athlete history and genre/artist/tag similarity, with a non-personal fallback for guests/cold start. Newest uses publication time. Top Rated requires a real rating source and a defined minimum sample; do not fabricate scores or silently replace it with staff picks.
- Choose simple deterministic ranking, deduplication and empty/error states. Do not add editorial pins or commercially motivated artist boosts. This product rule is not a legal immunity guarantee.
- Library entry exposes AeroBeat public community content, BeatSaver community content, Favorites and Shared with you. Preserve private My Music permissions and teen/social controls. No private playlist enters public recommendations without explicit owner publication.
- Public community publication/discovery is NOT proven by existing private friend sharing. API/My Music owners first identify the smallest missing public contract; do not relabel private libraries as public.
- Keep selected card → preview → explicit Play and the one-world flat/VR architecture. BeatSaver outage is a clear retry/unavailable state, not a fallback to a hidden audio mirror.

UI fidelity: no approved mockup exists yet for this new Home. Existing Round5 references remain binding for unchanged screens. Layouts must register the new approved reference and fidelity contract before production UI implementation; do not compare the new Home to the obsolete Daily hero golden.

## 2. Free / Pro and authoritative access

API owner 6364dc40, My Music 71d8bc10, Score dda2cd23 and Integration 4672642e coordinate one entitlement contract. Reuse current free/paid/admin tier values; Pro is a product label, not a new identity system.

| Area | Transition release | Later scope, separately prioritized |
|---|---|---|
| Public music discovery/playback | Same public content available free and paid in Flow; remove archive/For You/library content paywalls applicable to the new public catalog | Additional discovery tools |
| Modes | Flow free; Boxing Pro in the SAME release as Home | Mixed Mode and additional modes |
| Difficulty | Automatic free; existing fixed difficulty Pro, adaptive rating isolation preserved | Additional challenge modifiers |
| Uploads/creation | Basic signed-in uploads free with bounded quotas; **5 saved playlists Free, unlimited Pro**; finalize bytes/song/rate limits from costs | Smart builder; Pro YouTube conveniences require counsel review |
| Friends/sharing | Keep existing free friends and authorized sharing; no four-friend cap | Hosting/guest multiplayer policy, challenges |
| Achievements/themes | All signed-in athletes earn achievements; **activation of theme rewards is Pro** | Original gear, Pro extras/vault; detailed reward design pending |
| Fitness | Free keeps mockups' **7-day calendar stamps**; workout history/graphs/wearables are Pro policy, not newly delivered features | Pro webcam workout recording, posture pointers and progress comparisons; privacy/design review first |
| Ghosts/avatars | Existing capture consent/retention unchanged; a few avatar choices Free, full set Pro when delivered | Personal/friend ghosts and lightweight avatars; exact free set pending |
| Cloud sync | Existing account-based sync stays; **not a new Pro upsell** | No new cloud-sync feature promised |

Do not promise unlimited storage, lifetime capture retention, multiplayer or health integrations in the initial $5 pricing copy. Keep safety/accessibility controls free; not all proposed controls are implemented today.

Review current gates in admission.js, handler.js, music.js, playlists.js, settings-picks.js and the client. Free song allowance currently defaults to zero, private creation to paid-only, and archive reads to paid-only: changing only crowns would leave the service wrong. Preserve ownership, strike, tombstone, privacy and abuse restrictions when changing tier gates. Recheck downgrade/upgrade with the same token and stale saved Boxing/fixed selections; present Flow/Automatic safely without silent loss of user data. Do not invent an authorization framework to enforce a downloadable client more strongly than the existing product supports; document the actual service boundary.

## 3. Dailies and song-store retirement

Curator f5bc11df and Reviewer c1650448 have stopped new curation. API6364 and song-store/backup37176d3e own eventual retirement operations.

- Curator's authoritative final handoff: ../.curator-work/RESUME.md. Last verified **61 original scheduled dates Dec2–Jan31; 60 consecutive from Dec3**. API notes mentioning 20 refer to a delivered batch, not the full calendar.
- Leave existing scheduled originals serving. No new generation/refill, celebration publication, date move or atomic replacement.
- Preserve two submitted candidates unapproved: daily-2027-01-28-celebration (last derrick_pending) and daily-2026-12-29-celebration-revision (last submitted, revises daily-2026-12-29-release). Jan28 Move Mix and Dec29 scheduled original remain intact. Do not replay historical scripts or treat reviewer passes as permission.
- Shared store source de19728 / client dada4ba0 / vendor7c84025 and held integration serviceba198f0/vendor5eda15e are not deployed and must not be merged/activated. Both shared BeatSaver delivery and cross-athlete private-audio dedup remain off. Retain historical branches; no bulk deletion now.
- Keep ordinary application-data backups independent of the canceled music-delivery feature. Later archive only playlist metadata, with a small read-back check on cookie's internal drive, before retiring service references on an agreed date. No song/audio transfer is part of that archive.
- Existing internal BeatSaver corpus/archive is distinct from production playback. Inventory storage and scheduled mirror jobs before proposing retirement; do not claim all audio has been deleted or that a local research corpus is a live CDN.

## 4. Procedural and legal checks

DMCA Lead8f8f563e owns bounded verification with API6364; Safe Harbor Lead collects gaps for counsel, not a compliance certificate.

- §512(i): confirm published reasonably implemented repeat-infringer policy, actual termination in appropriate circumstances and accommodation of qualifying standard technical measures. Existing source describes three active strikes disabling uploads, NOT demonstrated account termination. Ask counsel whether the actual policy/action scope is adequate; don't count upload blocking alone as verification.
- §512(g): verify valid counter-notice elements, forwarding to claimant, required notices, business-day timing and court-action exception. Existing restore can clear flags while requiring reupload after audio deletion; counsel/domain owner must check whether this actually meets the required replacement/access-restoration process. Verify the scheduled runner and notification delivery, not merely queued records (email flags have been off).
- Intake: ensure facially compliant suspicious notices reach timely human action, not permanent automated rejection. No universal statutory 24/48-hour guarantee is assumed. Define an operational response target and escalation owner with counsel; clocks cover weekends/staff absence. Preserve protected contact data and existing audit.
- Registered agent: directory and website publication verified by DMCA owner (website205a084, resultsea441d8); retain registration renewal/contact checks. Verify statutory public contact requirements with counsel; do not infer completeness solely from registered status or email-only copy.
- BeatSaver terms: inspect current API/CDN commercial-use and attribution terms for direct client fetching, generated maps, metadata/cover usage and limits. Record unresolved permission issues; no external outreach or paid/legal engagement without Derrick's authorization.
- Counsel before billing under this offer: review discovery, paid modes, user uploads, YouTube relay/private friend streaming, transient generation copies and internal corpus, tombstones/repeat policy, counter-notices, terms, pricing and marketing. Existing Stripe code is not proof billing is disabled; API owner must report current state and obtain Coordinator direction before changing it.

## 5. Impact list — evidence-based checkpoint

“Live” below is owner-recorded installed state, not a fresh browser/production run by this Lead. No tests or deployments were run in this planning pass.

| Item | State at inventory | Owner | Action |
|---|---|---|---|
| Stable game0.1.2, frozen7846600, daily preview and Flow/Boxing | Live; Release plan supersedes stale docs calling0.1.1 latest | Release4c3a4f76 / Integration4672642e | **Keep** current stable; **Change** Boxing only with new Home |
| Existing scheduled dailies and calendar | Live;61 dates per Curator | API6364dc40 / former Curatorf5bc11df | **Keep** serving; later metadata-only archive |
| New daily curation and pending celebration/revision candidates | Stopped; two submitted candidates remain unapproved | Curatorf5bc11df / Reviewerc1650448 / API6364dc40 | **Pause** permanently under adopted direction; no publish/move |
| Curation celebration/NPS/title/move/revision APIs | Live servicef088ab9/vendorbe2fc95/template58; actual move/replacement never done | API6364dc40 | **Keep** historical records; **Pause** new curated operations; retire unused paths later |
| Archive/For You/picks paywalls and paid-only private creation/upload limits | Live backend; current tiers v2/My Music | API6364dc40 / MyMusic71d8bc10 | **Change** with approved entitlement cut |
| Round5 first-vertical menu, framing/preview/Options/pause/between, VR fixes | In-flight0.1.3; published acceptance not assumed complete | Integration4672642e / Layouts81394790 / VRc19cd218 | **Keep** approved0.1.3; new Home is a separate design |
| Paid fixed difficulty | Backend live; client pickup0.1.3, public combined proof pending | Scoredda2cd23 / API6364dc40 / Integration4672642e | **Keep** Pro and adaptive isolation |
| My Music file upload, YouTube relay and private friend playback | Implemented/live service; installed owner proof, integrated0.1.2 lane | MyMusic71d8bc10 / API6364dc40 | **Change** tier gates later; **Keep** privacy/ownership; counsel review relay/sharing |
| Friends/privacy/birthday/report moderation | Backend live; privacy/birthday client0.1.3 | Friendsce35fc1e | **Keep** safety and free friends; don't confuse conduct strikes with copyright policy |
| DMCA tombstones/inbox/removal and public copyright/report pages | Live; registered-agent HTML updated205a084 | DMCA8f8f563e / Friendsce35fc1e / API6364dc40 | **Keep**; verify statutory operational gaps |
| Complete notice reader and Issue chooser | Client0.1.3 pickup, full kit reader port later | DMCA8f8f563e / Integration4672642e | **Keep** |
| Shared BeatSaver delivery/private dedup song store | Built/tested source only, flags off, unmerged; canceled | SongStore37176d3e / API6364dc40 | **Pause** activation; retire proposal, not private user uploads |
| Internal application backups | Separate backup source and reported restore proof; recurring operation not reverified here | SongStore37176d3e | **Keep**; metadata archive destination later |
| Stripe checkout/webhooks/referrals and old catalog sales copy | Existing implementation; current payment state not independently checked | API6364dc40 / Friendsce35fc1e / Coordinator | **Change** offer/copy before billing under new model |
| Theme selection/achievement art and new modes/ghosts/multiplayer/wearables | Themes exist; proposed reward/social expansions not delivered by this pitch | Theme kit92c70166 / Themesf68f86c2 / future owners via Coordinator | **Keep** existing; **Pause** new promises until prioritized |
| Architecture, pricing, recovery and release docs | Current pages describe superseded catalog offer; some release facts stale | Docs3dcba385 | **Change** with transition release |

## 6. Work packages, dependencies and release proof

Proposed owners are existing domain Leads; only the Coordinator assigns their work. Epic gzqd owns this proposal. Child Beads: gzqd.1 design, gzqd.2 paired entitlements, gzqd.3 procedural checks, gzqd.4 retirement, gzqd.5 terms/counsel, gzqd.6 release/docs. Blocking links: .1 → .2 → .6; .3 and .5 also block .6. Later archival .4 does not block the initial release. Existing Beads remain with owners: zffk menu epic, tme9 reader pickup, t9rb Fixed, dbqi registration, mocm public intake, r3wz store/backup; ns65/shared-source,3ud2/move and hyh0/revision are canceled under API owner's checkpoint, not completed operations.

1. Safe Harbor Lead: approve plan and keep inventory/legal gaps current.
2. Layouts81394790 + API6364: design four discovery rows/public-library contract; get Derrick approval.
3. API6364 + MyMusic71d8 + Integration467 + Scoredda2: implement public access, bounded basic creation and synchronized Pro Boxing/fixed entitlements. Depends on2.
4. DMCA8f8 + API6364: demonstrate repeat-infringer/put-back/review operations; fix observed gaps in bounded owner plans. Legal review can proceed in parallel with design.
5. SongStore37176 + API6364: preserve serving dailies, keep canceled store off; later metadata archive/retirement only on agreed trigger. Does not block0.1.3.
6. Safe Harbor Lead/Coordinator/Derrick: current BeatSaver terms and counsel review before billing under new offer. No autonomous spending/outreach.
7. Release4c3a + Integration467 + Docs3dcba: exact paired Home/Boxing cut, documented pricing/features, migration/regression and publication.

Acceptance: reuse current source suites and real affected service/browser journeys. Test guest/free/paid/admin, upgrade/downgrade/stale selections, private shares, removed songs excluded from discovery and playback, BeatSaver outage, empty/cold-start rows, actual free Flow and paid Boxing in flat webcam and IWER VR. Capture real Home/library/locked-Boxing/Pro states against approved references and normal Quest2 performance budget. Existing golden tolerance5%; candidates require the established approval process. One world remains mandatory. No source-only or screenshot-only completion claim.

Live implementation acceptance rows will belong to the assigned delivery Leads via acceptance_tracker after build/reference selection. Suggested semantic keys: home-neutral-discovery, public-library-free-flow, pro-boxing-same-release, creation-free-bounded, private-share-preserved, dmca-repeat-policy, dmca-counter-restore, notice-fast-review, beatsaver-terms-reviewed, counsel-before-billing. This plan is not a duplicate pass matrix and invents no build evidence.

Release cut: leave0.1.3 moving under existing approved cut. New Home + public catalog entitlements + Boxing Pro are one coupled transition, not independent toggles released days apart. Publish only implemented benefits. Exact version/date, existing subscriber communication and when old dailies cease being useful are explicit approval points. Preserve existing immutable releases and normal rollback procedure; account for API compatibility before promotion. Update docs/READMEs/terms/pricing before rollout.

## Checkpoint / resume

Completed: repo/owner-plan inspection, Curator final handoff, durable corrected pitch and this impact/execution proposal. No owned workers, jobs, hardware claims or deployments. Canonical assembly is heavily dirty and diverged (ahead10/behind258); preserve all unrelated work. Do not pull/rebase/reset or push that main branch wholesale. Commit only these new plan documents through a safe isolated integration path after Coordinator review.

Beads created: gzqd and .1–.6, with design/implementation/legal/release dependencies. Next: Coordinator reviews this proposal with Derrick and confirms release/design/limits; then assigns work. Await that approval rather than implementing the new Home unilaterally. Initial plan/pitch were published via clean worktree as b6ad9fdc, without touching the dirty/diverged canonical tree. The 15:07 feature-policy revision uses the same clean publication lane; scope remains documentation only.
