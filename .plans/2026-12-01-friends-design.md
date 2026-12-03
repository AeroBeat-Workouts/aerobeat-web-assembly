# AeroBeat friends and community totals: design

Status: **APPROVED (revision3). December2,17:38 ET: QA-only0.1.2 public3f2cd84 stays unchanged. New privacy controls are built and local34/34 passes; public proof is pending. Moderation policy is approved but server implementation waits lane-clear; birthday client waits the implemented/deployed API. Final email renderer3af17e0 is installed, design approved, no further resend. Email/SMS stayOFF. Privacy controls must ship before public Friends/email enablement.** Earlier slice records below are historical. Owner: Friends Lead session-ce35fc1e-a1ed-4f9f-a4e3-7aca101cac2f under Coordinator session-43415b9f-d800-4133-977e-393b093a76a8. Later moderation and0.1.3 birthday additions do not overlap the current release bundle.

Builds on:
- `2026-12-01-menu-design.md` (screens);
- `gambit-bsgen/.plans/2026-12-01-aerobeat-tiers-v2.md` (accounts, tiers, activity profile);
- `2026-12-01-athlete-score.md` (the rating);
- `2026-11-30-aerobeat-verification-standard.md` (tests).

## Current slice 6 — notification delivery and real SMS screens (December 2)

**Email, da54-va4.** SES identity, production access and BOUNCE+COMPLAINT suppression pass. The private postal address remains only in live settings and in-memory rendering: never copy it into Git, fixtures, screenshots or logs. Service77adcdc fixes the entire blue wordmark and two address-content lines, without a repeated company/summary. Exactly one additional authorized source-dispatcher→real queue→SES test passed at16:30; deployed one-click unsubscribe returned200, opt-outs and owned cleanup passed, no unrelated queue rows were read, and both flags stayedOFF. Receipt: vendor `.tmp/ses-email-final-e2e.json`, MessageId010001a238aa7d14-4b86c898-9900-4cbf-b8f2-004966002b92-000000. This is real AWS acceptance, not a Lambda send.

Derrick approved the design at16:41 and requested “move”→“workout”. Service3af17e0 contains that email-only wording; SMS is unchanged. Full service228/228 and SES13/13 pass. **No additional resend.** The initial16:33 deploy was stopped at tables before Lambda update on Release hold. Release cleared16:47; final service3af17e0/runtime vendor734a6bc is now installed, Active/Successful, exact ZIP hash matched, guard136/136 and public daily200. Built entry contains the approved copy, wordmark and footer. Consistent settings readback leaves both flagsOFF without reading postal content. Exact final hash/revision/health were reported to Release and Coordinator before API reruns. Sender details: `aerobeat-vendor-aws/.plans/2026-12-02-friends-ses.md`.

**Published UI3f2cd84, test79a3d48.** SMS30/30 and birthday/rights27/27 pass, with no page errors. SMS Terms/Privacy open the exact live pages without consenting or submitting; real start returns sent:false, code stays editable, and no confirmation bypass or SMS send occurs. Three SMS candidates compare0.00%; birthday/rights candidates are below1.7%. Current carrier screenshots were inspected and handed to bsgen. Evidence directories: `aerobeat-web-assembly-friends-ui/.tmp/integration-e2e/public-20261202-210124/` and `public-20261202-210222/`. The live website privacy clause explicitly excludes marketing sharing/sale of mobile numbers and SMS opt-in data. These are candidate regression baselines, not approved mockup truth; no existing kit/gate was weakened.

**Core social QA, da54-mtg.** Fresh public3f2cd84 journey18/18 passes: B requests A by real API, A accepts/reacts by UI, real API synthetic activity appears in feed, and keypad/Home/playlist progress/navigation work. This does not prove gameplay or sharing controls. Five full strict comparisons are at most1.50%; the existing160x90 progress crop is1.41%. Wrapper cleanup initially failed only because its allowlist omitted owned rights/referral records. Cleanup-only recovery verified both owned partitions, activity, athlete/identity/email rows, four handle/code indexes and scoped counters absent, without rerunning the product. Evidence: UI `.tmp/friends-social-public-check.log`, `.tmp/friends-cleanup-recovery.log`, captures `public-20261202-212323/`. Spark-c browser/tunnel/temp launcher were stopped and returned16:29; shared files untouched.

**Public-launch gap, da54-e3y.** QA-only0.1.2 notes must say **“friend privacy controls coming”**. Current Privacy→Friends navigation is not sharing-control proof: on/off, share categories and searchable UI are missing. Coordinator16:26 requires these controls before real athletes get Friends. Email remainsOFF until controls ship and Friends is confirmed live; report before any flag flip. SMS remainsOFF. Native acceptance belongs to session-ce35fc1e-a1ed-4f9f-a4e3-7aca101cac2f: preserve g23q/birthday/sms/ses keys plus friends-core-social and friends-privacy-controls. UI build identity is separate from API pins; only privacy controls remain outstanding. Beads da54-5al/mtg/va4 are closed with exact results; da54-e3y remains open. Next executable slice is its approved UI wiring after the0.1.2 priority work, followed by actual local/published privacy persistence proof, without republishing the current QA artifact.

## Current0.1.3 follow-ups — privacy first; server work waits for lane clearance

1. **Privacy, da54-e3y — built and local QA passes; not public.** Product11d1a46 adds Settings → Privacy → Friends using existing glass-kit parts and immediate profile updates. Adults keep server defaults: Friends on, all five categories shared and searchable. Teen score/search remain locked off. Pending writes disable controls; failures retain the saved state and show an error. Home opens ordinary Friends when on and privacy when off. Parent reran37/37 focused tests and the actual integration build. Committed driver165c6f6 passes actual local34/34: all six off choices and six restored choices match real GET/display, re-entry persists, off clears social, Home on/off entries work, real teen locks cannot submit, and Back closes once with no page errors. All four strict1280×720 candidate states compare0.00%, no masks, channel threshold40; not approved mockup truth. Captures: UI `.tmp/integration-e2e/local-20261202-223539/`; log `.tmp/friends-privacy-local-final.log`. Initial runner failures prompted two corrections: follow actual Back→Home and wait actual interactive rows, not just the saving flag. The aggregate restore failure did not recur in the diagnostic or final full run; no product defect was demonstrated. Product code was not changed to satisfy tests. Owned fixtures cleaned, flags remainedOFF. Coordinator17:43 requires0.1.3: do not publish over the0.1.2 QA page. Integration Lead session-4672642e-3b18-4eaa-b364-1df9269fb221 received pushed friends-ui5723980 for consolidation after0.1.2 ships. This Lead retains the public journey after Integration publishes and supplies the exact target/build. Keep this Bead open until that proof; report before any flag flip.

   **Resume checkpoint17:45.** Spark-c CPU-only grant returned early to Spark Center. Owned browser384091 closed gracefully (job319 exit0), tunnel320 stopped, temporary launcher/directory removed, and local/remote9443+5173 are free. Shared runtime and other agents were untouched. All relevant jobs are collected; no child is running. Current owned next actions are dependency-bound: public privacy journey after Integration publication, moderation only after explicit backend lane-clear, and day client only after bsgen implements/deploys the agreed contract. Book a fresh browser window directly with Spark Center when actual public QA can run. No additional local rerun or unrelated audit is needed.
2. **Moderation, da54-94f — policy approved17:14, implementation held.** Use English data only from `@2toad/profanity`3.3.0, MIT, pinned commit19d6da192d61bd14544b7e417ea2613a2ba8357f. Retain the full2019 2Toad MIT notice and README attribution; no filtering framework. Keep normalization; compare exact tokens/full handles, including underscore-collapsed and trailing-number candidates, with an explicit whole-handle allowlist. Common names and substring false positives must pass. Existing reserved identities remain separate. Add Report handle beside Report. An admin-upheld offensive-handle report safely resets the actual reported handle and records one target strike. Only explicit admin-confirmed reporter abuse records a reporter strike; open, dismissed, mistaken or duplicate reports do not. Do not count several reports about one unchanged offending handle as repeated conduct. First two confirmed strikes warn; the third restricts Friends. Preserve strikes across Friends toggles/data reset. Restrict requests/accepts, invites/code use, discoverability, social sharing and reactions. Preserve block/remove/decline, safety reports, safe renaming, privacy opt-out/deletion, fitness, ratings, private music/uploads, existing music-share access and unrelated copyright standing. Reuse existing reports/admin routes and storage, with one final decision per report under retries/concurrency. Verify the actual affected build and authorized public report→decision→replacement/restriction flow. **No server edits or deployment before explicit0.1.3 backend lane-clear.**
3. **Birthday day, client da54-udk — planned contract confirmed17:04, backend not implemented/deployed.** bsgen owns `.plans/2026-12-02-birthday-fixed-difficulty.md`, approvedc46fb87 and current hold4bb4560. Additive PUT age `{year,month,day?}` validates the actual supplied date including leap years, never stores/echoes year. Own GET/me returns `birthday:{month,day}|null`, never friends/feed. Omitted day preserves known month/day only when the submitted month matches; otherwise clears to null, never invents a legacy day. Explicit day:null is invalid. Under13 removal and conservative teen locks stay unchanged. This Lead changes day editing/local-calendar greeting UI only after the server owner confirms implementation and deployed contract. Current successful birthday flow remains frozen.

4. **Ordinary website reports, da54-8wk — client ready, backend held.** Coordinator22:11 assigned offensive/profanity, broken map/song and other forms after privacy. Website main76f135b is pushed: `/help/report/` uses native labeled controls, editable context/contact and existing Cognito session suggestions. Canonical links carry category, playlistId and repeated songKey; optional allowlisted playlistSource=aerobeat|beatsaver distinguishes actual ID namespaces. Never put contact/token in URLs. The shared `/auth/report-profile.js` returns null/manual contact when a device-session record exists, preventing a different cached Cognito identity from leaking into the form. DMCA Lead owns copyright and reuses this helper; Integration owns the new-kit game chooser after release. Source18/18 and actual local page18/18 pass; four screenshots inspected. Real anonymous API401 is visible, not claimed as submission success. Genuine owned email prefill and delayed helper/cleared-email preservation pass. Initial runner expected a name unavailable to the email-only fixture client; corrected the runner, not product. Owned fixtures deleted, no athlete created, no email sent. Spark-C CPU slot returned early22:29; all owned jobs/tunnels/server/temp remote launcher stopped/removed. Exact evidence and repeatable command: website `help/report/README.md`; plan `.plans/2026-12-02-ordinary-reports.md`. No server source/deploy or frozen game-QA change occurred. Next: after explicit backend lane-clear, extend existing `/v1/reports` without changing athlete/admin authorization, then publisher/public submission→admin review/close→owned cleanup. No new queue, automatic takedown or DMCA action.

Native acceptance remains in this Lead's session, not a duplicate plan matrix. New stable keys are `friends-privacy-controls` (four actual visual states and normal persistence), `friends-handle-moderation`, `friends-birthday-day-greeting` and `ordinary-report-public-flow`; all require public evidence. Local report proof is attached while its installed row remains pending. Earlier completed keys remain historical. No actual postal content or further test email may be captured/sent. Current22:34 checkpoint supersedes the17:45 waiting-only scope: authorized report client is now done/pushed; remaining product steps wait existing publication/backend handoffs. Same goal/session; no resources retained.

## Prior addition — editable birthday (December 2, 13:04 ET)

Derrick's change, assigned by Coordinator: remove set-once wording; allow later birthday changes. Show month previous/full-month/next row, year row `-10 y / < / year / > / +10 y`, then Continue. A separate non-editing confirmation asks “<Full month> <year>: is your birthday?” with Change/Confirm. Account creation can be cancelled to guest. Account settings gains Edit birthday. bsgen Lead `session-6364dc40-67fe-4170-9abf-f676429d7b6c` owns editable age API/safety contract; layouts Lead mocks matching rows. This need not make the 14:05 merge. Next check: real browser setup, explicit confirm, cancel without save, Account edit and repeat save against deployed API; capture new candidates and document any missing prefill contract. Heavy browser check uses a coordinated Spark window, not concurrent Pico Chromium.

Bead **da54-5al**, assigned to this Friends Lead, is in progress. Delegation: coder `c7ceb83d-4e85-41a9-ae5e-38ebd433ee12` completed birthday/handle/rights-cancel rendering in `friends-screens.js`, syntax/JSDoc passed; no commits/browser. Parent wired Account, cancellation, age re-entry, remote test connection, and browser assertions. Units **42/42**, build/JSDoc/import checks pass. First genuine Spark run **24/25**: editor, separate confirmation, Change, guest cancellation, handle cancellation, rights and visible Home Library, Account re-entry/cancel pass. Repeat save initially returned **400** before backend deployment. bsgen confirmed live service **d7a422a** with owned production E2E **15/15**, including age-band locks and under-13 deletion. The settled-candidate browser rerun then passed **26/26**, including second birthday save. First editor/handle/re-entry candidates were retaken after explicit 2-second kit settle (first capture was mid-animation, no extra masks). UI source/candidates **3803ece** is pushed, clean against `origin/friends-ui`. Final rebuilt-commit journey passed **27/27**, with no browser errors, including a second explicit birthday save and existing handle preservation. Seven real screenshot comparisons are **0.00–1.74%**, within 5% candidate tolerance; these are not Derrick-approved design baselines. Actual evidence: `aerobeat-web-assembly-friends-ui/.tmp/integration-e2e/local-20261202-183300/metrics.json` and same-directory screenshots. Native tracker is **9/9 local-built** at this head, not published proof. Owned disposable Cognito/athlete/social test identities were cleaned; test server stopped and borrowed Spark slot released at 13:35. Next: integration merges/rebuilds/publishes the Friends branch, then verify the affected published Friends/rights/birthday flow. Shared kit/notification-provider dependencies and previously recorded Friends gaps remain outside this birthday slice. Native acceptance scope now includes rights plus birthday keys `birthday-editable-setup`, `birthday-editor`, `birthday-confirm`, `birthday-reentry`, `birthday-account`, `birthday-handle-cancel` in this session; no duplicate live matrix here.

A real My Music run exposed an existing kit-close defect: closing unhides Home, then a second `goTo(home)` cancels its entrance animations and leaves a blank page. Parent fixed the owned adapter to navigate once to an explicit destination and removed redundant app navigation. My Music Lead independently confirmed removing the duplicate Home call restores real Library access. Related tiny Premium hover-origin fix requested by integration is independently pushed at **a2280c8**, after rights commit **9026e63**; Friends has no Premium-locked kit controls. Birthday remains separate until proof is complete. Current browser slot is My Music Lead's shared Spark-a 13:25–13:40 ET; keep AWS credentials on Pico and stop own test server by 13:40.

## Current addition — account music rights (g23q)

Coordinator approved December 2, 12:03 ET: add an initially unchecked required checkbox after age → handle: “I have the rights to upload the music I add”. Save with `PUT /v1/me/rights {accepted:true}`. Read `GET /v1/music` and `rightsAcceptedAt` to avoid asking again. Under-13 guests do not enter this step. My Music Lead owns the live API and per-upload checkbox; this Lead owns setup and its built-browser check. Check unchecked Continue cannot save, explicit checkbox + Continue persists the timestamp, and subsequent sign-in skips the step. Update friends-ui head and notify integration Lead before the 14:05 ET merge. Record implementation/evidence here and in the integration README.

Implementation pushed on `friends-ui` at **9026e63**. The setup uses the glass kit, with an explicit empty/checked box and disabled/enabled Continue; persistence uses the existing authenticated API helper. The README documents the third step. Browser journey `friends-setup` now includes rights interactions, timestamp persistence and a reload/sign-in check. Committed build **9026e63** passed `friends-setup` **18/18** against live API; unit tests **42/42**, JSDoc/import checks passed. Actual screenshots and metrics are retained in the UI worktree under `.tmp/integration-e2e/local-20261202-171406/`; rights candidate differences are **0.16% unchecked / 0.00% checked**. The native tracker records **3/3 passing local-built rows**, not published acceptance. Throwaway athletes and social/identity links were cleaned; no shared queue was drained. Integration Lead, My Music Lead and Coordinator received the new head for the **14:05 ET** merge. Two new screenshot candidates remain unapproved. Acceptance tracking adopted prospectively for this addition in session `session-ce35fc1e-a1ed-4f9f-a4e3-7aca101cac2f`: required keys `g23q-rights-setup`, `g23q-rights-unchecked`, `g23q-rights-checked`, all local-built level; earlier Friends evidence remains historical rather than retroactively re-gated.

## RESUME — 2026-12-02 12:00 ET

- **Owner:** Friends Task Lead `session-ce35fc1e-a1ed-4f9f-a4e3-7aca101cac2f`. Coordinator: `session-43415b9f-d800-4133-977e-393b093a76a8` (local Pico). Report only questions, blockers, QA-ready or completion milestones; no hourly acknowledgements.
- **Current state:** approved design revision 3. Backend/API/privacy changes are deployed. UI slice is built and pushed, awaiting the integration Lead's merge **after 14:00 ET on December 2** for 0.1.1. Coordinator explicitly permits publishing the unapproved layouts to `/review/` for Derrick's review; this is not design acceptance.
- **Repos/commits:** root `/home/derrick/.dsh/projects/aerobeat`. Own UI worktree `aerobeat-web-assembly-friends-ui`, branch `friends-ui`, clean/pushed at **9026e63** (rights addition; includes 43a28f2, 738a175, f23af23, 77719c4). Update this plan using private checkout `.friends-plan-wt` on main, not another Lead's shared checkout. Prior plan checkpoint c4a0068. Service fixes at `aerobeat-bsgen-service` 4084f9a; live API `https://api.aerobeat-workouts.com`.
- **Delivered UI:** age year/month/confirm and handle suggestions; Privacy → Friends glass-kit screens (code/QR, keypad, requests, feed/reactions, week, list/remove/block/report, referrals/invite); signed-in Home card; Playlist Your progress; Results friend line and playlist finish event. Main files: `src/integration/{app.js,friends.js,friends-screens.js,kit/adapter.js}` and `scripts/e2e-integration.mjs`.
- **Evidence, not public acceptance:** built local page + live API: friends-setup 11/11 at 738a175; friends 18/18 at 43a28f2's working tree; integration unit tests 42/42. Ten golden **candidates**, rerun differences 0–1.25%; not Derrick-approved. Backend E2E 66/66, service tests 176/176. `check:console` fails on base too due web-renderer provenance drift; other four checks passed. VR Friends proof and real Stripe test-clock lifecycle remain unverified.
- **Next executable step:** integration Lead `session-4672642e-3b18-4eaa-b364-1df9269fb221` will send merge commit and published review URL. Run `--journey=friends-setup,friends` against that actual published build, preserve screenshots/results, then report exact results to Coordinator and update this plan/docs. Do not claim published acceptance from local proof. Confirm the runner's target flags and token contract before running.
- **Test setup:** dev tokens A/B via Secrets Manager `aerobeat-dev-accounts` (AWS profile aerobeat, us-east-1); no credentials in plans/chat. Runner vars `AEROBEAT_API_TOKEN_A`, `_B`, `_NEW`. Setup needs a throwaway Cognito user; friends needs two adult profiles/handles. Reset only owned test data and delete throwaway identity/links afterwards. Never broadly drain shared notification queues. Prefer fleet/browser coordination; Pico has one browser and localhost:5173 is shared. Do not kill another Lead's server. Preserve command exit status (earlier grep pipelines hid failures).
- **Shared kit dependency:** temporary mockup kit copy in `src/integration/kit/kit.js`, source file 440502a / copied worktree 2c993cf, isolated by adapter. When shared `src/menu/kit/` ships, switch adapter and remove only vendored implementation (retain/rehome adapter). Layouts contact `session-81394790-6fbe-47f5-96ee-ccb07274e792`; themes Lead ID prefix f68f86c2 (discover exact address first). Neither shared kit nor merge had arrived as of last check, 11:26 ET.
- **Notifications:** sending OFF. Coordinator holds Derrick's SES domain/DKIM/production-access, postal-address and toll-free-registration steps. Wire approved providers only after those dependencies are ready; no live charges or paid/public actions inferred. Referral Stripe lifecycle has unit fake-clock proof only.
- **Known scaffold limits:** default age is preselected; handle suggestions lack final custom keyboard/search; sharing/notification screens and pagination need final integration. Playlist finish timing may measure last song and rewind handling is not established. These are not silently accepted as complete product behavior.
- **Live state:** no running jobs or children; all owned work pushed. Hourly timer `schedule-2` (latest observed revision 11), next 12:26 ET, retains dependency checks. Reboot completed. Own `.tmp` pruned to 8 KB; host disk was 99%, avoid large retained builds. Foreign dirty files at reboot: vendor-aws `ops/dmca-rehearsal.mjs`, website `ops/e2e-release-signin.mjs`; leave alone. Do not promise timers survive future restoration without checking native status.

## Summary

- **The point is encouragement, not ranking.** Friends see each other's workouts, streaks,
  weekly minutes and playlist bests. They cheer each other with emoji reactions. The game
  says things like "Sam beat your best on Winter Nights". There are no ranked boards, no
  position numbers and no global top-athletes list.
- **Community totals are already live** (bsgen Lead, `GET /v1/community`). Lines like "1,240
  athletes · 52k punches this week" count signed-in athletes only, and the only region level
  is country. Section 8 lists the small gaps left: per-song totals, a country opt-out, a
  small-country floor and Flow note counts.
- **Friends are free for every signed-in athlete** and are a reason to create an account.
  **Paid adds trend charts and health-app sync.**
- **Friends are on by default and everything is shared by default.** Athletes turn
  categories off in Settings. Athletes under 18 get locked-down defaults instead.
- **Age is asked once, at account creation:** a birth month and year step on first sign-in.
  Under-13s get no account (they can still play as guests). The athlete's age band
  (adult/teen) sets the safety rules.
- **Adding friends:** a friend code, an invite link or QR code, or exact handle search
  (adults only). Athletes are shown by handle; real names are never shown.
- **Home and Your progress show friends.** Signed-in athletes see a friends area on Home next
  to their own progress, and Playlist detail shows friends' bests.
- **Activity feed with reactions.** It shows a feed of the friend group's recent workouts.
  Friends react with one of five emoji: 👍 💯 🙌 ❤️ 🔥. There is no free-text chat; the only text
  an athlete writes is their word-filtered handle.
- **Referral reward, both sides:**
  - The invited friend's first month is free (a Stripe trial on their first subscription).
  - The inviter gets one free month, a Stripe customer-balance credit, 30 days after the
    friend's first paid invoice.
  - A free-tier inviter banks the month until they subscribe.
  - Abuse rules and caps apply: 12 a year and 3 a month.
- **Notifications:** email, plus opt-in SMS for adults only (approved: toll-free number, 3 a
  week), with quiet hours of 9 am–8 pm
  in the athlete's local time. SMS costs about 1 cent per message.
- **Health sync (paid):**
  - Apple Health and Health Connect need a native phone app. A web app can't reach them.
  - Fitbit's old API was switched off on 2 November 2026. Its replacement, the Google
    Health API, works from the web, but needs a Google security assessment ($500–4,500 a
    year).
  - **Deferred (Derrick).** Trend charts are the paid extra. There is no Google Health
    beta and no iOS app plan for now.
- **Effort:** about 15 days in 9 slices. Section 12 lists them.

## Decisions (Derrick, 2026-12-01)

1. **Friends are free** for signed-in athletes, as an incentive to create an account.
2. **Everything is shared by default.** Athletes turn categories off in Settings.
3. **A best** is the total points for one full play of a playlist.
4. **Guests are excluded** from community totals.
5. **Friends appear on Home** next to your own progress. **Your progress** also shows friends.
6. **Feed and reactions:** a friend-group activity feed with simple emoji reactions, and no
   chat.
7. **Paid extras:** trend charts and health-app sync. Research the options and recommend one.
8. **Future, plan only:** community challenges.
9. **Regions:** country only.
10. **Age:** asked at account sign-up. Friends are on by default for account holders, and
    under-18s get locked-down defaults.
11. **Referral:** an invitee who joins, pays and stays subscribed for 30 days earns the
    inviter one free month.
12. **Notifications:** email plus SMS, not web push.

## 1. Adding friends

| Way | How it works |
|---|---|
| **Friend code** (primary) | Every athlete has a 6-character code with no look-alike characters (no 0/O or 1/I/L), shown as `K7QM-2P`. The other athlete types it in. The owner can make a new code at any time, and the old one stops working. In VR it's entered on a 6-key keypad, the same pattern as the sign-in device code. |
| **Invite link and QR** | `aerobeat-workouts.com/f/<token>`. Opening the link while signed in sends a request to the inviter. Opening it while signed out leads to sign-up, then the request. Links last 7 days and 10 uses (server settings). The invite link also carries the referral (section 6). |
| **Handle search** (adults only) | Exact match on the full `handle#1234`, giving one result or none. There is no partial search or browsing. Adults can turn it off, and it is always off for teens. |

Every route ends in a **request** that the other athlete accepts or ignores.

**Handles, never real names.**
- A handle is 3–16 letters, digits or underscores, plus a random 4-digit number
  (`sam#4821`).
- It is chosen at account creation, right after the age step. It is never pre-filled from
  the email or Google name.
- It is checked against a blocked-word list and can be changed once every 30 days.
- An admin can reset an offensive handle to `athlete#<number>`.

**Defaults:**
- Friends are **on** for every account holder, with every share category on.
- On first use the Friends tab shows one dismissible line: "Friends can see your workouts.
  Change what you share in Settings."
- Turning Friends off hides the athlete from every friend at once but keeps the friend list.

## 2. Age and teen safety

**When:** at account creation.
- The Cognito pool already exists, and its required sign-up fields can't be changed after
  creation. Google sign-in also skips Cognito's form. So the game asks the age itself.
- After the first sign-in, a neutral **birth month and year** screen appears before anything
  else, with no hint of the age needed.
- Until the athlete answers, the API returns `age_required` for every account route.
- Existing accounts are asked on their next sign-in.
- Only the **age band** is kept (`adult`, or `teen` for 13–17), together with the month and
  year it becomes `adult`. The birth date itself is not stored.

**Under 13 (COPPA):**
- The athlete is shown "AeroBeat accounts are for 13 and over. You can keep playing as a
  guest."
- The service deletes the Cognito user and creates no athlete record.
- The browser remembers the answer for 24 hours, so the age can't be immediately re-entered.
- Guest play is unaffected.

**Teens (13–17): locked-down defaults.** "Locked" means the athlete can't turn it on until
they turn 18.

| Setting | Teen |
|---|---|
| Handle search | Locked off. Friend codes and invite links only. |
| Athlete score and trend shared | Locked off. |
| Recent workouts in friends' feed | On, showing only "today", "this week" or "earlier". Never a weekday or time. |
| Reactions | On: a fixed emoji set, with no text. |
| SMS | Not offered. Email only, and only for friend requests. |
| Referral reward | Can invite friends, but no reward is credited (a teen has no billing of their own). |

The band switches to `adult` automatically at the stored month. Defaults don't loosen then:
the athlete has to turn on handle search and score sharing themselves.

This follows the UK Age Appropriate Design Code and recent US state teen-privacy laws: high
privacy by default for minors, and no profiling nudges.

## 3. Data model and API

**Where it lives:**
- **Service:** `aerobeat-bsgen-service`. A new domain module, `src/domain/friends.js`, with
  routes in `src/api/handler.js`, following the pattern of `activity.js` and `playlists.js`.
- **Storage:** `aerobeat-vendor-aws`. One new on-demand DynamoDB table, `aerobeat-social`,
  with keys `pk` and `sk` and a `ttl` attribute. It is created by `ensureTables`, like the
  existing tables.
- **Client:** `aerobeat-web-api` (calls `friends.*`, `community.*`, `notify.*`) and UI in
  `aerobeat-web-ui` / `aerobeat-web-assembly`.

### Records in `aerobeat-social`

| pk | sk | Fields |
|---|---|---|
| `ath#<id>` | `profile` | handle, number, enabled, searchable, share {workouts, streak, week, bests, score}, ageBand, adultFrom, handleChangedAt, notify {email, sms, events, tz}, referredBy? |
| `ath#<id>` | `friend#<otherId>` | since. Written for both athletes in one transaction. |
| `ath#<id>` | `in#<otherId>` / `out#<otherId>` | at, via. A pending request, written to both sides, with a 30-day `ttl`. |
| `ath#<id>` | `block#<otherId>` | at. Stored on the blocker's side only, and never revealed. |
| `ath#<id>` | `summary` | streakDays, lastPlayedDay, week {isoWeek, minutes, songs}, bests {playlistId → {points, at}} (latest 50), recent: the last 20 workouts {eventId, playlist/song, minutes, points, day}, trend (paid): 26 weekly points. Updated on every activity post. Friends read only this item. |
| `ath#<id>` | `react#<eventId>#<fromId>` | emoji (one of 5), at. Stored on the workout owner's side. One reaction per friend per workout, replaceable or removable. |
| `ath#<id>` | `ref#<inviteeId>` | state (`joined` → `paid` → `credited` / `void`), dates, Stripe ids. |
| `code#<CODE>`, `handle#<lower>#<n>`, `invite#<token>` | fixed | athleteId (invites: usesLeft, `ttl` 7 days). |
| `report#<id>` | `report` | reporter, target, reason (fixed list), at, status. |
| `sms#<e164>` | `consent` | athleteId, consent text version, at, ip, method. Kept 5 years after opt-out (proof of consent). |

**Cost and access patterns:**
- The friends view and feed take one query for the friend list (100 friends at most) plus
  one batch read of their `summary` items.
- The feed merges those `recent` lists by time.
- Reactions on your own workouts take one query on your own partition.
- There is no fan-out on write and no table scan. At AeroBeat's scale this costs fractions
  of a cent per athlete per month.

**Community totals** are live today as an hourly cached activity scan (section 8). The
counters below are the **later scaling option**, for when that scan grows expensive, and
would live in the existing `aerobeat-meta` table:
- The weekly counters are `tot#<isoWeek>#global`, `tot#<isoWeek>#cc#<country>` and
  `tot#<isoWeek>#pl#<playlist>`, plus an all-time `tot#all#global`.
- Each activity post atomically adds its minutes, songs and hits.
- A nightly job adds the count of unique athletes, the same way the popularity job does.

**Activity change:** schema v3 adds `hits` (notes hit, used for the punches/notes count) and
`partial` (skips or rewinds). A playlist best counts only when `partial` is false.

### Routes

| Route | Who | What |
|---|---|---|
| `GET /v1/community?window=7d\|30d&playlist=&song=&region=` | anyone | Totals (athletes, plays, minutes, punches, hits), refreshed hourly. Regions with fewer than 50 athletes return `hidden`. Built by the bsgen Lead. |
| `GET /v1/me` | signed in | Adds `ageRequired` and `friends` (own profile view). |
| `PUT /v1/me/age {month, year}` | signed in, once | Sets the age band. Under 13 deletes the account. |
| `GET/PUT /v1/friends/me` | signed in | Handle, on/off, share switches, searchable. |
| `DELETE /v1/friends/me` | signed in | Deletes all friends data, both sides, including invites; keeps the age band. |
| `POST /v1/friends/code/rotate` · `POST /v1/friends/invites` | signed in | New friend code; new invite link (7 days, 10 uses). |
| `POST /v1/friends/requests {code\|invite\|handle}` | signed in | Send a request. Always answers `{sent: true}`. |
| `POST /v1/friends/requests/:athlete/accept\|decline` | signed in | Answer a request. |
| `DELETE /v1/friends/:athlete` · `POST/DELETE /v1/friends/:athlete/block` | signed in | Remove; block or unblock. Blocking also removes the friend, any requests and reactions. |
| `GET /v1/friends` | signed in | Friend list, incoming and outgoing requests, blocked. |
| `GET /v1/friends/view` | signed in | Friends' shared summaries plus the weekly card. |
| `GET /v1/friends/feed` | signed in | Newest 50 workouts of friends and self, with reactions. Opaque workout ids. |
| `PUT/DELETE /v1/friends/feed/:athlete/:workoutId/reaction {emoji}` | signed in, friends only | React with one of `thumbs_up`, `hundred`, `high_five`, `heart`, `fire`, or remove the reaction. |
| `GET /v1/friends/playlist/:id` · `GET /v1/friends/news` | signed in | Friends' bests on a playlist; up to 5 news lines. |
| `GET /v1/friends/referrals` | signed in | Own referrals and free months earned. |
| `GET /v1/me/trends` | paid | Weekly minutes, songs and points over 26 weeks. |
| `GET/PUT /v1/notify/me {email:{event: bool}, tz}` | signed in | Notification settings. Teens: email for friend requests only. |
| `POST /v1/notify/sms/start {phone, consent, tz}` · `POST /v1/notify/sms/confirm {code}` · `DELETE /v1/notify/sms` | adult | SMS double opt-in, and opt-out. |
| `GET /v1/notify/alerts` · `GET /v1/notify/unsubscribe?a=&t=` | signed in / anyone | Pending request count; one-click email unsubscribe. |
| `POST /v1/billing/checkout` | signed in | Adds a 30-day trial for a referred friend's first subscription. |
| `POST /v1/reports` · `GET /v1/admin/reports` · `POST /v1/admin/reports/:id` · `POST /v1/admin/athletes/:id/handle-reset` · `DELETE /v1/admin/athletes/:id/social` | signed in / admin | Moderation. |
| `POST /v1/admin/referrals/run` · `POST /v1/admin/referrals/:invitee/void` | admin | Referral job (also nightly at 07:30 UTC through EventBridge `aerobeat-nightly`) and void. |

### Limits (all server settings)

- 100 friends; 20 pending outgoing requests; 30 requests sent per day.
- 10 code or handle lookups per minute.
- 200 reactions per day.
- One handle change per 30 days.

### Abuse cases

| Case | Handling |
|---|---|
| Request spam | Daily and pending caps apply. A request to someone who blocked you, or who has Friends off, gets the same "sent" response and is silently dropped. |
| Guessing codes and handles | There are about 1 billion codes, lookups are rate-limited and matches must be exact. Unknown and blocked lookups return identical answers. |
| Offensive handles | A word filter, a report button and an admin reset. A reset handle can't be reused. |
| Harassment through reactions | Reactions are a fixed set of five positive emoji, and only friends can react. Removing or blocking a friend deletes their reactions. |
| Faked bests | Bests come only from server-recorded plays. A play is rejected if hits exceed the chart's note count or points exceed its maximum. An admin can void bests. |
| Stalking through the feed | Days are shown as "today", "this week" or "earlier", never times. Each category can be turned off, and the feed is never public. |
| Account deletion | Deletes the profile, codes, handle, invites, both sides of every friendship and request, reactions given and received, and SMS consent (but keeps the consent proof record). Community totals keep the anonymous sums. |

## 4. What friends see

Each category is on by default and can be turned off in **Settings → Account → Privacy**
(also on the Friends tab).

| Category | Shows | Teen |
|---|---|---|
| **Workouts** (feed) | Playlist or song, minutes, points, "today", "this week" or "earlier", plus reactions | as adults |
| **Streak** | "12-day streak": days with at least one completed song | as adults |
| **Weekly minutes** | Minutes and songs, Monday–Sunday UTC | as adults |
| **Playlist bests** | Best total points per playlist and the day it was set | as adults |
| **Athlete score** | The 0–100 score. Paid athletes also show their trend. | locked off |

**Never shared:** motion capture data, calories, the four hidden ratings, input type, email,
real name, country, phone and payment status.

## 5. Comparisons, Home and feed: friendly, not ranked

**Best:** total points for one full play of a playlist. Partial runs don't count. Harder
charts have more notes, so points reflect improvement, and the athlete score already picks
the chart.

**Home (signed in):**
- A **Friends** card sits beside your own progress (athlete score, streak, this week).
- The card shows:
  - the group total ("You and your friends moved 412 minutes this week");
  - up to 2 news lines ("Sam beat your best on Winter Nights", "Ana is on a 20-day
    streak");
  - the newest 3 feed items, with reaction buttons;
  - "See all", which opens the Friends tab.
- With no friends yet, the card shows "Invite a friend": the code, link and QR.
- Guests see "Sign in to add friends" in the same place.

**Your progress (Playlist detail):**
- your last and best;
- **Friends:** up to 3 friends' bests on this playlist ("Sam 48,200 · this week"), with
  "+4 more";
- then the community line.

**Feed:**
- newest first, friends' and your own workouts mixed;
- reactions show as small emoji counts;
- your own workouts show who reacted.

**Weekly card:**
- the group total first;
- then each friend, ordered by most recent play, never by minutes;
- no position numbers.

**There is none of:** rankings, "#3 among friends" or "you dropped a place".

## 6. Referral reward: a free month for both

**Rule:** the inviter earns a free month when the invited friend:
1. creates a **new** account through the inviter's invite link or friend code (within 7 days
   of opening the link, or by entering the code during account setup);
2. **subscribes**;
3. **stays paid for 30 days**, with the first invoice paid and no refund or dispute.

**The invited friend's free month (Derrick, round 3):**
- A friend who joins through an invite gets **their first month free** when they first
  subscribe.
- It is a Checkout `subscription_data.trial_period_days = 30` set only when the athlete has
  `referredBy` and has never had a subscription.
- A trial needs no coupon bookkeeping, and the card is collected up front, so the friend
  rolls into paid automatically.
- The inviter's 30-day clock starts at the friend's **first paid invoice**, which comes
  after the trial. The inviter is therefore credited about 60 days after the friend
  subscribes.
- A friend who cancels during the trial earns the inviter nothing.

**How the inviter is credited (Stripe):**
- **Credit method:** a **customer balance credit** of one month's price ($5), as a Customer
  Balance Transaction.
  - Stripe applies it automatically to the inviter's next invoice.
  - Any remainder carries forward, and credits never expire.
  - It is simpler than coupons, which would stack with other discounts, and works for
    athletes who are already paying.
- **Free inviters:** an inviter who isn't paid yet is still credited. It applies to their
  first invoice if they subscribe, and the game shows "You have a free month waiting".
- **Timing:** a nightly job finds `ref#` items 30 days past the first paid invoice, checks
  that the subscription is still active and the invoice isn't refunded or disputed, then
  credits the inviter.
  - Each credit uses an idempotency key (`referral-<inviteeId>`) so a retry never pays
    twice.
  - The athlete sees "Sam joined. You've earned a free month."
- **Reversal:** a refund or chargeback on the invitee within 60 days posts an equal debit to
  the inviter's balance, and the `ref#` item becomes `void`.

**Abuse rules:**
- The invitee must be a new account that has never had a subscription. Each invitee counts
  once, and `referredBy` is set once and can't be changed.
- **No self-referral:**
  - the invitee's card fingerprint (Stripe `payment_method.card.fingerprint`) must differ
    from the inviter's;
  - the invitee's email must differ from the inviter's once normalized: lower-cased,
    `+tag` removed, and dots removed for Gmail.
- **Caps (approved):** 12 free months per inviter per year, and 3 per calendar month. Both
  are server settings. The invited friend's trial isn't capped, because every new account
  gets at most one trial.
- Teens can invite friends but earn no credit. Credits go only to an adult inviter's own
  Stripe customer.
- An admin can void a referral. The invite and referral state is logged on the `ref#` item.

## 7. Notifications: email and SMS

**Events:**

| Event | In game | Email | SMS |
|---|---|---|---|
| Friend request received | ✓ | ✓ | ✓ |
| Request accepted | ✓ | ✓ | — |
| Reactions on your workouts | ✓ | daily digest | — |
| "Sam beat your best" / streak news | ✓ | weekly digest | — |
| Referral free month earned | ✓ | ✓ | ✓ |

**Defaults:**
- Email is **on** for friend requests and referrals, and **off** for digests.
- SMS is **off** until the athlete opts in.
- Every event has its own switch in Settings.

**Email:**
- Sent through **Amazon SES** from `@aerobeat-workouts.com`; SES is already planned before
  launch. It costs about $0.10 per 1,000 emails.
- Every email has a one-click unsubscribe link (also as a List-Unsubscribe header) and the
  company's postal address (CAN-SPAM).

**SMS: adults only, explicit opt-in.**
- **Consent:**
  - The athlete enters a phone number and ticks an unticked box with this wording: "Text me
    AeroBeat friend alerts. Up to 3 msgs/week. Msg & data rates may apply. Reply STOP to
    cancel, HELP for help. Consent is not required to use AeroBeat."
  - A 6-digit code is sent to the phone. The opt-in counts only once the code is entered
    (double opt-in).
  - The consent record is stored (text version, time, IP) and kept for 5 years. That covers
    the TCPA's 4-year window for lawsuits.
- **Opt-out:**
  - Replying STOP or UNSUBSCRIBE opts the number out; AWS keeps the opt-out list.
  - HELP replies with support contact details.
  - Opting out in Settings works the same way.
  - Changing the phone number needs a new opt-in.
- **Content:**
  - Friend alerts only, never marketing or upgrade prompts.
  - Even so, every alert is treated as needing prior written consent.
  - Messages carry no handle text from other athletes, only "You have a new friend request
    on AeroBeat", so a stranger's handle can't put abusive words into a text.
- **Quiet hours:**
  - Texts go out only between **9 am and 8 pm** in the athlete's time zone, which the game
    reads from the browser and the athlete can change in Settings.
  - Anything outside that window waits until 9 am.
  - The window is stricter than the federal 8 am–9 pm rule and Florida's 8 pm limit for
    calls. Whether quiet hours apply to consented texts is unsettled at the FCC, so the
    stricter window avoids the question.
- **Rate cap:** at most 1 text a day and 3 a week per athlete. Further events go to email or
  in-game.
- **Provider:** recommend **AWS End User Messaging SMS** (formerly SNS SMS). It uses the
  same AWS account, IAM and tag policy as the rest of AeroBeat.
- **Number:** a **toll-free number** for transactional messages. It costs $2 a month and
  needs carrier verification before it can send at volume.
- **10DLC instead:** a $4 one-time brand fee, plus $2 a month for a low-volume campaign or
  $10 for a standard one, plus $1 a month for the number. It needs weeks of vetting.

**SMS cost per message** (US, one 160-character segment):

| Provider | Base | Carrier fee | About |
|---|---|---|---|
| AWS End User Messaging | ~$0.0065 ([AWS pricing](https://aws.amazon.com/sns/sms-pricing/)) | toll-free $0.0025; long code ~$0.003–0.004 | **~$0.009** |
| Twilio | $0.0083 ([Twilio pricing](https://www.twilio.com/en-us/sms/pricing/us)) | $0.0035–0.005 by carrier | ~$0.012 |

**Example:** 10,000 athletes, 15% opted in, about 6 texts a month each. That is about 9,000
texts, or roughly **$80 a month on AWS** plus $2 for the number. The rate cap bounds the
worst case at about $0.12 per opted-in athlete per month.

**Why not web push:** most players won't install the web app, and VR browsers have no push.
In-game alerts plus email cover everyone; SMS is for adults who want it.

## 8. Community totals (slice 1: already live, built by the bsgen Lead)

**What exists** (`aerobeat-bsgen-service` commit `02e1092`, live, E2E 24/24):
- `GET /v1/community?window=7d|30d&playlist=&region=` returns `{athletes, plays, minutes,
  punches}` for global, region and playlist totals.
- `song_play` events accept `punches` and a client-sent `region` (two capital letters).
- Totals come from an activity scan every hour, with the result cached in the popularity
  store. That suits the current scale.
- Totals cover signed-in athletes only, because guests post no activity. That matches
  decision 4.

**Gaps against this design.** These are follow-ups for the bsgen and integration Leads, not
a rebuild:
1. **Per-song totals:** `?song=` is in the bsgen working tree as uncommitted edits by that
   Lead, with a test. It needs committing and deploying.
2. **Country is stored on the event:** it is client-sent and kept with each play. This
   design said it would not be stored. Options:
   - keep it, and change the privacy wording to "stored with your plays";
   - or derive it server-side from CloudFront's viewer-country header, and stop storing it
     once the totals are counters.

   I recommend keeping it for now and correcting the privacy line. Country alone is
   low-risk.
3. **No country opt-out:** add a `prefs.countryOptOut` setting. The client then omits
   `region`, or the server drops it.
4. **No small-country floor:** hide a region with fewer than 50 athletes in the window
   (server-side).
5. **Only one hit count:** totals count `punches` only. Flow plays should send notes hit
   too, so the line can say "notes" for Flow. Either add a `hits` field or treat `punches`
   as hits.
6. **No `partial` flag yet:** it is needed for friends' bests (slice 4), not for totals.

Product behaviour for the UI lines (integration Lead):

- **Playlist detail, Your progress:** "1,240 athletes · 52k punches this week" for this
  playlist. It says "notes" for Flow.
- **Results:** "You added 214 punches to this week's 52,310 worldwide", plus "United States:
  9,800 minutes this week".
- **Home:** an optional one-line ticker: "AeroBeat moved 3,100 hours this week".
- **Signed-in plays only.** Guest plays aren't recorded and aren't counted. Guests still see
  the totals.
- **Country:**
  - Today the client sends it with each play, and it is stored on the event (see gap 2).
    It is used only for the country totals.
  - Settings has a "Count my workouts toward my country" switch, on by default.
  - A country with fewer than 50 athletes this week shows only the global line.

## 9. Paid extras: trend charts and health sync

**Trend charts (recommended now):**
- Weekly minutes, playlist points and athlete score over 26 weeks, built from the
  `summary.trend` field and activity events.
- They appear on Home under your progress and in the Friends tab ("your best vs Sam's over
  time").
- They carry a crown for free athletes.

**Health sync research:**

| Target | From a web app? | What it takes | Cost |
|---|---|---|---|
| **Apple Health** | **No.** HealthKit is an on-device iOS framework with no web or REST API ([Sahha](https://sahha.ai/blog/can-a-web-app-read-apple-health/), [Stack Overflow](https://stackoverflow.com/questions/70797510/how-to-fetch-user-healthkit-data-from-browser-application)). | A small native iOS companion app (for example Capacitor or Swift) that receives workouts from our API and writes them to HealthKit, plus App Store review. | $99 a year Apple developer fee, about 5–8 days to build, and ongoing upkeep |
| **Google Health Connect** | **No.** It is an on-device Android store; there is no cloud API ([Android docs](https://developer.android.com/health-and-fitness/health-connect/comparison-guide)). | A native Android companion app, plus Play review. | $25 one-time fee and about 4–6 days (shared work if built alongside the iOS app) |
| **Fitbit / Google Health API** | **Yes.** The Fitbit Web API was turned off on 2026-11-02 (it now returns `410 Gone`). Its replacement is the cloud **Google Health API**, with OAuth and an `exercise` data point you can write to ([about](https://developers.google.com/health/about), [migration](https://developers.google.com/health/migration)). | Its health scopes are **restricted**. Before verification an app is limited to 100 users; after it, a yearly CASA security assessment is required ([app verification](https://developers.google.com/health/app-verification)). | $500–4,500 a year for the assessment, 2–6 weeks for verification, and about 3 days to build |

**Recommendation:**
1. Ship **trend charts** as the paid extra now.
2. **Defer health sync.** If Derrick wants one, start with the **Google Health API** for
   Fitbit and Pixel Watch athletes:
   - It is the only target reachable from the web.
   - We write a workout session (type, start and end, minutes, estimated calories).
   - Build it under the 100-user unverified limit for a paid beta, then pay for the
     assessment only if uptake justifies it.
3. Apple Health is the one most athletes will ask for. It means a native iOS companion app,
   which is a product decision of its own. A follow-up plan could pair it with Android
   Health Connect in one Capacitor app.

## 10. UX touchpoints (VR and flat, consistent with the menu design)

Everything lives in the theme world and follows the system strip and crown rules. Flat
(webcam) and VR use the same panels; VR focuses with the laser or wrists.

| Where | What |
|---|---|
| **Home** | Friends card next to your own progress (section 5). Guests see "Sign in to add friends". |
| **Account chip → Friends tab** | Your code and **Invite** (link and QR), **Add friend** (code or handle), requests, the feed, the weekly card, the friend list with Remove / Block / Report, and "free month waiting" for referrals. |
| **Playlist detail → Your progress** | Your last and best, friends' bests, then the community line. |
| **Results** | "You beat Sam's best on Winter Nights" or "Sam's best: 48,200", then the community line. Reactions on this run appear here when friends react before you leave. |
| **Settings → Account → Privacy** | Capture opt-out (exists), Friends on/off, the share categories, handle search, the country counting switch. |
| **Settings → Account → Notifications** | The email switches, SMS opt-in (adults), time zone. |
| **First sign-in** | Birth month and year, then the handle. These are the only two new account-creation steps. |

**Entering a code in VR:** a 6-key keypad with the 31 allowed characters.
**Showing your code in VR:** a large code plus a QR code.
**Sharing in flat:** `navigator.share` where available, otherwise copy the link.

**Reactions:** a small row of 5 emoji under each feed item. In VR, focus the row and click.
In-game alerts are a dot on the account chip and the Friends tab, with no pop-ups during
gameplay.

## 11. Privacy policy changes

These are drafts for `aerobeat-website/legal/privacy/index.html`. The change updates the
effective date and shows the in-game notice, as the policy already promises for significant
changes.

1. **Replace** "Popularity is only ever shown as totals across all athletes; we never show
   one person's activity to anyone else" with:
   > Popularity and community totals are only ever shown as totals across many athletes. Your
   > own activity is shown only to athletes you have accepted as friends, as described under
   > Friends.
2. **New section: Friends.**
   > If you have an account, Friends is on by default. Friends you accept can see your handle
   > and, unless you turn them off in Settings: your recent workouts (playlist or song, minutes,
   > points and roughly when), your streak, your weekly minutes, your best score on each
   > playlist and your athlete score. Friends can react to your workouts with emoji. We never
   > show friends your real name, email, phone number, country, calories, movement data or
   > payment status. You can remove or block a friend at any time; blocked athletes are not
   > told. For athletes aged 13–17, handle search and athlete score sharing are always off.
3. **Age** (Children section):
   > When you create an account we ask for your birth month and year. We keep only whether
   > you are 13–17 or an adult, and the month you turn 18. AeroBeat accounts are not available
   > under 13; if you tell us you are under 13 we delete the account immediately. You can
   > still play without an account.
4. **Community totals:**
   > We add your workout minutes and hits to anonymous weekly totals for all athletes and for
   > your country. Your country is recorded with your plays for this purpose only. You can
   > turn off counting by country in Settings.
5. **Notifications:**
   > If you turn on text messages, we keep your phone number and a record of your consent.
   > We text only the friend alerts you chose, between 9 am and 8 pm your time, at most 3 a
   > week. Reply STOP to stop. Messages are sent by Amazon Web Services. Emails include an
   > unsubscribe link.
6. **Referrals:**
   > If you join through a friend's invite, we record who invited you so we can give them
   > a free month if you subscribe; we tell them only that you joined.
7. **Health sync** (only if built):
   > If you connect a health service, we send it your workouts (type, time, minutes and
   > estimated calories). We never read data from it.
8. **What we collect:** add phone number (optional), age band and handle.

**Moderation:**
- Reports use a fixed list of reasons: offensive handle, harassment, cheating.
- The admin queue offers handle reset, voiding bests and suspending an account.
- The policy commits to acting within 72 hours. A weekly watchdog check flags older open
  reports to the Coordinator.

## 12. Test plan, slices and effort

**Test plan (verification standard):**
- Every user-visible slice ships an end-to-end journey against the deployed API and the
  published game, using dev test accounts: adults A, B and C, and teen T. Network steps are
  real, not mocked.
- Visual goldens use a 5% tolerance and are recorded as candidates for Derrick's approval in
  the goldens manifest. They are captured flat and in VR, in Frutiger Aqua.

| Journey | Pass condition |
|---|---|
| **Community totals** (slice 1) | A plays the daily to the end. The global, country and playlist counters each rise by A's minutes and hits. Playlist detail and Results show the new numbers. A guest play leaves the totals unchanged. With country counting off, the country counter doesn't move. |
| **Age at sign-up** | A new account answers as an adult, then picks a handle. T answers 15: search is absent and score sharing is locked. An under-13 answer deletes the Cognito user and creates no record. |
| **Add by code (flat) and invite (VR, emulated)** | B enters A's code and A accepts. C opens A's invite in another browser context and A accepts in VR. |
| **Home and feed** | B plays. A's Home card shows B's workout and "B beat your best". A reacts 🙌. B sees the reaction on the workout. A turns off Workouts: B's feed loses A's items. No friend response contains capture data, calories or ratings (schema check). |
| **Remove, block and limits** | Removing drops both lists. Blocking makes B's request answer "sent" while A sees nothing. The 31st request in a day is refused. Wrong and blocked codes answer identically. |
| **Referral** | Using Stripe test mode and a test clock: C joins through A's invite and subscribes. Checkout shows a 30-day trial. The clock advances past the trial and C's first paid invoice, then 30 more days. A's customer balance shows −$5 and A's next invoice is reduced. Same-card self-referral earns no credit. A refund voids the credit. |
| **Notifications** | Email arrives for a request (SES, real mailbox). SMS double opt-in works with a test number. A text queued at 21:00 local is sent at 9:00. STOP opts out. T is never offered SMS. |
| **Trends (paid)** | A paid account sees 26-week charts; a free account sees the crown. |
| **Deletion** | Deleting A removes A from B's lists, feed, reactions and the playlist view. Community totals are unchanged. |

**Goldens:**
- the Home friends card (empty, guest, with friends);
- the Friends tab with feed and reactions;
- code entry and invite QR, in VR and flat;
- Playlist detail with friends and the community line;
- Results with a friend line;
- the age and handle steps;
- the Notifications settings.

**Unit tests (service):**
- the request state machine;
- transactional both-side writes;
- summary, best and partial rules;
- feed merge;
- reaction rules;
- share filtering and teen locks;
- limits;
- referral state, caps and idempotency;
- the quiet-hours scheduler.

**Slices:**

| # | Slice | Effort | Depends on |
|---|---|---|---|
| 1 | **Community totals:** **live** (bsgen `02e1092`). Remaining gaps 1–5 in section 8 (per-song commit, country opt-out, small-country floor, Flow hits, privacy line) | 0.5 d | Owned by the bsgen and integration Leads; not rebuilt here |
| 2 | **Age and profile:** age step and `age_required`, under-13 delete, handle, `aerobeat-social` table, share defaults, teen locks | 1.5 d | **Done, live 2026-12-01.** bsgen `896ac80`, vendor-aws `eed08d3`/`d62ae9e`, e2e-testing `96966af`. 136 unit tests. Live E2E `aerobeat-vendor-aws/ops/e2e-friends.sh` 23/23. Privacy-policy text moves to slice 5, so it publishes when athletes can see Friends. |
| 3 | **Friend graph:** codes, invites, handle search, requests, remove, block, limits, reports, admin, deletion cascade | 1.5 d | **Done, live.** bsgen `1fcb46b`, vendor-aws `e792250`. TTL on `aerobeat-social.exp`. |
| 4 | **Summaries, feed, reactions, news** | 1.5 d | **Done, live.** bsgen `9b919c3`, plus `707541c` (opaque workout ids: the live E2E caught exact timestamps leaking through activity ids). `GET /v1/me/trends` (paid) is the service half of slice 8. |
| 5 | **Game UI, plus publishing the privacy-policy Friends, Age and Referral text (section 11):** | 3 d | **Built, approved by the integration Lead; merges after 14:00 on 2026-12-02 for 0.1.1.** aerobeat-web-assembly branch `friends-ui` @ `43a28f2`. Contents: the age and handle steps, the Friends tab on the glass kit (a vendored mockup copy behind `kit/adapter.js`, until `src/menu/kit/` ships), the Home card, Your progress, the Results line, and the activity v3 finish event. E2E friends-setup 11/11 and friends 18/18 live; 10 golden candidates. The privacy text is already live. Publishing for review waits on Pico's layout ruling. |
| 6 | **Notifications:** SES email, SMS opt-in, consent records, quiet-hours queue, STOP handling | 2 d | **Service done, live, sending off.** bsgen `cf146e3`, vendor-aws `d49c8e4`. A fix for empty-prefix queries came from the live nightly run. Waiting on Derrick: an SES domain identity with DKIM, SES production access, and a toll-free number with registration. Pico has his steps. Then the providers are wired and the `notify.*.enabled` settings turned on. |
| 7 | **Referral reward:** `ref#` states, nightly credit job, Stripe balance credit and reversal, abuse checks | 1.5 d | **Done, live.** vendor-stripe `cd5b9d5`, bsgen `e545dec`, vendor-aws `0e84ca0`. EventBridge `aerobeat-nightly` (07:30 UTC) runs it. The credit path is unit-tested with a fake clock. Not yet run against Stripe test mode with a test clock (see gaps). |
| 8 | **Trend charts (paid)** | 1 d | 4 |
| 9 | **End-to-end journeys, goldens, docs** (API contract, README) | 2 d | Each slice's own journey ships with it; this is the full-suite run |

**Total:** about 15 days (health sync deferred).

**Evidence so far:**
- Service unit tests: 164/164.
- `aerobeat-vendor-stripe` tests: 7/7.
- Service unit tests (with slice 6): 170/170.
- Live E2E `aerobeat-vendor-aws/ops/e2e-friends.sh`: 62/62 against api.aerobeat-workouts.com.

**Known gaps:**
- The referral credit hasn't been exercised against real Stripe. The live account is the
  only one deployed, so a Stripe test-mode run with a test clock needs a deployment pointed
  at `aerobeat-stripe-test`.
- The live account's webhook event list hasn't been checked for the `invoice.*` events
  the referral doesn't need. It reads invoices directly. Slices 2–4 and 7 are
service-only and can run while the menu UI is built.

**Future, plan only: community challenges.**
- A server setting defines a challenge: a goal ("1,000,000 punches worldwide this week"),
  a window and a reward (a bonus playlist unlocked for everyone, guests included).
- Progress reads the same weekly counters as slice 1, so no new tracking is needed.
- Home shows a progress bar, and Results shows "You added 214".
- It is the purest form of community over competition: everyone wins together.
- It needs a curated bonus playlist per challenge, from the curator Lead.
- Effort is about 1.5 days once slice 1 is live. It needs its own approval.

## 12a. Plan vs code reconciliation (2026-12-01, after the docs gardener's review)

**Fixed in code:** bsgen `d4cb319`, web-api client, website, live E2E 66/66.
- **Activity v3.** `playlist_play` accepts `partial`. The game sends one `playlist_play` at
  the start and a second at the finish, with `completed: true`, `partial` and the total
  `score.points`. Only a finished, non-partial play sets a best, which now works through the
  real route.
- **Teen email:** friend requests only. Teens can't turn on other email.
- **SMS:**
  - An alert goes by SMS *instead of* email.
  - Over the cap, it falls back to email when that email is on.
  - Consent proof gets a 5-year expiry at opt-out.
  - The time zone comes from the browser, with no New York default. SMS start requires it.
- **Self-service delete:** `DELETE /v1/friends/me` removes all friends data, both sides. Only
  the age band stays, so a teen can't re-answer as an adult.
- **Invite links:** self-service delete also removes the athlete's unexpired invite links.
- **CAN-SPAM:** email sends only when the `notify.postalAddress` setting holds the company's
  postal address, which goes in every footer. Derrick fills it in as part of the SES set-up
  steps below.

**Derrick's set-up steps before email and SMS turn on** (Pico has these):
1. SES: a domain identity for aerobeat-workouts.com with Easy DKIM, and its 3 CNAMEs in
   Route 53.
2. SES production access: transactional, opt-in, with unsubscribe.
3. The company postal address: `PUT /v1/admin/settings {"changes":{"notify.postalAddress":"<street, city, state ZIP>"},"reason":"CAN-SPAM"}`,
   or ask an agent to set it.
4. A toll-free number in AWS End User Messaging SMS, plus its registration (1–3 weeks).
5. Then an agent wires the SES and SMS providers and sets `notify.email.enabled` /
   `notify.sms.enabled`.
- **Privacy policy published**, effective 2026-12-02. It covers Friends, age, teen limits,
  invites and free months, and email/SMS. The old "never show one person's activity" line
  is replaced.

**Code is right; plan wording updated:**
- **Five reactions** (Derrick, round 3).
- **Two-sided referral:** the inviter's credit comes about 60 days after the friend
  subscribes.
- **Monthly referral cap:** the 4th waits until next month, not refused.
- **Weekly window** uses the game's 05:00 UTC day boundary.
- **`age_required`** covers only Friends and notification routes. Other features don't need
  an age.
- **Handle** is set in the step after age. The game shows it as required, so Friends shows
  no handle until one is chosen.
- **Routes:** `GET /v1/friends` is the list, `/v1/friends/view` the summaries. The feed
  returns the newest 50.

 (Derrick, 2026-12-01)

1. **Health sync:** deferred. No Google Health beta, and no iOS app plan for now.
2. **SMS:** approved. A toll-free number with a cap of 3 texts a week. Derrick registers
   the number when slice 6 starts.
3. **Referral is two-sided:**
   - The inviter gets 1 free month, banked if they are on the free tier.
   - The invited friend gets their first month free.
   - The inviter's credit is granted 30 days after the friend's first paid invoice.
4. **Referral caps:** 12 a year and 3 a month.
5. **Reactions:** 👍 💯 🙌 ❤️ 🔥. No text.

No open questions remain. Build order: slice 2 (age and profile), then 3, 4, 7, 5, 8, 6
and 9.
