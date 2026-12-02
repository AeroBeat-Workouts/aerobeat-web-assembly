# Music sourcing research (AeroBeat)

Status: **research and plan only. Nothing is built until Derrick approves.**
Owner: Task Lead session (pico), reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Date: 2026-12-02. Nothing here is legal advice; the "Ask a lawyer" section lists what needs one.

## Recommendation

1. **Build option 3 first: a private, web-only "My Music" library.** Athletes upload songs they own in the browser. We store the files on AWS for that athlete only, and bsgen makes the maps. This is the one option that can sit inside the DMCA safe harbour, because the athlete chooses what we store. It is cheap: a 500-song paid library costs about 5 cents a month to store. Most of it already exists (`POST /v1/uploads`, presigned S3 uploads, the owner-only audio route).
2. **Let friends share playlists, not files, at first.** A friend gets the playlist and the maps. For each song they upload their own copy, or play the rest of the playlist without it. Sharing the actual audio files between friends is a step up in legal risk, so it waits for a lawyer's sign-off.
3. **Don't buy a hosted YouTube-download API (option 1).** It doesn't put us in BeatSaver's position. Our servers still ask for the copy and analyse it, so we are still the ones making it. Every provider's terms make *us* indemnify *them*. YouTube's terms forbid it. Two providers' links expire in 1–2 hours, so we would have to store the audio anyway. They also break whenever yt-dlp breaks. It is no better than the home relay we have, and it adds a paper trail of commercial ripping.
4. **Don't mirror BeatSaver audio (option 4) without BeatSaver's written permission.** Curated songs we choose and serve from our own servers fall outside the safe harbour. BeatSaver's terms also forbid "commercializing content available on the site". The resilience goal is better met by the availability check we already run the day before release and by the automatic swap below. If we want a mirror, ask BeatSaver first; it costs pennies.
5. **Skip the desktop helper (option 2) for now.** It has the same legal posture as option 3 but costs 3–4 times as much to build (installer, code signing, auto-update, three operating systems). Revisit only if athletes ask for whole-library sync.
6. **Build the DMCA tombstone mechanism and its rehearsal before any athlete audio is stored.** Most of it is a small extension of the takedown store we already have. Register a DMCA agent ($6 now, **$25 from 2027-01-05**, so file this month).
7. **For curated playlists in the long run, look at licensed music.** Adaptr (from Feed.fm's parent) is the only licence found that explicitly covers rhythm gameplay. NCS and Monstercat license electronic music to games, and Monstercat already supplies Beat Saber. This is the only clean answer for songs *we* pick.

**Also worth knowing:** two things we already do carry more risk than options 3 and 4. One is the paid YouTube requests through the home relay. The other is curated YouTube songs in daily playlists (tiers v2, "Song sourcing"). Both are on the lawyer list.

## Background (what exists today)

- **Daily and archive playlists** use BeatSaver maps. Our workers download the BeatSaver zip, generate charts, then discard the audio. We store charts plus a manifest. The game fetches the audio from BeatSaver itself (`aerobeat-bsgen-service/README.md`, "Audio is transient").
- **Paid YouTube requests** go through the home-network relay. The audio sits under S3 `transient-audio/` for at most 24 hours. Only the athlete who picked the song can fetch it (`GET /v1/maps/:provider/:mapId/audio`).
- **Uploads:** `POST /v1/uploads` stages one file, keyed by its SHA-256. The file is used for one generation, then deleted. The athlete keeps the file; the manifest's hash check confirms they attach the same one.
- **Takedowns:** `DELETE /v1/admin/maps/:provider/:mapId` deletes every cached chart and writes a tombstone. The tombstone stops regeneration. An audit row records each takedown or restore (`src/local/takedown-store.js`, DynamoDB `aerobeat-takedowns`).
- **Daily fallback:** if a day's slot is empty or not `scheduled`, the daily falls back to the least recently released archive playlist (`src/domain/playlists.js`).
- **Terms of service:** "Songs you bring" and "Removal requests" sections exist. Removal requests go to a Gmail address. There is no registered DMCA agent, counter-notice process or repeat-infringer policy yet.
- **Generated remixes:** closed as a dead end (`.plans/2026-12-01-generated-remix-research.md`).

## The safe harbour in one paragraph

US law (17 U.S.C. §512(c)) protects a service from damages for infringing files **stored at a user's direction**, if the service:

- registers a DMCA agent with the Copyright Office (renewed every 3 years);
- removes files quickly after a valid notice or once it knows of infringement;
- adopts and **actually enforces** a policy that ends repeat infringers' accounts (§512(i));
- gets no direct financial benefit from infringement it has the right and ability to control.

It must also handle counter-notices. Restored material comes back in 10–14 business days unless the claimant sues.

Two cases are most relevant to us:

- **Cox lost the safe harbour** because it had a repeat-infringer policy but didn't enforce it (BMG v. Cox, 2018).
- **Grooveshark had no safe harbour** for songs its own staff uploaded (UMG v. Escape Media, 2014–15). Under Mavrix v. LiveJournal (2017), staff who pick or approve content can count as the company acting.

So **anything AeroBeat curates is our own act**, not a user's. That covers daily playlists and anything we mirror. Sources: [§512](https://www.law.cornell.edu/uscode/text/17/512), [BMG v. Cox](https://www.ca4.uscourts.gov/opinions/161972.P.pdf), [Mavrix](https://cdn.ca9.uscourts.gov/datastore/opinions/2017/08/30/14-56596.pdf), [Copyright Office fees](https://copyright.gov/about/fees.html), [fee rule 2026-11-18](https://www.federalregister.gov/documents/2026/11/18/2026-23415/copyright-office-fees).

## Options compared

| | 1. Hosted YouTube API | 2. Desktop helper + library | 3. Web library (recommended) | 4. Mirror BeatSaver audio |
|---|---|---|---|---|
| Who picks the song | Athlete (requests) and curators | Athlete | Athlete | AeroBeat (curated) |
| Safe harbour | **No.** We cause the copy; YouTube's terms forbid it | **Yes**, if the conditions are met | **Yes**, if the conditions are met | **Likely no.** Our own copying and distribution; BeatSaver's terms forbid commercial use |
| Cost per song | $0.001–$0.50 per fetch; storage as today | Storage ~$0.0001/month; egress ~$0.0003 per stream | Same as 2 | Storage ~$0.0001/month; egress mostly in the free tier |
| Build effort | ~1 day | ~8–10 days | ~4–5 days (+3 days tombstone) | ~2 days (+3 days tombstone) |
| Main risk | Legal, and breakage | Build and maintenance cost | Friend sharing; abuse via uploads | Legal; BeatSaver relationship |

### Option 1: external hosted yt-dlp-style APIs

**Providers surveyed** (prices at 100 / 1,000 / 10,000 songs a month):

| Provider | Returns | $/song | Terms on copyright |
|---|---|---|---|
| RapidAPI youtube-mp36 | 128 kbps MP3 link | free / $0.01 / $0.001 | No terms of its own. RapidAPI's terms ban infringing use and make the customer indemnify RapidAPI |
| Apify (lurkapi actor) | MP3, M4A, FLAC, OPUS | ~$0.008 at every volume | Customer is "solely responsible for the legality"; customer indemnifies Apify |
| Zylalabs | Several formats; **link expires in 2 hours** | $0.25 / $0.025 / $0.0025 | The seller is responsible for IP. That is only as good as an anonymous seller |
| Video Download API | MP3, M4A, WAV; **link valid 1 hour** | $0.99 / $0.50 / ~$0.40 | User is "solely responsible" for having rights |
| Oxylabs | Audio delivered **into our own bucket** | $0.15 / $0.015 / $0.01 | Acceptable-use policy bans copyright violations; customer bears all claims |
| Bright Data | Audio-only option | Quote only | Use case reviewed (unverified) |
| cobalt, loader.to, SerpApi, ScrapingBee | — | — | Not usable: no commercial use, ad-funded, or metadata only |

**Legal posture.**
- YouTube's terms ban downloading except where YouTube offers it. Its API policies ban storing content or separating the audio.
- Labels have won against stream rippers: YouTube-MP3.org was shut down in 2017, and FLVTO/2conv drew an $82.9M judgment.
- Paying a third party doesn't move the liability. We pick the video and we cause the copy for our chart generation, and the contract sends liability back to us.
- The one helpful 2026 change is Cox v. Sony (Supreme Court, 2026-03-25). Contributory liability now needs inducement or a service built for infringement. That doesn't help when the copying is ours.

**Cost.** Paid requests (12 a day cap per paid athlete) plus about 120 curated songs a month: roughly $1–$500 a month depending on provider. That is on top of today's storage, because short link lifetimes force us to keep `transient-audio/`.

**Architecture fit.** Easy. It is a new fetch adapter for the `youtube` provider in the worker, and everything downstream stays the same.

**Athlete UX.** Unchanged from today's YouTube requests.

**Effort.** One slice, about 1 day: adapter, provider key in Secrets Manager, failover to the home relay.

**Risks.**
- The legal posture is unchanged or worse: there is now a commercial record of the ripping.
- Breakage: YouTube's 2025–26 anti-bot changes repeatedly broke yt-dlp, worst from server IP addresses, and these providers inherit that.
- Anonymous single-person sellers can disappear.

**Verdict: no.** If YouTube requests continue at all, the home relay is no worse and costs nothing per song. Whether they should continue is a lawyer question.

### Option 2: desktop helper app

**What it is.** A small app (Windows, macOS, Linux). The athlete signs in with their AeroBeat account, picks folders, and the app uploads songs into their library. Storage, tiers, sharing and DMCA work the same as in option 3.

**Legal posture.** The same as option 3. Scanning and auto-sync can upload a whole collection the athlete never chose song by song. The athlete still directs it, but this widens what we host and the number of takedowns.

**Cost.** The same per song as option 3. On top of that: code-signing certificates (about $100–$400 a year for Windows, plus Apple's $99 a year) and ongoing update work.

**Architecture fit.** The same API as option 3, plus device sign-in (we have `device-auth.js`).

**Athlete UX.** Best for big local libraries. VR-first athletes would install it on a PC, then play on the headset.

**Effort.** Option 3, plus about 5 days: packaging, signing, auto-update, folder watch, three platforms.

**Risks.** Maintenance on three operating systems. Few music fans still keep local MP3 libraries.

**Verdict: later, only if asked for.** The web library covers the same need.

### Option 3: web library (recommended)

**What athletes get.** A "My Music" page in the browser. Drag in MP3, M4A, OGG, FLAC or WAV files, give them a title and artist, and they appear in the library. bsgen generates the maps within the daily new-song cap. The athlete can build playlists from their own songs and BeatSaver songs, and share a playlist with friends.

**Sharing, in two steps.**
- **Step A (build now): share the playlist, not the audio.** Friends get the playlist and the maps. For an uploaded song, a friend sees "Add your copy of this song". They upload their own file and we match it by duration, the existing `verify.kind = "duration"` mode. Until then the song is skipped. Each athlete only ever streams files they uploaded themselves.
- **Step B (only after a lawyer says yes): share the audio too.** Friends stream the owner's file. This moves from a private locker towards public performance and distribution. The Cablevision case allowed per-user copies only. In MP3tunes, users who copied each other's files counted as repeat infringers. All the big lockers of 2011 (Google, Amazon, MP3tunes) were private, with no sharing. Apple's iTunes Match was licensed.

**Legal posture.** Inside the safe harbour if we meet every condition:

1. a registered agent;
2. fast removal;
3. an enforced repeat-infringer policy;
4. counter-notices;
5. no curation of uploaded songs. **Uploads must never feed daily or archive playlists**; that would make them our own pick.

**Cost** (S3 Standard at $0.023/GB-month; CloudFront at $0.085/GB after 1 TB/month free; a song is about 4 MB):

| Tier | Library limit (server setting) | Storage at full use | Egress, heavy athlete (30 streams a day) |
|---|---|---|---|
| Guest | none | $0 | $0 |
| Free | none (or a 10-song taster, your call) | $0 (≤ $0.001) | ≤ $0.03/month |
| Paid ($5/month) | 500 songs (2 GB) | ~$0.05/month | ~$0.31/month beyond the free tier; $0 if the game caches songs in the browser |

The 1 TB free tier covers about 250,000 streams a month. CloudFront's flat-rate Pro plan ($15 a month, 50 TB, 10M requests, no overage) caps the bill if we outgrow it. Uploads themselves are free (S3 inbound). Generation uses the existing GPU path within the 12-new-songs cap, so it adds no new GPU budget.

**Architecture fit.**
- **Upload:** reuse the presigned, size-locked S3 PUT from Capture Data. Store at `library-audio/<athlete>/<sha256>.<ext>`, private, with no lifecycle rule.
- **Library entry:** reuses `pick#<athlete>#<song>` with `provider: "upload"` and the SHA-256 as the map id. Charts are cached by hash as today, so two athletes uploading the same file share one chart.
- **Playback:** extend `GET /v1/maps/upload/:sha/audio` to return a short-lived presigned URL. It goes only to athletes whose own library holds that hash. The owner check already exists.
- **Limits:** `library.maxSongs.paid`, `library.maxBytes.paid`, etc. in `settings`; the count is derived from library entries.
- **Delete:** the athlete removes a song, which removes their object. A shared object is deleted when its last owner leaves.
- **DMCA:** the tombstone mechanism below, keyed by `upload:<sha256>`, so the same file cannot be re-uploaded.
- **Friends:** the friend graph already exists. A shared playlist is a new `share#` item pointing at the owner's playlist, readable by friends.

**Athlete UX.**
- My Music page: upload button, progress, "Making your maps…" state, a library counter ("212 of 500 songs").
- At the limit: "Your library is full. Remove a song to add another."
- Clear text on the upload page: "Only upload music you own or have the right to use. Uploads are private to you. Repeated copyright notices end your uploads."
- Removed songs show the tombstone card (see below).

**Effort, in slices** (after the tombstone work):

| # | Slice | Effort |
|---|---|---|
| 3.1 | Presigned library upload, storage, limits per tier, owner-only playback URL, delete | 1.5 days |
| 3.2 | My Music page in the web game: upload, list, counter, play | 1.5 days |
| 3.3 | Playlists from own songs plus share-the-playlist (step A) with "Add your copy" matching | 1.5 days |
| 3.4 | Terms of service, upload notice text, docs | 0.5 day (plus lawyer time) |

**Risks.**
- **Abuse.** Someone uploads a whole album collection to share around. Step A blocks this, because nobody streams anyone else's file.
- **Notices against popular uploads.** Each one is one takedown plus a strike, handled by the mechanism below.
- **Duration-only matching** can pair a different recording of the same length. The maps would then be off-beat for that friend, not a legal problem.
- **The cap must apply.** Generation cost tracks uploads, so the daily cap needs to cover uploads too. It already counts new songs.

### Option 4: mirror BeatSaver audio on AWS

**What it is.** When a worker generates charts for a curated playlist song, it also keeps the BeatSaver song file in S3 at `mirror/beatsaver/<mapId>/<digest>.ogg`. The game tries BeatSaver first and falls back to our copy, or uses our copy first to save BeatSaver bandwidth.

**Legal posture.**
- Likely outside the safe harbour: we choose the songs (curation) and we distribute them. That is the Grooveshark and Mavrix line of risk.
- BeatSaver's terms forbid "commercializing content available on the site". Its API docs mention mirrors, but only as a technical tip (use the websocket instead of polling), not a licence.
- No mass label action against BeatSaver was found, only one artist takedown in 2019, handled within hours. The songs are therefore not obviously "hot", but every one is an unlicensed recording we would be serving from our own servers.

**Cost.** Small. About 4 songs a day is ~1,460 songs (6 GB) a year, about $0.14 a month. At 1,000 daily athletes × 4 songs × 4 MB that is ~480 GB a month of egress, inside the 1 TB free tier.

**Architecture fit.** Easy. The worker already has the file in hand; save it instead of deleting it. Add a `mirrorKey` to the catalog record and a fallback URL in the manifest. The client already knows how to fetch server-delivered audio.

**Athlete UX.** Invisible unless BeatSaver is down. On a DMCA notice, the affected playlist shows the tombstone card and the daily swaps (below).

**Effort.** About 2 days (worker save, manifest field, client fallback, lifecycle for unreferenced songs). The tombstone mechanism is needed first.

**Risks.**
- Legal exposure we don't have today, for songs we picked.
- It could damage the BeatSaver relationship that the whole daily depends on.
- A notice now reaches *our* servers rather than BeatSaver's.

**Better alternative.**
1. Keep the day-before availability check (tiers v2) and the automatic daily swap. A BeatSaver outage then costs a playlist, not a day.
2. Email the BeatSaver team: tell them what AeroBeat is, offer to cache and reduce their load, and ask for written permission. A donation fits too. With their yes, option 4 becomes their blessing rather than our risk, though the music rights still belong to the labels.

## DMCA tombstone mechanism (needed for any stored audio)

**Goal.** One command or admin action takes a song off AeroBeat everywhere. Today's daily and every future calendar day are replaced automatically from the archive. Owners and players are told plainly, and the notice, any counter-notice and any restore are recorded.

### Records (DynamoDB, `aerobeat-takedowns` and `aerobeat-meta`)

| Record | Fields |
|---|---|
| `notice#<id>` | received at, claimant name and contact, work claimed, our item references (song keys, playlist ids, URLs), status (`received → actioned → counter_received → restored` or `closed`), dates, the rejected-notice reason if it fails §512(c)(3) |
| `tombstone#<songKey>` (exists, extended) | song key (`beatsaver:<id>`, `youtube:<id>`, `upload:<sha256>`), reason `dmca`, notice id, actor, created at |
| `strike#<athlete>#<noticeId>` | for uploads only: uploader, song, notice, date; drives the repeat-infringer policy |
| `playlist#<id>` (exists) | new status `removed`, plus `removedSongs` and `noticeId` |
| Audit rows (exist) | every action, who and when |

### What "action a notice" does (`POST /v1/admin/dmca/notices/:id/action`)

1. **Tombstone each song.** This is the existing takedown: it deletes charts, and now also deletes stored audio (library objects for that hash, mirror copies, transient audio). Regeneration and re-upload of the same hash are blocked.
2. **Find affected playlists.** That means every playlist containing a tombstoned song, whether daily, archive, draft or shared. The playlist table is small, so a scan is fine.
3. **Remove or repair them.**
   - AeroBeat playlists: status `removed`.
   - Each calendar day from today onwards that used one is re-pointed to a replacement. The pick is the least recently played approved archive playlist with **no tombstoned songs** that hasn't been used in the last 14 days. The existing `daily()` fallback gets the same tombstone filter.
   - Curators get a task to rebuild the theme for that day if it was themed.
   - Athlete playlists: the song is removed from the list and the playlist stays.
4. **Strike the uploader**, for uploads only. Under the proposed policy, the third valid strike in 12 months ends upload rights and may end the account; the lawyer sets the final numbers. Counter-noticed strikes are paused, and restored ones are removed.
5. **Notify.**
   - **Uploader** (required: §512(g) says we must take reasonable steps to tell them): in-game inbox plus email. It says what was removed, who claimed it, how to send a counter-notice, and their strike count.
   - **Athletes who had the song** in their library, or a shared playlist with it: in-game inbox only, no email.
   - **Coordinator and Derrick:** a summary.
   - This uses the existing notify module. Email stays queued until SES sending is on.
6. **Clear caches.** Invalidate CloudFront paths once CloudFront exists (already a TODO in vendor-aws).
7. **Counter-notice.** Record it, send a copy to the claimant, and set `restoreAfter` to 10 business days and `restoreBy` to 14. A daily job restores the material when no lawsuit notice is recorded. Restoring lifts the tombstone and the strike. A restored playlist returns to the archive but not to past calendar days.

**Target speed:** actioned within 1 business day of a valid notice. The lawyer confirms what "expeditious" should mean for us.

### What athletes see

- **Playlist removed** (archive, For You, a shared link): a grey card with the playlist title, struck through.
  - Text: **"This playlist was removed after a copyright notice."**
  - Button: **"Play a similar playlist"**, which plays the replacement.
- **Today's daily was swapped**: a small line under the daily title: "Today's original playlist was removed after a copyright notice, so here's another favourite."
- **Song in your library:** "Removed after a copyright notice. [Learn more]". This links to a help page explaining DMCA notices in plain words.
- **Uploader's message:**
  > "We removed 'Song title' from your library after a copyright notice from <claimant>. If you believe this was a mistake, you can send a counter-notice [how]. This is notice 1 of 3; after 3, uploads are turned off."
- Never shown: the claimant's personal contact details (only their name or company), and other athletes' names.

### Dry-run rehearsal

`ops/dmca-rehearsal.mjs` in `aerobeat-vendor-aws`.

1. **`--dry-run` (default, safe on production).** Given a notice JSON, it prints exactly what would happen and writes nothing:
   - songs to tombstone;
   - objects to delete, with their sizes;
   - playlists to remove;
   - each calendar day and its chosen replacement;
   - athletes to notify, as counts plus the message text;
   - strikes to add.
   It fails loudly if any affected calendar day has no possible replacement.
2. **`--rehearse` (test data only).** Runs the full flow live against **test-only items**:
   - a `rehearsal-` prefixed test song uploaded by a dev account (`aerobeat-dev-accounts`);
   - a test playlist containing it, scheduled on a test calendar date far in the future;
   - a second dev account with the song in its library.
   Then it checks, the way an athlete would:
   - the package returns 410;
   - the audio URL is gone;
   - the calendar date now points at a replacement;
   - the archive shows the removed card;
   - both accounts have inbox messages;
   - the uploader has one strike.
   Then it files a counter-notice with a shortened clock (a test setting) and checks the restore. It cleans up afterwards.
3. **When.** Once before launch of any audio storage, after every change to the takedown code (as a deploy check, like `guard-scheduled-packages.mjs`), and quarterly from the curation watchdog.
4. **Also on the real-game end-to-end runner:** one journey loads the removed-playlist card and the swapped daily, with screenshots.

### Effort

| # | Slice | Effort |
|---|---|---|
| T1 | Notice records, extended tombstone (audio delete, upload hash), admin routes, audit | 1 day |
| T2 | Playlist removal, calendar auto-replace, tombstone-aware daily fallback | 0.5 day |
| T3 | Strikes, repeat-infringer policy enforcement, counter-notice clock and restore job | 0.5 day |
| T4 | Notifications (inbox; email when SES is live) and game UI cards | 0.5 day |
| T5 | Rehearsal script (dry-run and rehearse), deploy check, end-to-end journey | 0.5 day |
| T6 | DMCA agent registration, a dedicated copyright address (not the shared Gmail), `/legal/copyright/` page, terms update | 0.5 day + lawyer |

The tombstone work (T1–T5) is also worth doing for today's setup. A notice about a BeatSaver or YouTube song in a curated playlist would use the same path.

## Ask a lawyer (in order of importance)

1. **YouTube songs, today:** the paid relay requests and the curated YouTube songs in dailies. Is either acceptable for a paid product? Is the 24-hour, requester-only window enough?
2. **Curated BeatSaver playlists, today:** we download BeatSaver audio to generate charts (a transient copy) and publish curated playlists that point to it. Is there exposure for the chart generation, and for the curation?
3. **Web library (option 3):** confirm the safe-harbour set-up. That covers the agent, the repeat-infringer policy numbers (3 strikes in 12 months?), the meaning of "expeditious", and the notice and counter-notice wording. Also whether the paid tier's library is a "direct financial benefit" problem.
4. **Sharing:** is step A (share the playlist, each friend brings their own file) clean? What would step B (friends stream the owner's file) need?
5. **Mirroring BeatSaver (option 4):** is it ever acceptable, even with BeatSaver's permission?
6. **Licensed music:** review an Adaptr, NCS or Monstercat licence before signing. Does it cover generating beat charts from the audio?

Typical cost: a DMCA policy alone is about $400–$2,600; terms of service plus a DMCA policy, about $750–$3,500. Music-licensing advice costs more.

## Questions for Derrick

1. Approve the direction: **tombstone mechanism first, then the web library with playlist-only sharing**, with options 1, 2 and 4 declined for now?
2. Free athletes: no uploads, or a 10-song taster? Paid limit: 500 songs?
3. May I email the BeatSaver team to ask about caching or mirroring? That is an external message, so it needs your OK.
4. Will you register the DMCA agent before 2027-01-05 ($6 then, $25 after)? It needs your Copyright Office account and a payment.
5. Should I price licensed music (Adaptr, Feed.fm, NCS, Monstercat) for curated playlists? Their quotes need someone to contact sales.

## Sources

**Hosted download APIs**
- RapidAPI youtube-mp36: [pricing](https://rapidapi.com/niketagup/api/youtube-mp36/pricing), [RapidAPI terms](https://rapidapi.com/page/terms)
- Apify: [lurkapi pricing](https://apify.com/lurkapi/youtube-to-mp3-audio-downloader/pricing), [terms](https://docs.apify.com/legal/general-terms-and-conditions)
- Zylalabs: [listing](https://zylalabs.com/api-marketplace/music+%26+audio/youtube+content+to+audio+api/7288), [terms](https://zylalabs.com/terms)
- Video Download API: [pricing](https://videodownloadapi.com/pricing), [terms](https://videodownloadapi.com/terms)
- Oxylabs: [pricing](https://oxylabs.io/pricing), [acceptable-use policy](https://oxylabs.io/legal/oxylabs-acceptable-use-policy)
- cobalt: [terms](https://cobalt.tools/about/terms)
- yt-dlp breakage: [#12482](https://github.com/yt-dlp/yt-dlp/issues/12482), [#16082](https://github.com/yt-dlp/yt-dlp/issues/16082)

**YouTube and stream ripping**
- [YouTube terms](https://www.youtube.com/t/terms), [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies)
- [YouTube-MP3.org shutdown](https://www.theverge.com/tech/2017/9/4/16252348/youtube-mp3-org-shut-down), [FLVTO/2conv judgment](https://completemusicupdate.com/russian-stream-ripper-abandons-appeal-of-83-million-label-litigation-due-to-lack-of-funds/)

**Case law**
- [Cox v. Sony (2026)](https://www.supremecourt.gov/opinions/25pdf/24-171_bq7d.pdf)
- [Veoh](https://cdn.ca9.uscourts.gov/datastore/opinions/2013/03/14/09-55902.pdf)
- [MP3tunes](https://law.justia.com/cases/federal/appellate-courts/ca2/14-4369/14-4369-2016-10-25.html)
- [Cablevision](https://law.justia.com/cases/federal/appellate-courts/ca2/07-1480/07-1480-cv_opn-2011-03-27.html)
- [Grooveshark](https://www.reuters.com/article/2015/04/24/us-music-lawsuit-grooveshark-idUSKBN0NF21120150424/)

**BeatSaver and other games**
- BeatSaver: [terms](https://beatsaver.com/policy/tos), [DMCA policy](https://beatsaver.com/policy/dmca), [API docs](https://api.beatsaver.com/docs/)
- [osu! copyright policy](https://osu.ppy.sh/legal/en/Copyright)

**Pricing**
- AWS: [S3 pricing](https://aws.amazon.com/s3/pricing/), [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/), [CloudFront flat-rate plans](https://aws.amazon.com/blogs/networking-and-content-delivery/introducing-flat-rate-pricing-plans-with-no-overages/)
- Licensed music: [Adaptr FAQ](https://www.adaptr.com/faqs), [Feed.fm for fitness apps](https://www.feed.fm/music-for-fitness-apps), [NCS licensing](https://ncs.io/licensing)

**Unverified:**
- whether the Yout v. RIAA appeal has been decided since March 2026;
- whether licences other than Adaptr's cover chart generation;
- Bright Data's commercial-use terms;
- whether the flat-rate CloudFront plan counts partial-file (range) requests against its request limit.
