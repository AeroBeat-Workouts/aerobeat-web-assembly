# DMCA tombstone (AeroBeat)

Status: in progress. Bead `aerobeat-web-assembly-1vnn`. Owner: DMCA Task Lead, reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Design: `.plans/2026-12-02-music-sourcing-research.md` §"DMCA tombstone mechanism". Proof: `.plans/2026-11-30-aerobeat-verification-standard.md`.

## Goal

One admin action takes a song or playlist off AeroBeat everywhere. Stored audio is deleted. Today's daily and future calendar days are re-pointed from the archive. Owners are told. The notice, any counter-notice and any restore are recorded.

## Design (kept small)

- **No new tables.** Notices, strikes and inbox items use the existing generic social item store (`aerobeat-social`, pk/sk):
  - `dmca` / `notice#<id>`
  - `ath#<a>` / `strike#<noticeId>`
  - `ath#<a>` / `inbox#<iso>#<n>`

  Tombstones use the existing takedown store (`reason: "dmca"` plus the notice id, recorded in the audit row).
- **New module** `aerobeat-bsgen-service/src/domain/dmca.js` with `createDmca`: intake, plan (dry run), action, counter-notice, lawsuit, restore job, `uploadsAllowed`, `notifyInbox`.
- **Items in a notice:** song keys (`beatsaver:<id>`, `youtube:<id>`, `upload:<sha>`) and AeroBeat playlist ids.
  - A song is tombstoned. Its charts and stored audio are deleted (the existing takedown, plus `library.markRemoved` for uploads). Every AeroBeat playlist containing it is removed.
  - A playlist id removes that playlist only.
- **Charts:** deleted with the tombstone, as the existing takedown already does. Nothing is "flagged and kept", so a restore regenerates the charts on the next request.
- **Playlists:** they get status `removed`, plus `removed: {reason: "copyright", noticeId, at}` and `replacedDays: {date: replacementId}`.
  - Each calendar day from today onwards is re-pointed to a replacement. The replacement is the oldest-released archive playlist that has no tombstoned songs and was not on the calendar in the last 14 days.
  - The `daily()` fallback skips tombstoned songs too.
  - The API marks the daily `swapped: true` when today was re-pointed.
  - The archive and `GET /v1/playlists/:id` return a removed playlist with `removed` and `replacement: {id, title}`, so the game can show the card.
- **Athlete uploads** (My Music Lead, `src/domain/music.js` `forDmca`): `ownersOf`, `markRemoved`, `clearRemoved`. Every owner of a hash gets a strike. Friends holding a shared playlist get an inbox message only.
- **Strikes:** 3 active strikes in 12 months turn uploads off (`dmca.strikeLimit` and `dmca.strikeWindowDays` settings). A counter-notice pauses a strike; a restore removes it.
- **Counter-notice:** record it, then set `restoreAfter` to 10 business days and `restoreBy` to 14. The `dmca.counterBusinessDays` setting can shorten the clock for rehearsals.
  - The nightly job (`POST /v1/admin/dmca/run`) restores due notices unless a lawsuit was recorded.
  - Restoring lifts the tombstones and strikes, returns playlists to the archive (past calendar days are not changed back) and clears library flags.
- **Notify:** an in-game inbox (`GET /v1/inbox`, `POST /v1/inbox/:id/read`).
  - The uploader also gets a transactional email through the notify queue. It stays held until SES is on.
  - Claimant contact details and other athletes' names are never shown.
- **Admin routes** (admin tier):
  - `POST /v1/admin/dmca/notices`
  - `GET /v1/admin/dmca/notices[/:id]`
  - `POST …/:id/action[?dryRun=1]`
  - `POST …/:id/reject`
  - `POST …/:id/counter`
  - `POST …/:id/lawsuit`
  - `POST /v1/admin/dmca/run`
  - `GET /v1/admin/dmca/strikes/:athlete`
- **Game** (integration branch):
  - the removed-playlist card ("This playlist was removed after a copyright notice." plus "Play a similar playlist");
  - the swapped-daily line;
  - the removed library row;
  - an inbox.
- **Rehearsal:** `aerobeat-vendor-aws/ops/dmca-rehearsal.mjs`.
  - `--dry-run` (the default) prints the plan and writes nothing.
  - `--rehearse` uses throwaway Cognito test accounts, a `rehearsal-` playlist on a far-future date, and a short counter clock. It checks the 410 response, the calendar swap, the removed card, the inbox and the strike, then the restore, and cleans up afterwards.

## Tasks

| # | Task | State |
|---|---|---|
| 1 | dmca.js + playlists removal/replace + handler routes + inbox + notify transactional + unit tests | done (bsgen 08e7477…8acec5a, 196 tests) |
| 2 | vendor-aws wiring (lambda nightly) and deploy | done (6f03ba2; deployed 11:24, guard 68/68) |
| 3 | ops/dmca-rehearsal.mjs dry-run + rehearse, live run | in progress: dry run on prod works; rehearse 26/29 (replacement gap fix 8acec5a needs deploy + rerun) |
| 4 | Game: removed card, swapped line, inbox, library row (integration branch) + real-game E2E with screenshots | in progress (worker, branch dmca-ui) |
| 5 | My Music hook-up (library dep) once that Lead's music.js lands | done (vendor-aws ff4d6b3 library: music.forDmca) |
| 6 | Docs: bsgen README, vendor-aws README, this plan's results | pending |

## Results

Resume point (11:36, before Pico reboot):
- Deploy bsgen 8acec5a (vendor-aws ops/deploy.sh). Tell the My Music Lead (session-71d8bc10) first so its deploy doesn't overlap.
- Rerun `AWS_PROFILE=aerobeat node ops/dmca-rehearsal.mjs --rehearse` in aerobeat-vendor-aws. Expect 29/29.
- Collect the game UI worker's branch `dmca-ui` (aerobeat-web-assembly, from menu-integration). Then run the real-game E2E with `--keep` rehearsal data and take screenshots.
- Dry run on production: the notice "beatsaver:13760" (today's daily) printed the plan and failed loudly, "no replacement for 2026-12-02". Every archive playlist was within 14 days, which is the reason the replacement-gap fallback was added.
