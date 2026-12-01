# AeroBeat friends and community totals: design

Status: **DRAFT for Derrick's review, 2026-12-01. Nothing is built.** Owner: friends design
Task Lead under the AeroBeat Coordinator (Pico, session-43415b9f). Builds on
`2026-12-01-menu-design.md` (screens), `gambit-bsgen/.plans/2026-12-01-aerobeat-tiers-v2.md`
(accounts, tiers, activity profile), `2026-12-01-athlete-score.md` (the rating) and
`2026-11-30-aerobeat-verification-standard.md` (tests).

## Summary

- **The point is encouragement, not ranking.** Friends see each other's streaks, weekly
  minutes and playlist bests. The game says things like "Sam beat your best on Winter
  Nights" and "You and your friends moved 412 minutes this week". There are no ranked
  boards, no position numbers and no global "top athletes" list.
- **Community totals ship first.** "1,240 athletes · 52k punches this week" needs no
  friends system: it is a sum over plays the service already records. It can ship in about
  1.5 days, before any friend work.
- **Adding a friend:** share your **friend code** (`K7QM-2P`) or an **invite link / QR
  code**. Search is an exact handle match only (`sunny_sam#4821`), never a browse or
  partial search.
- **Names:** athletes pick a **handle**. Real names, emails and the Google profile name
  are never shown to anyone.
- **Privacy-first default:** friends are **off** until the athlete turns them on. Turning
  them on asks which categories to share. Each category is a separate switch, and the
  athlete can change it at any time.
- **No messaging, no free-text comments, no photos.** The only text an athlete writes is
  their handle, which is word-filtered. That removes most of the moderation and child-safety
  risk.
- **Never shared:** motion capture data, calories, the hidden ratings and account details.
- **Tiers:** friends are **free** for every signed-in athlete (recommended). Guests see
  community totals but have no friends. Paid adds longer history, like the rest of the game.
- **Age:** accounts stay 13+. Under-18 athletes get stricter settings: no handle search,
  invites only, and athlete score never shared.
- **Effort:** about 9 days in 6 slices. Slice 1 (community totals) is independent.

## 1. Adding friends

| Way | How it works | Why |
|---|---|---|
| **Friend code** (primary) | Each athlete has a short code, 6 characters with no look-alikes (no 0/O, 1/I/L), shown as `K7QM-2P`. The other athlete types it. They can make a new code at any time, and the old one stops working. | Works in VR with a 6-key entry, same pattern as the sign-in device code. Nothing is discoverable. |
| **Invite link and QR** | `aerobeat-workouts.com/f/<token>`. Opening it while signed in sends a friend request to the inviter, who accepts. A link is valid for 7 days and up to 10 uses (settings). | Easiest share from a phone (text, chat). The QR works from VR: point a phone at the headset view. |
| **Handle search** (adults only) | Exact match on the full `handle#1234`. One result or none. Athletes can turn it off; it is always off under 18. | Lets friends who know each other's handle connect without a code. No partial search, so it can't be used to browse. |

Every route ends in a **request**, which the other athlete accepts or ignores. Nobody is
added without consent.

**Names: handles, never real names.**
- A handle is 3–16 letters, digits or underscores, plus a random 4-digit number. Two
  athletes can both be `sam`, as `sam#4821` and `sam#0193`.
- Handles are checked against a blocked-word list (the playlist check list, extended) and
  can be changed once every 30 days.
- The athlete chooses it when they first turn on friends. It is not pre-filled from the
  email or Google name.
- An admin can reset an offensive handle to `athlete#<number>`.

**Privacy-first defaults.**
- Friends are **off** for every account until the athlete opens Friends and turns them on.
- The first-run screen shows the share switches below. The low-risk ones are pre-checked:
  streak, weekly minutes and playlist bests. Recent workouts and athlete score are not.
- An athlete with friends on and nothing shared still appears as a friend, with "Not
  sharing activity" shown.
- Turning friends off hides the athlete from all friends at once, but keeps the friend list.
  Turning it on again restores it.

## 2. Data model and API

### Where it lives
- **Service:** `aerobeat-bsgen-service` (domain `src/domain/friends.js`, routes in
  `src/api/handler.js`), same pattern as `activity.js` and `playlists.js`.
- **Storage:** `aerobeat-vendor-aws`, one new DynamoDB table **`aerobeat-social`**
  (`pk`, `sk`, on-demand billing, `ttl` attribute), created by `ensureTables` like the others.
- **Client:** `aerobeat-web-api` gets `friends.*` and `community.*` calls; the UI lives in
  `aerobeat-web-ui` and `aerobeat-web-assembly`.

### Records in `aerobeat-social`

| pk | sk | Fields | Notes |
|---|---|---|---|
| `ath#<id>` | `profile` | handle, number, enabled, searchable, share {streak, week, bests, recent, score}, ageBand (`adult`/`teen`), handleChangedAt | One per athlete with friends turned on. |
| `ath#<id>` | `friend#<otherId>` | since | Written for **both** athletes in one transaction. |
| `ath#<id>` | `in#<otherId>` / `out#<otherId>` | at, via (`code`/`link`/`search`), `ttl` 30 days | A pending request, written to both sides. It expires if ignored. |
| `ath#<id>` | `block#<otherId>` | at | Only on the blocker's side. The blocked athlete is never told. |
| `ath#<id>` | `summary` | streakDays, lastPlayedDay, week {isoWeek, minutes, songs}, bests {playlistId → {points, at}} (latest 50), recent (last 10 plays: playlist, song, minutes, day), scoreTrend (paid only: 12 weekly points) | Updated on every `POST /v1/activity`. Friends read this item only, never the raw activity. |
| `code#<CODE>` | `code` | athleteId | Lookup for friend codes. |
| `handle#<lower>#<number>` | `handle` | athleteId | Uniqueness and exact search. |
| `invite#<token>` | `invite` | athleteId, usesLeft, `ttl` 7 days | Invite links. |
| `report#<id>` | `report` | reporter, target, reason (fixed list), at, status | Moderation queue. |

**Reading a friend view** is one query for the friend list (≤100 rows) plus one batch read of
their `summary` items (≤100 per batch). There is no fan-out on write and no scan. At
AeroBeat's scale this costs fractions of a cent per athlete per month.

**Community totals** use `aerobeat-meta`:
- `tot#<isoWeek>#global`, `tot#<isoWeek>#cc#<country>` and `tot#<isoWeek>#pl#<playlist>`:
  minutes, songs and hits (punches in Boxing, notes in Flow). These are atomic `ADD`s on
  each activity post.
- A nightly job adds **unique athletes** to the same items, from the activity events
  (as the popularity job already does). The "athletes" number therefore lags by up to a day.
- An all-time item `tot#all#global` is kept the same way.

**Activity change:** activity events gain one field, `hits` (the number of notes hit),
schema v3. Today they carry points and accuracy but not a hit count.

### Routes

| Route | Who | What |
|---|---|---|
| `GET /v1/community?scope=global\|country\|playlist:<id>` | anyone | This week and all-time: athletes, minutes, hits. Cached 5 minutes. |
| `GET /v1/friends/me` · `PUT /v1/friends/me` | signed in | Own profile: turn on/off, handle, share switches, searchable. |
| `POST /v1/friends/code/rotate` | signed in | New friend code. |
| `POST /v1/friends/invites` | signed in | New invite link and QR payload. |
| `POST /v1/friends/requests {code \| invite \| handle}` | signed in | Send a request. |
| `POST /v1/friends/requests/:athlete/accept` · `/decline` | signed in | Answer a request. |
| `DELETE /v1/friends/:athlete` | signed in | Remove a friend (both sides, silent). |
| `POST /v1/friends/:athlete/block` · `DELETE …/block` | signed in | Block or unblock. Blocking also removes the friend and any pending requests. |
| `GET /v1/friends` | signed in | Friends with their shared summaries, plus pending requests. |
| `GET /v1/friends/playlist/:id` | signed in | Friends' bests on one playlist (for Playlist detail). |
| `GET /v1/friends/news` | signed in | Up to 5 lines for Home and Results, computed at read time (see 4). |
| `POST /v1/reports {athlete, reason}` | signed in | Report a handle. |
| `GET /v1/admin/reports` · `POST /v1/admin/athletes/:id/handle-reset` | admin | Moderation. |

### Limits (all server settings)
- 100 friends; 20 pending outgoing requests; 30 requests sent per day.
- 10 code or handle lookups per minute, per athlete.
- Invite links: 7 days and 10 uses.
- One handle change per 30 days.

### Abuse cases

| Case | Handling |
|---|---|
| Request spam | Daily and pending caps. Requests to an athlete who blocked you, or who has friends off, return the same "sent" response and are silently dropped, so blocking can't be detected. |
| Guessing codes and handles | 6 characters give 1 billion codes. The per-minute lookup limit and exact match only (no partial search) make guessing pointless. Unknown and blocked lookups return the same answer. |
| Offensive handles | Word filter on save, report button, admin reset. A reset handle can't be reused. |
| Harassment | Block is immediate and two-way: neither athlete sees the other again, including in news. No messaging exists to harass with. |
| Faked bests | Bests come only from server-recorded activity. A play is rejected if hits exceed the chart's note count or points exceed the chart's maximum. An admin can void an athlete's bests. Friends are people you chose, so a cheater mostly fools themselves. |
| Ex-friend stalking ("when did they last play?") | Sharing is per category, and recent workouts are off by default. Days are shown as "today", "this week" or "earlier", never times of day. |
| Account deletion | Deleting an account deletes its profile, code, handle, invites and both sides of every friend and request item. Community totals stay as anonymous sums. |

## 3. What friends see

Each item below is a separate share switch. Anything not switched on is never sent to friends.

| Category | Default | Shows |
|---|---|---|
| **Streak** | on | "12-day streak" (days with at least one completed song). |
| **Weekly minutes** | on | Minutes and songs this week (Monday to Sunday, UTC). |
| **Playlist bests** | on | Best score per playlist and the day it was set. |
| **Recent workouts** | off | The last 10 plays: playlist or song, minutes, and "today", "this week" or "earlier". |
| **Athlete score and trend** | off; never available under 18 | The 0–100 athlete score. For paid athletes, also their 12-week trend. |

**Never shared, with no switch:** capture data (motion), calories, the four hidden ratings,
the input type (webcam or VR), email, real name, region and payment status.

## 4. Comparisons: friendly, not ranked

**Which number counts as a "best".** The athlete score picks a harder chart as you improve,
so accuracy settles near 85% for everyone and doesn't make a fair comparison. Points do:
harder charts have more notes, so more points means more and harder notes hit. A playlist
best is the **total points across the playlist's songs in one full play** (skipped or
rewound runs, marked partial in Results, don't count). See open question 3.

**News lines** (`GET /v1/friends/news`), at most 5 and newest first:
- "**Sam** beat your best on **Winter Nights**" (a friend's best this week is above yours on
  a playlist you've both played).
- "You beat **Sam**'s best on **Winter Nights**".
- "**Ana** is on a 20-day streak".
- "You and your friends moved **412 minutes** this week". This group total is always shown
  when at least one friend shares weekly minutes.
- "**Jo** played today's daily". This line needs Recent workouts on.

**Weekly card** (Friends panel):
- The group total sits at the top.
- Below it is each friend's minutes, sorted by **who played most recently**, not by
  minutes, with no position numbers.
- Your own row is always first.
- It reads as "who's moving", not a podium.

**There is none of:** global or regional athlete rankings, "you are #3 among friends",
or losing a position.

## 5. Community totals (can ship before friends)

- **Playlist detail, Your progress:** "1,240 athletes · 52k punches this week" for this
  playlist. It says "notes" for Flow and "punches" for Boxing.
- **Results:** "You added 214 punches to this week's **52,310** worldwide" and "**United
  States**: 9,800 minutes this week".
- **Home:** an optional one-line global ticker under the daily hero: "AeroBeat moved
  3,100 hours this week".
- **Region, privacy-first:**
  - The country comes from the request (the CDN's viewer-country header) only to pick which
    counter to add to.
  - It is **not stored** on the athlete or the activity event.
  - Settings has an "Count my workouts toward: [country] / Don't count by region" switch.
  - Country is the only region level: no states or cities. Small numbers are risky, so a
    country with fewer than 50 athletes this week shows only the global line.
- **Guests:** they see totals but don't add to them, because guest plays aren't recorded.
  See open question 4.

## 6. Tiers: recommend friends free

| Option | For | Against |
|---|---|---|
| **Free for signed-in athletes (recommended)** | Friends pull people in and give a reason to sign up. Free athletes all play the same daily, which is the perfect thing to compare. Costs are tiny. | Not a direct revenue lever. |
| Paid only | One more Premium reason. | Most of your friends can't join, so the feature dies. It also conflicts with "no nagging". |

**Recommendation:**
- Basic friends (add, streaks, weekly minutes, bests, news) are free, with no crown.
- Paid adds what paid already means elsewhere: **history and trends**. That is the 12-week
  score trend and "your best vs Sam's over time".
- Friends naturally compare on archive playlists only when both athletes are paid, since
  only paid athletes can play the archive.
- Guests have no friends feature. They see one line, "Sign in to add friends", using the
  same account chip copy pattern.

## 7. UX touchpoints (VR and flat, consistent with the menu design)

Everything below lives in the theme world and follows the system strip and crown rules. Flat
and VR use the same panels. VR uses the laser or wrist to focus, as in the gameplay panel.

| Where | What |
|---|---|
| **Account chip → Friends** | A Friends tab in the Account panel (system strip). It holds the on/off switch, handle, share switches, your friend code and **Invite** (link + QR), **Add friend** (code entry or handle), requests, the friend list with the weekly card, and Block / Remove / Report on each friend. |
| **Home** | Under the daily hero: up to 2 news lines, or "Add friends to see their progress" once. There is no badge or count nag. |
| **Playlist detail, right column (Your progress)** | Your last and best, then **Friends:** up to 3 friends' bests on this playlist ("Sam 48,200 · Tue", "+4 more"), then the community line. |
| **Results** | After calories and streak: "You beat **Sam**'s best on Winter Nights" (or "Sam's best: 48,200"), then the community line. Play again and Home stay where they are. |
| **Settings → Account → Privacy** | Capture opt-out (exists), the Friends on/off and share switches (the same controls as the Friends tab), and "Count my workouts toward my country". |

**Entering a code in VR:** a 6-key on-screen keypad with only the 31 allowed characters.
**Showing your code in VR:** large code plus QR, like the sign-in device code screen.
**Invite in flat:** the native share sheet where available (`navigator.share`), otherwise
copy the link.

**Notifications:** in-game only (news lines and a dot on the Friends tab for pending
requests). There are no emails or push notifications in v1.

## 8. Privacy policy, moderation and safety

**Privacy policy changes** (`aerobeat-website/legal/privacy/index.html`):
1. **Correct the current promise.** The current wording says "we never show one person's
   activity to anyone else". That becomes: "unless you turn on Friends and choose to share
   it with athletes you have accepted as friends".
2. **New "Friends" section:**
   - what a handle is;
   - the share categories and defaults;
   - that you control them;
   - what is never shared;
   - how blocking and removal work;
   - that the data is deleted with your account.
3. **Community totals:** we count anonymous totals by country, and the country isn't
   stored with your account. You can opt out of regional counting.
4. **Children and teens:** the age rules below.

Update the effective date and show the in-game notice for significant changes, as the
policy already promises.

**Age policy:**
- **Under 13: no account** (unchanged; COPPA). They can still play as guests.
- **Age question:** turning on Friends shows a neutral birth month and year question once,
  with no hint of the answer needed. Only the band (`teen`/`adult`) is kept. Answering under
  13 shows "Friends aren't available" and does not create a profile. Account deletion is
  handled under the existing policy.
- **13–17 (`teen`), strictest defaults that can't be loosened:**
  - not searchable by handle (friend codes and invite links only);
  - athlete score is never shared;
  - recent workouts are off by default;
  - news never names a day of the week.
- This matches the direction of the UK Age Appropriate Design Code and recent US state
  teen-privacy laws: high privacy by default, and no profiling-based nudges.
- **Why there's no chat:** it is the biggest single source of child-safety risk and moderation
  cost. Handles are the only user text.

**Moderation:**
- **Report reasons** are a fixed list: offensive handle, harassment, cheating.
- **Admin queue:** `GET /v1/admin/reports`, with handle reset, bests void and an account
  suspend flag.
- **Response target:** 72 hours in the policy. A weekly watchdog check flags any open
  report older than that to the Coordinator.

## 9. Test plan (verification standard)

Every user-visible slice ships an automated end-to-end journey against the deployed API and
the published game, run as dev test accounts (A, B, C and a teen account T). Network steps are
real, not mocked.

| Journey | Steps and pass condition |
|---|---|
| **Community totals** | Note `GET /v1/community`. Play the daily to completion as A. The minutes and hits for the global total, A's country and the playlist each rise by A's amounts. The Playlist detail and Results lines show the new numbers. |
| **Turn on and handle** | A opens Friends, answers the age question as an adult, picks a handle (an offensive one is rejected), and accepts the default share switches. `GET /v1/friends/me` matches. |
| **Add by code (flat)** | B enters A's code. A sees the request and accepts. Both lists show each other. |
| **Add by invite (VR emulated)** | A shows an invite in VR; C opens the link in a second browser context and requests; A accepts in VR. |
| **What friends see** | B plays the daily and beats A's best. A's Home shows "B beat your best on …" and Playlist detail shows B's best. A turns off Bests: B no longer sees A's bests. Capture, calories and ratings are absent from every friend response (schema check). |
| **Weekly card** | A and B both play. The group total equals the sum, the order is by most recent play, and there are no position numbers. |
| **Remove and block** | A removes B: both lists drop. B re-requests and A blocks: B's request returns "sent" and A sees nothing. B is absent from A's news. Unblocking restores nothing automatically. |
| **Limits and abuse** | The 31st request in a day is refused. More than 10 lookups in a minute are refused. A wrong code and a blocked code return identical responses. |
| **Teen** | T is not found by handle search, the score switch is absent, and code invites work. An under-13 answer creates no profile. |
| **Deletion** | Delete A: B's list, news and the playlist view no longer contain A. Community totals keep A's anonymous contribution. |

**Visual goldens** (5% tolerance, recorded as candidates for Derrick's approval in the
goldens manifest):
- the Friends panel (empty, with requests, with friends);
- the code entry and invite QR, in VR and flat;
- Playlist detail with friends and the community line;
- Results with a friend line;
- Home with news lines.

Each is captured in the Frutiger Aqua theme, flat and VR.

**Unit tests (service):**
- the request state machine;
- the transactional both-side writes;
- summary updates on activity;
- news computation;
- share filtering;
- limit counters;
- the teen rules.

## 10. Slices, effort and open questions

| # | Slice | Repos | Effort | Depends on |
|---|---|---|---|---|
| 1 | **Community totals:** the `hits` field, atomic weekly counters, the nightly unique-athlete count, `GET /v1/community`, the Playlist detail and Results lines, the region opt-out, and the privacy-policy community line | bsgen-service, vendor-aws, web-api, web-ui/assembly, website | 1.5 days | The game posting activity (athlete-score slices) |
| 2 | **Social profile:** the `aerobeat-social` table, handle, age band, share switches, `GET/PUT /v1/friends/me`, word filter, and the privacy-policy Friends section | bsgen-service, vendor-aws, website | 1 day | Derrick approves this plan |
| 3 | **Friend graph:** codes, invite links, handle search, requests, accept/decline, remove, block, limits, reports and admin routes, and the deletion cascade | bsgen-service, vendor-aws | 1.5 days | 2 |
| 4 | **Summaries and comparisons:** summary updates on activity, `GET /v1/friends`, `/playlist/:id` and `/news` | bsgen-service, web-api | 1 day | 3 |
| 5 | **Game UI:** the Friends tab, VR keypad and QR, share sheet, Home news, Playlist detail and Results friend lines, and Settings privacy | web-ui, web-assembly | 2.5 days | 4; the menu screens existing |
| 6 | **End-to-end journeys and goldens**, plus docs (API contract and README) | e2e-testing, web-assembly | 1.5 days | 5 (slice 1 has its own journey) |

**Total: about 9 days.** Slice 1 can run now in parallel with the menu work. Slices 2–4
are service-only and can run while the menu UI is built.

**Open questions for Derrick:**
1. **Friends free?** I recommend free basic friends, with paid adding history and trends.
   Free or paid?
2. **Share defaults:** should streak, weekly minutes and bests be on when friends are
   turned on, with recent workouts and score off? Or should everything start off?
3. **What counts as a "best":** total playlist points in one full play (recommended), or
   accuracy, or minutes?
4. **Guests in community totals:** leave them out (recommended: no unauthenticated write
   endpoint to abuse), or add a rate-limited anonymous tally?
5. **Weekly card order:** most recent play first with no numbers (recommended), or
   alphabetical?
6. **Region level:** country only (recommended), or US states too?
7. **Age question:** ask birth month/year when friends are turned on (recommended), or at
   sign-up for every account?
8. **Email or push notifications** for friend requests: none in v1 (recommended)?
