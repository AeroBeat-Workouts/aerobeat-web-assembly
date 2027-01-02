# Theme locks: date- and achievement-locked themes

Status: Installed on Latest after Coordinator GO. Integration confirmed da536df5d / DTcCmeFm (UI 5866ffa) and 355/355 parity. The server Lead deployed 0775c69 and verified both seasonal window formats with a signed request. Installed Guest passed independently (a707, `evidence/locksI`). All 12 Free and Pro journeys passed across two runs. Coordinator accepted the applied New Year’s scene. No RC, Live or physical-headset claim. Fresh QA child `c6590960-6c66-4602-99f8-7687e48dfb5c` reviewed desktop, portrait and emulated Quest. No layout defects; estimated within 5% visually against local references, not a pixel measurement. Excluded mid-fade captures.

Installed evidence under `.review/7kfzg/`: `installed-daily` covers 11 signed-in journeys, `installed-vr` the remaining Pro earned journey after ending the XR session before reload. The initial private Save timed out (503, commit unknown); no retry. After API clearance, five synthetic completion reports used the released Daily ID. Free earned Aero but could not apply. Pro applied Aero and kept it after reload. Jan 2 granted New Year’s but not Winter Holidays. That same Pro applied New Year’s and played a silent local workout in IWER (4,043 → 6,069 ms). All synthetic accounts removed. After #2723 Guest passed, one fresh synthetic Pro captured `installed-13fe3987b/vr-paid-earned-frutiger-aero-new-years-applied.png` before deletion. Reviewer `e3f263d1-f147-4b54-b780-24398afbdd9b` confirmed the applied world is visible. Central panels were still fading, so this separate still proves the scene, not fully settled menu text. Both reviewers received the application and gameplay evidence.

Tracker: pico/session-a370df88-620b-4f59-ba78-ec7648687687, 11 required rows: local-layout, local-route, local-day, guest, free-locked, free-earned, pro-earned, pro-locked, seasonal, latest-layout, new-years-play. Initial pairing 92d858646 + ad17e43; no installed proof yet. Goal cap: Maximum safe integer.
Owner: Task Lead (this session), reporting to Coordinator `pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1`.
Umbrella Bead: `aerobeat-web-assembly-7kfzg`. Surface: Latest only (no RC or Live).

## Current decision and next check

- **Decided by Derrick (Jan 1, 9:26 PM ET):** themes locked behind an achievement are
  **shown, locked**. A circular lock badge sits in the title bar **to the left of** the
  Pro crown. Hovering over or tapping the lock shows which achievement unlocks the theme.
  It must look clearly different from the crown.
- **Decided by Derrick (Jan 2, 8:41 AM ET, relayed by Coordinator):** “Local time is fine.” Use the athlete’s local calendar for seasonal windows. Preserve UTC for historical completions and missing or invalid zones.
- **Acceptance complete:** 11/11 checks (1 source, 2 local build, 8 installed). Regression runner `69934e4cd` uses Daily directly, CSS click coordinates and an explicit XR exit before reload. Slot released. Steward handles the placeholder claims on `rm17m` and `4zbvq`. No additional installed run requested.

### Jan 2 stage finding (rm17m / q9eca)

Problem: on stage dcc0fa312 at 1600×1000 the third visible title looks usable but is inert. New Year's hover and click at (786,690) should show Midnight Mover. Aero body (400,640) after one down click should open its notice.

Evidence: `evidence/locks/visual-7.png` and `visual-16.png` show the third row fading out just below its badge. A second down press moves Aero the last few pixels and enables it. In `theme.js`, geometry rounds down the whole-row count, then paints most of another row. `scroll.js` movingPart disables both targets when not fully contained. This explains both misses better than tooltip overlap or an achievement mismatch. Earlier tests used reveal, which scrolled until enabled and missed this position. The cold desktop scaling issue did not recur.

Result: UI 5866ffa fits three whole cards above the arrows at 1600×1000 without weakening the clipping guard. Test 75fd732e0 failed to find the enabled Aero badge after one down on the old build. After repinning the Git archive (assembly 7683a251d), the same check, Aero body click and unscrolled New Year’s click passed. All nine local Guest journeys passed with a stub daily response, including portrait and emulated Quest. Captures: `.review/7kfzg/build-fit5866/current-guest/`. No separate artwork hint is intended. Fresh QA child `852b0302-7eff-43a5-a83b-acba2c15130b` was verified running and completed a nine-capture review. No clipping or scaling defects remained. The temporary New Year’s hint covers the end of the adjacent Winter Holidays label, not the active title or badges. Accepted as normal tooltip overlap. Independent recheck passed on da536df5d: New Year’s hover and click at (786,686) before scrolling, Aero body at (400,640) after one down. See `evidence/locks3`.

### Jan 2 Pro wording (4zbvq)

The Free plan row and upgrade prompt promised every theme. That conflicted with the earned-theme rule. Assembly `7e9467375` changes only those strings and the welcome message; no billing or entitlement behavior changed. Passed 210 focused host tests plus 15 theme, tier and billing checks. Inspect the Free earned prompt on Latest without entering checkout.

### Jan 2 desktop capture discrepancy (q9eca)

First cold desktop Guest → Settings → Theme → Aero at 1600×1000: the notice, row, preview and navigation appeared roughly double size inside normal frames. The lock was not visible. The interaction test passed because it checks hit targets and canvas text, not final pixels. Do not use that context as a visual baseline. See `.review/7kfzg/current-guest/desktop-guest-locked-frutiger-aero-notice.png`.

The same build rendered correctly with the earlier controls (`check-desktop`) and the unchanged runner (`check-run/current-guest`). Phone, IWER and the other desktop theme samples were clear. Cause unknown; a lock-specific layout fault is less likely because unrelated panels were affected. No code change. Independent QA will capture the first cold desktop context on stage. If it recurs, compare the face canvas with the final frame. Keep local-layout open pending that check.

The revised local build (`7e9467375` + `e046300`) passed all nine Guest journeys with a stub daily. Captures: `.review/7kfzg/build-7e9467375/current-guest/`. The Lead checked the portrait lock row, desktop Aero hover and emulated Quest Winter Visitor notice. Reviewer `112924a8-3317-42d1-af06-972fc76c4957` (verified running, now finished) compared the desktop Aero row, hover, notice and focused card against the lock spec and earlier hover reference. No clipping or scaling issue observed. The hint covers adjacent artwork but leaves labels and badges clear. No change requested. Cold-stage check still pending.

### Jan 2 compatibility diagnosis (mjxtl)

- Problem / observed symptom: API Lead's no-zone GET against 588198a returned seasonal rows that previous Settings rendered as `['', '']` instead of two date ranges.
- Execution path / root cause: `view` now returns catalog `window.fromDate/toDate` only. Earlier `achievementDetail` checks `from/to` and falls through to empty text. The previous patch updated the new client only.
- Evidence / alternatives: the same GET works with cb998c17a, ruling out missing rows. Missing timezone is unlikely: award storage still uses UTC and display fields are independent of the request zone.
- Reproduce / verify: pass both seasonal rows from a no-zone GET to old and new Settings. Check exact UTC starts and exclusive ends as well as recurring inclusive dates, including New Year rollover.
- Corrective action: derive UTC display fields from catalog dates at response time only. Keep local award logic unchanged. Remaining uncertainty: both consumer versions need a recheck before deployment.

- Result: pushed service 0775c69. All 12 achievement cases passed, including both date shapes on the same no-zone GET. Full suite: 647 passing, 18 failing, plus four TAP failures; failure names unchanged from baseline. API Lead recheck requested, no deployment.
- q9eca coder `22cd6b98-711e-4ad3-a27a-f5510b9846bd` verified running, finished browser controls. Parent integrated and pushed `f21e27ba0` (tests only; stage pin stays cb998c17a). Nine offline Guest journeys passed on the current paired build with a stub daily and no auth overrides. All three notices, links, target card pulses and destination labels passed on desktop, portrait and IWER. Screenshots: `.review/7kfzg/current-guest`. Run `node scripts/e2e-theme-locks.mjs --guest OUTPUT` then `--run-owned OUTPUT` after clearance with AWS profile aerobeat and AEROBEAT_VENDOR_ROOT pointing at `.review/7kfzg/vendor` (isolated c09f254 with dependencies). No signed-in or installed execution yet.

## Goal

Make the four themes behave like real rewards on Latest: Aqua is free for everyone;
Frutiger Aero, Winter Holidays and New Year's unlock from the athlete's real server
award records; Pro is still needed to equip a non-default theme.

## What exists today (Latest a26acef3b / UI 8a7e4be)

- Server (`aerobeat-bsgen-service`): `GET /v1/me/achievements` already returns
  `earnedThemeIds`, `canEquipRewards` and each achievement's `earnedAt`, `reward` and
  seasonal `window`. Awards come from durable, retry-safe workout completions
  (`POST /v1/activity`, `context:"workout"`, `completionId`). Windows are UTC today.
- Host (`aerobeat-web-assembly`): already sends workout completions with
  `completionId`; reads `/v1/me/achievements` for Settings → Achievements and the icon
  picker. Settings → Theme (`themesView`) ignores awards: every row `locked:false`, only
  the Pro switch lock. The old `settings-rewards` page is hard-coded `unavailable`.
- UI (`aerobeat-web-ui`): `crownBadge` draws the Pro crown; `theme.js` has only a
  Pro lock on Switch; `theme-collection.js` holds a stale text-only catalog.
- Lead 4e22 is changing phone-portrait Settings → Theme (one panel, tap applies).
  This plan builds on that result; it does not redo the layout.

## States (each needs a review screenshot on Latest)

| State | Title bar | Tap on theme | Tap/hover on lock |
|---|---|---|---|
| Earned + Pro | normal | applies theme | — |
| Earned, not Pro | darkened, crown right | Pro notice (existing) | — |
| Achievement-locked | darkened, lock badge | unlock notice | unlock notice |
| Achievement-locked + not Pro | darkened, lock badge left of crown | unlock notice | unlock notice |
| Date-locked (outside window) | darkened, lock badge | unlock notice with dates | same |
| Guest | as above using no awards: all but Aqua locked | unlock notice + "sign in to earn" | same |

Unlock notice: achievement name, how to earn it (e.g. "Complete 5 workouts" or
"Do any workout Dec 28 – Jan 2"), progress when known ("3 of 5"), and a **View
achievement** link that opens Settings → Achievements scrolled to and highlighting that
achievement (existing `selected`/`animate` card state). Phone portrait: notice is a small
sheet inside the central panel. Desktop: popover on hover, same panel on click. VR:
shown on ray hover and trigger; same text, legible at Quest 2 size.

## Tasks

### 1. Server: local-time windows and equip rule — `aerobeat-web-assembly-mjxtl`
Repo `aerobeat-bsgen-service` (+ deploy via existing vendor-aws path, coordinated by bb75).
- Evaluate Winter Visitor / Midnight Mover against the completion's local date.
  Send the browser time zone (`tz`) on workout activity, falling
  back to UTC. Store the local date on the completion row at write time so later reads
  are stable. Report `window` as local dates (`{fromDate:"12-28", toDate:"01-02"}`).
- No change to counting rules, no new routes. Extend `test/achievements-http.test.js`
  with zone-boundary cases (e.g. 11:30 PM ET on Jan 2 counts; 12:30 AM ET Jan 3 does not).
- Files: `src/domain/achievements.js`, activity handler, README section.

### 2. UI kit: lock badge, unlock notice, Achievements focus — `aerobeat-web-assembly-rm17m`
Repo `aerobeat-web-ui`.
- `lockBadge(g,cx,cy,r)` in `menu-kit/kit.js`: white disc like `crownBadge`, with a
  lagoon/ink padlock (not gold) so it reads differently from the crown.
- `ThemeRecord` gains optional `lock:{achievementId,name,howTo,progress?}` and
  `proLocked:boolean`. Title bar draws lock (left) and crown (right), vertically centred
  with the name; darkened when either applies.
- Tap/hover on a locked row or its badge raises the unlock notice with a
  `viewAchievement(id)` action. `createSettingsAchievementsScreen` accepts an initial
  `focusId` that scrolls to and pulses that card.
- Delete the stale `theme-collection.js` text catalog (server is the source of truth).
- Checks: `validate-menu-kit-api.js` cases for each state; local real-route screenshots.

### 3. Host wiring — `aerobeat-web-assembly-4zbvq`
Repo `aerobeat-web-assembly`.
- On Settings → Theme, read `/v1/me/achievements` (same owner/route guard as
  `readSettingsAchievements`). Map each theme: earned if in `earnedThemeIds`; else
  `lock` from the achievement whose `reward.id` matches. Aqua always earned.
  `proLocked = !canEquipRewards` (falls back to tier for Guest).
- Guest or failed read: every non-Aqua theme locked. Only guests see the sign-in hint.
  Never infer awards or clear a saved choice on an unknown read.
- `selectThemeRow` refuses locked themes (server truth), then existing Pro check.
- Saved choice of a theme no longer equippable falls back to Aqua (existing rule).
- View achievement link navigates to `settings-achievements` with `focusId`.
- Remove the dead `settings-rewards` route.
- Checks: `integration-theme-picker.test.js` cases for each state.

### 4. E2E on installed Latest — `aerobeat-web-assembly-q9eca`
Repo `aerobeat-web-assembly` (Playwright against `/review/latest-game/`; IWER for VR).
Synthetic accounts only, created and cleaned up by the test (existing
`ops/e2e-achievements-installed.mjs` pattern). Cases:
1. Guest: Aqua usable; three themes show lock; notice shows "sign in"; link opens Achievements.
2. Free, 0 workouts: Aero achievement-locked + crown; notice "0 of 5"; link opens the
   Aero card highlighted.
3. Free with Aero earned: Aero shows crown only (Pro-locked), no lock badge.
4. Pro with Aero earned: tap applies Aero; reload keeps it.
5. Pro without awards: lock badge only; tap shows notice, does not apply.
6. Date window: check awards against the server completion timestamp in the athlete's zone. A Jan 2 workout earns New Year's; Jan 3 earns neither. Winter Holidays unlocks Dec 18–26. Check the dates in the installed notices. Local service tests cover both sides of each boundary with the existing `now` seam.
7. Jan 2 Coordinator addition for i176z.1 (one more required row): before cleanup, use the same synthetic Pro account to select and apply earned New Year's in IWER. Capture the applied scene and two advancing gameplay clock samples using a silent local library workout. Send to the Coordinator and `pico/session-f68f86c2-3be7-4e7a-af0b-65670940c67e`. Winter stays locked. No backdating. The integrated game alone is in scope, not the standalone demo.

Test-only commit `2289539f4` leaves the product stage unchanged. Local Guest Aqua verified the silent import and gameplay path at 4,021 and 6,037 ms (`.review/7kfzg/build-7e9467375/frutiger-aqua-play-*.png`). This is not installed New Year's evidence.

For cases 1–6, screenshots per state in phone portrait, desktop and IWER; 5% tolerance against the
approved Latest captures; goldens stay candidates until Derrick accepts.

### 5. Documentation — `aerobeat-web-assembly-vr519`
Updated service README (0775c69), web-ui contract docs (e046300 branch) and assembly menu README (4d9d71bba). Docs gardener `pico/session-3dcba385-b2c1-43e4-b95b-ed399fffd16b` confirmed player guidance and UTC corrections in Themes and Theme Kit and Generated Chart Service API are queued under `wjgrk` (#1736) for Jan 2 at 3:36 PM ET. Not yet published. Latest only, not Live.

## Order and dependencies
Tasks 2 and 3 passed local interaction checks. Stage them while task 1 proceeds and recheck desktop layout on a cold start. Server deployment and game timezone transport are both required before installed local-date acceptance in task 4. Then complete documentation.

## Original recommendations (current decisions above take precedence)
1. **Date windows: local time (recommended)** vs UTC. Local matches what athletes see
   on their calendar ("New Year's Eve" means their midnight). Cost: small server change
   plus boundary tests. UTC needs no server change but can unlock/lock mid-evening in the
   US.
2. **Guests: show the lock and "sign in to earn" (recommended)** rather than a Pro-style
   prompt only.
3. **Lock badge colour: lagoon-blue padlock on white disc (recommended)**, so it is
   distinct from the gold crown.

## Non-goals (YAGNI)
No new achievements, no client grant route, no backfill of past awards, no animations
beyond the existing card pulse, no RC/Live.

## Jan 2 staging handoff and local time

Assembly `8558002fb` + web-ui `e046300` passed 42 focused tests and 19 local Guest states (six achievement destinations) in `.review/7kfzg/paired-e046300`. UI coder a7f525d7-93d5-46db-b50f-d88a4e7c4a40 enlarged VR discs, wrapped dates and kept the hover hint clear of the preview. Fresh reviewer 5c04170f-55aa-466e-8a6c-9c861aabc666 inspected seven stills and three summaries. No wrong target or obscured controls; check the Aero hint's proximity to adjacent artwork on stage. Both workers were verified running and have finished. No installed, physical Quest, pulse or offscreen-scroll claim.

Task 1: API `588198a` on `b9a331d` saves the first local completion day and returns inclusive annual month-day ranges. The existing handler accepted `tz`, but the host omitted it. Host coder 66cfa5af-18cc-490f-b8b1-7544512b12ee (verified running, finished) added transport and date labels in `cb998c17a`. Requested this follow-up in staging. Host passed 210/210 focused checks under Tokyo time. Server passed all 11 achievement cases including New York/Tokyo boundaries, legacy dates, invalid zones and changed-zone retries. The full service runner went from 645 to 646 passing with the same 18 unrelated failures and four additional unchanged TAP failures. API Lead has the patch for review only. Next: installed test implementation and staged review; no publication authorized.

## Jan 2 local verification

The assembly now pins web-ui ad17e43 (ff4e3704e). Guest seasonal links previously pointed to absent cards. Coder 9520006f-c00a-43a2-b7f1-91d0a0383eee (verified running, now finished) reused the guest lock descriptions and tested all three targets. Assembly b0f805817 pushed; 42/42 focused tests passed and production build succeeded. QA 086d6123-d0c9-4aef-8b15-28411c5a11b0 (verified running) reviews the 28 local UI captures separately from the paired Guest route. The UI-only run supplies data and intercepts navigation, so cannot prove an account state or a destination.

## History
- 2027-01-01 1:33 PM ET: assignment from bb75. 9:26 PM ET: Derrick chose shown-locked
  with lock badge left of crown. Plan drafted.
- 2027-01-01 11:00 PM ET checkpoint. Task 3 host wiring pushed: assembly `feat/7kfzg-theme-locks` 92d858646 (host tests 41/41; pre-existing failures unchanged, 30→29). Task 2 web-ui pushed: web-ui `feat/7kfzg-theme-locks` 9a74358 (3abdfac badge/notice/focus, ad17e43 VR notice on list panel); menu-kit validators pass; 28 local-build screenshots from 3abdfac in web-ui `.plans/evidence/7kfzg/`. Pico build freeze until after Jan 2 Daily (disk). Resume: in the single checkout `.review/7kfzg/game`, `./build.sh ad17e43 && ./run-all.sh dist-ad17e43 <dir>` (fixture Winter dates fixed to Dec 18 – Dec 26), fresh reviewer on those shots, then pin web-ui in the host branch, local real-route check, ask bb75 for Latest GO via 81cf. Open: VR badge ~10 px in emulated eye (real Quest check); desktop hover hint overlaps preview text slightly. mjxtl waits on Derrick (default local).
