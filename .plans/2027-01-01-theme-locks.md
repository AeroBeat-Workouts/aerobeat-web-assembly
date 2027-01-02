# Theme locks: date- and achievement-locked themes

Status: APPROVED by bb75 (Jan 1, 9:34 PM ET). Tasks 2 and 3 pushed on feat/7kfzg-theme-locks; builds frozen on Pico until after the Jan 2 Daily. Task 1 waits for the date-window answer (default local time). Server deploy: a647. Latest installs: 81cf with a GO from bb75 each.
Owner: Task Lead (this session), reporting to Coordinator `pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1`.
Umbrella Bead: `aerobeat-web-assembly-7kfzg`. Surface: Latest only (no RC or Live).

## Current decision and next check

- **Decided by Derrick (Jan 1, 9:26 PM ET):** themes locked behind an achievement are
  **shown, locked**. A circular lock badge sits in the title bar **to the left of** the
  Pro crown. Hovering over or tapping the lock shows which achievement unlocks the theme.
  It must look clearly different from the crown.
- **Open for Derrick:** date windows in UTC or the athlete's local time.
  Recommendation: **local time** (see Decisions).
- **Next acceptance check:** after approval, the web-ui lock badge renders in a local
  build of the real Settings → Theme route in phone portrait, desktop and emulated Quest.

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
- If local time is chosen: evaluate Winter Visitor / Midnight Mover against the
  completion's local date using the time zone the client already sends (`tz`), falling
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
- Guest or failed read: every non-Aqua theme locked; notice says sign in to earn.
  Never guess awards on the client.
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
6. Date window: a real workout posted now (Jan) — outside both windows after Jan 2 —
   leaves Winter/New Year's locked; a server-side test clock (existing `now` seam in
   local service tests) covers the inside-window and zone-boundary cases. Installed test
   checks the notice shows the right dates.
Screenshots per state in phone portrait, desktop and IWER; 5% tolerance against the
approved Latest captures; goldens stay candidates until Derrick accepts.

### 5. Documentation — `aerobeat-web-assembly-vr519`
Update bsgen-service README (windows), web-ui theme contract docs, assembly menu README,
and `aerobeat-docs` player-facing themes/achievements page (via docs gardener Lead).

## Order and dependencies
1 and 2 run in parallel → 3 → put on Latest via integration Lead → 4 → 5.
Server deploy (1) is needed before 4 can pass for local-time windows; if UTC is chosen,
task 1 shrinks to README only.

## Decisions for Derrick (via bb75)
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

## History
- 2027-01-01 1:33 PM ET: assignment from bb75. 9:26 PM ET: Derrick chose shown-locked
  with lock badge left of crown. Plan drafted.
- 2027-01-01 11:00 PM ET checkpoint. Task 3 host wiring pushed: assembly `feat/7kfzg-theme-locks` 92d858646 (host tests 41/41; pre-existing failures unchanged, 30→29). Task 2 web-ui pushed: web-ui `feat/7kfzg-theme-locks` 9a74358 (3abdfac badge/notice/focus, ad17e43 VR notice on list panel); menu-kit validators pass; 28 local-build screenshots from 3abdfac in web-ui `.plans/evidence/7kfzg/`. Pico build freeze until after Jan 2 Daily (disk). Resume: in the single checkout `.review/7kfzg/game`, `./build.sh ad17e43 && ./run-all.sh dist-ad17e43 <dir>` (fixture Winter dates fixed to Dec 18 – Dec 26), fresh reviewer on those shots, then pin web-ui in the host branch, local real-route check, ask bb75 for Latest GO via 81cf. Open: VR badge ~10 px in emulated eye (real Quest check); desktop hover hint overlaps preview text slightly. mjxtl waits on Derrick (default local).
