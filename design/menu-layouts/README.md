# Menu layouts: interactive mockup (Frutiger Aqua)

**Status: mockup for Derrick to feel the flow.** It is design work, not game code. It covers every screen in [`.plans/2026-12-01-menu-design.md`](../../.plans/2026-12-01-menu-design.md), in the Frutiger Aqua theme only, with fake data. The friends screens from the friends Lead are included too.

Open it at `/review/menu-layouts/` once it is published. It works flat (mouse, touch, keyboard as pointers) and in VR with Enter VR. Grey dashed pills labelled **Mock · …** stand in for things an API or the athlete would do, such as "approved on phone" or "finish playlist".

## The flow

Revision 4 applies Derrick's latest review of 2026-12-02. Back labels and subtitles are centered by their visible text bounds. Returning sign-in skips registration; the mock new-account path shows birthday and handle only after hosted signup returns. My Music playlists open a preview before Play. Pause has taller rows, internal Up/Down scrolling and separate audio controls. The round3 birthday editing, cancellation and Premium prompt behavior remains.

1. **Welcome and setup.** A progress bar, then **"Welcome To AeroBeat"** (or **"Welcome Back, <handle>"** for a remembered athlete) and "How are you working out today?": **Webcam** or **VR**.
   - Below them: **Sign In** when signed out, **Switch Account** when an athlete is remembered. The top-right guest chip reads **Guest Athlete** and is not a button; signed-in athletes use their chip to open Account. The chip is also inactive during sign-in. Back from sign-in returns to Welcome unless input was chosen and calibration completed.
   - Webcam: Allow camera, then framing. Once the body is in view the T-pose starts on its own. If the knees are out of view the athlete can **continue torso-only**, with knee strikes turned off. Blocked-camera state included.
   - VR: Enter VR, then T-pose.
   - T-pose: hold for 3 s while a band of sunlight fills the ring. It happens once per session; Settings and the pause panel can redo it.
2. **Home.**
   - The daily playlist is the glass ring on the left (free; guests can play it).
   - **For You** (Recommended, Popular, New To You) and **Search** carry a crown when locked. **Library** opens **My Music** (item 13): Premium gets all of it; a signed-in free athlete gets only "Shared with me"; a guest sees the crown.
   - The account chip sits top right. A guest sees **Guest Athlete**; a signed-in athlete sees handle, tier and athlete score.
   - Signed-in athletes see their score and seven Monday–Sunday workout-day stamps. Streaks, total hours, graphs and friends live in Account, not Home.
   - Library and Search are icon-and-label tiles without subtitles; crowns indicate locks. Today's playlist has no Free badge.
   - The **system strip** sits bottom centre on every menu screen: Fullscreen (Exit VR in VR) and Settings. Account is reached through the signed-in chip.
3. **Playlist detail.**
   - Left: songs with lengths, total time, a one-line theme note, and paging (Up / More) for long playlists.
   - Centre: the art, **Flow / Boxing**, **Use Theme** (the playlist's theme, with its preview image; crowned for free athletes) and **Options**. These are remembered **per athlete**: the next playlist opens with your last choices. Changing one redraws only that control.
   - Right: **Your progress** (last and best), friends' bests, and the community line.
   - Back and Play stay on the left and right domes, as today.
4. **Gameplay.** A stand-in highway (see "Mock-only stand-ins" below).
   - The panel sits lower left: playlist rows, the current song's timeline, 5 level dots, song score and combo top right.
   - Under it, one large **Pause workout** button. Every control lives on the pause panel, front and centre.
   - The panel is semi-transparent until a pointer is over it.
5. **Between songs.** Front and centre: the next song, playlist progress ("Song 3 of 20"), a **10 s countdown** that starts the next song, **Pause/Resume**, **Start now** and **Exit workout**, and workout stats for the song just played. Three stat options to compare (Mock · stats option):
   - **A Workout:** minutes so far, punches (Boxing) or swings (Flow) this song, estimated calories.
   - **B Streak & score:** day streak, athlete score change so far, minutes.
   - **C Effort:** level reached, moves this song, active time.
6. **Pause.** The notes freeze and the world dims. The panel expands:
   - Resume (the accent), Restart song, Calibrate, Fullscreen (Recenter and Exit VR in VR), and **Exit workout** (with confirm, goes to Results);
   - taller song rows with unclipped icons; internal Up/Down paging for long playlists. Current title, time and timeline share one borderless area, without instructional headings.
   - Jump confirmation, seek points and rewind 10 s remain interactive. Music and Sound effects sit in the separate right-hand options column, clear of the panel border.
7. **Results.** Minutes, accuracy, athlete score change (+12 → 66), calories, songs N of M, streak, a friend line, reactions, and the community line. A run with skips, rewinds or an early exit is marked **Partial**. Play again and Home.
8. **Settings.** Group bubbles: Personal theme, Account, Comfort, Audio, Input, and Dev mode (dev/admin only).
   - Personal theme: a grid of each theme's world with no UI, crowned for free athletes. Choosing one shows the swap: a fade to black in VR, a crossfade flat.
9. **Account.** Sign in/out, tier, handle, friend code, subscription, privacy (capture opt-out, friends and share switches, teen 18+ locks), notifications (email switches, SMS opt-in with consent and a 6-digit code, time zone).
10. **Sign-in.** Flat: **Continue to sign in** represents hosted login; no real popup opens in this mock. **Mock · returning / new account** chooses which hosted return to demonstrate.
    - Returning athletes sign in and return to their origin screen (or setup if not calibrated), without birthday or handle steps.
    - Only a new account, after hosted signup returns, asks for **birth month and year** (with confirmation; under 13 returns to guest) and a **handle**. The same choice applies to device-code approval.
    - VR: device code **K7QM**, clearly labeled **Mock QR**, waiting/expired/done states, and **Open in browser** with a Leaving VR step. No QR login works in this mock.
    - Handle entry has fixed suggestions, the world-space keyboard or **Speak** on webcam; Quest keyboard or Speak in VR. See the explicit mock/server distinction below.
11. **Premium.** Hover or aim at any crowned item: "Part of AeroBeat Premium" and one **Upgrade** button. A tapped tip stays until Upgrade or its close button.
    - Flat: Stripe Checkout in a popup.
    - VR: **Open in browser** or **Send me a link** (email plus a link and QR code to finish on a phone). The tier updates on return.
12. **Friends** (from Account): one **Activity** list of your and your friends' workouts (5 reactions on friends' rows; your rows show who reacted), a **You** tab with your activity and daily and weekly streaks, Your code (and Invite with a QR), Add friend (a 6-key keypad over the 31-character code set, plus find by handle for adults), Requests, Friend list (Remove, Block, Report with reasons) and Referrals.

13. **My Music** (the Library; `src/screens-music.js`). Tabs down the left, as in Friends:
    - **Songs:** a paged list (Up / More) under "212 of 500 songs". Each row shows its state: **Making your maps…**, **Ready**, **Failed** (Try again) or **Removed after a copyright notice.** (Learn more). Selecting a Ready song offers **Play**.
    - **Add song:** flat, **Choose file / Paste link** opens a small form: an audio file or a YouTube link, title, artist and the box **"I have the rights to upload this"**. Add stays disabled until the box is ticked. In VR: **Add songs from a browser** with **Open in browser** (the same "Leaving VR" step as sign-in).
    - **My playlists:** "3 of 50 playlists", songs, **Preview**, **Share** (a friend picker, "3 of 25 friends"), and **New playlist** (keyboard name). Selecting a playlist or Preview opens the common playlist detail; only its Play starts gameplay.
    - **Shared with me:** playlists friends shared ("from sam#4821"). Selecting a row or Preview opens the same playlist detail; Back restores Shared with me. No redundant free/Premium explanatory banners.
    - Free athletes open on Shared with me; Songs, Add song and My playlists carry the crown.

**Navigation.** There is no history: each screen names its own Back target (for example Options → its playlist, Privacy → Account), so Back always goes to the same place however you arrived.

**Text rule (all themes).** Text never floats free: every label sits on a panel, pill or mat. Every label must fit its part; the E2E fails if one is cut or spills (see below).

## Mock-only stand-ins (must not reach the real game)

- **The gameplay highway and notes** are a quick drawing, not the real renderer. The arrows on the notes point the wrong way, the highway scrolls the wrong way, and the playfield sits on the water's surface where it looks underwater. The real game keeps AeroBeat's renderer, note shapes and playfield; themes set colours only.
- **All data is fake:** playlists, scores, friends, stats, the device code and the payment link.
- **Grey dashed "Mock · …" pills** stand in for an API or for the athlete (for example "approved on phone", "whole body in view", "stats option").
- **Only Frutiger Aqua is built.** The theme swap shows the transition and returns.

## Suggested handles and crude-name filtering

The four names in this mock are fixed examples, not a live generator or availability check. The `rude_word` refusal is an illustrative mock state, not an actual server verdict; that literal is accepted by the real filter.

Friends Lead confirmed the production candidate uses two lists of 12 words (adjectives and nouns), randomly deduplicating four `adjective_noun` suggestions from 144 combinations. Its current setup UI shows three plus More/Cancel. No email or Google name is used. Candidate UI3803ece, merged2d05fac, was not yet public at this check.

Live service5b268a1 validates every handle update: 3–16 ASCII letters, digits or underscores. Filtering lowercases, strips underscores and maps 0→o, 1→i, 3→e, 4→a, 5→s, 7→t before checking 30 blocked profanity, sexual, hate, self-harm or impersonation fragments. A random four-digit suffix and atomic claim provide uniqueness. This is a basic substring list: false positives and evasions in other spellings/languages remain possible; it is not comprehensive moderation.

## How it is built

- One scene. The shared menu runtime (`src/menu`, taken from the Frutiger Aqua review copy in `../theme-demo/frutiger-aqua/`) runs the real theme: sky, sea, glass shapes, wrist markers, VR rays and the hold rules. Its own 12 targets stay hidden.
- Every screen is built from glass parts (`src/kit.js`): panels, pills, bubbles, domes and the ring, all on the theme's own shaders, meshes, palette and Aqua Sans. Each selectable part is registered with `menu.addTarget`, so mouse clicks, webcam wrists and VR rays select it on the runtime's rules (hover, then a 520 ms hold).
- Parts bubble up out of the sea when a screen opens and sink back when it closes. Gameplay, pause and results happen in the same place.
- **Text-overflow check.** Every label is drawn through `T()` in `kit.js`, which measures it against its part. A label that had to be cut, that runs past its panel, or that leaves a bubble's white disc is recorded in `window.__mlOverflow`; `tools/e2e.mjs` checks each screen it visits and fails on any.
- `build.mjs` bundles everything into `index.html` + `assets/` with Vite. Nothing loads from sibling repos at run time.

| File | What |
|---|---|
| `src/main.js` | Boot, navigation (`nav.go`, `nav.back`), the system strip and account chip, Enter VR, probe hooks |
| `src/kit.js` | The glass parts, the Premium tip, show/hide motion, icons |
| `src/screens.js` | Setup, T-pose, home, playlist detail, options |
| `src/gameplay.js` | Stand-in highway and notes, the gameplay panel, pause, confirm, results |
| `src/screens-account.js` | Settings, account, privacy, notifications, sign-in, age and handle, payment, friends |
| `src/screens-music.js` | My Music (the Library): Songs, Add song (and its form), My playlists, Share, New playlist, Shared with me |
| `src/data.js` | Fake playlists, friends and the mockup's state |
| `src/vendor/qrcode.js` | qrcode-generator 1.4.4 (MIT) |
| `tools/` | `smoke.mjs` (one screen), `shots.mjs` (every screen, flat and IWER VR), `e2e.mjs` (click-through and the text-overflow check), `previews.mjs` (no-UI theme preview images) |

```sh
node design/menu-layouts/build.mjs
BROWSER_WS="$SPARK_BROWSER_WS" node design/menu-layouts/tools/shots.mjs [url]
BROWSER_WS="$SPARK_BROWSER_WS" node design/menu-layouts/tools/e2e.mjs [url]
```

## Decided (Derrick, 2026-12-02)

- **Generic runtime parts: yes.** They live in `src/menu/kit/`, owned by the menu themes Lead, and are drawn by the theme (menu_theme v3: `theme.parts = { panel, button, bubble, dome, ring, row, keypad, key, countdown }`; a theme may omit a kind and get a neutral default). The runtime owns the world-space keyboard's layout and input, the Speak (dictation) key for webcam athletes, and the hand-off to the Quest system keyboard and mic in VR; themes draw only the key and panel. Kit diffs land after the 0.1.0 theme freeze.
- **Paging** with Up / More is fine.
- **Library is Premium,** except that signed-in free athletes can play playlists friends share with them (My Music: "Shared with me"). Premium gets 12 new songs a day.
- **Flow/Boxing, modifiers and Use Theme are remembered per athlete**, as preferences for the next playlist.
- **Between songs:** a front-and-centre screen with a 10 s countdown, Pause/Resume, Exit workout and playlist progress, with workout-friendly stats (three options mocked; still to discuss). The gameplay panel has Exit workout (on the pause panel).
- **Friends:** one Activity list of your and your friends' workouts, plus a You tab with your daily and weekly streak.
- **Rule for every theme:** text never floats free, and an automated text-overflow check measures every label against its part (theme kit checklist).
- **Welcome:** "Welcome To AeroBeat" / "Welcome Back, <name>", "How are you working out today?", Webcam and VR; Sign In or Switch Account; no "I have neither". Two places to sign in is fine.
- **Webcam:** the T-pose starts once the body is in view; torso-only play is allowed with knee strikes off.
- **Back has no history:** each screen names its own back target.
- **Gameplay:** one large Pause workout button under the panel replaces the button row.

## Questions for Derrick

Still open. The mockup takes the choice in *italics* for now.

1. **Between-songs stats.** Which option: *A Workout* (minutes, punches or swings, calories), *B Streak & score*, or *C Effort* (level, moves, active time)? Try them on the between screen with "Mock · stats option".
2. **System strip position.** *Bottom centre, below the menu band, on every menu screen; hidden in setup, gameplay and pause.* On wide flat screens, should it move to a corner? (The theme kit Lead asked the same.)
3. **Account chip.** *Top right, with the handle's initial on a lagoon disc.* Avatar, initials or a generic icon?
4. **Locked Play.** *Play is crowned on paid playlists (For You) for free athletes; the daily playlist is always free.* Can a free athlete play anything besides the daily?
5. **Use Theme for free athletes.** *The toggle shows on and is crowned; free athletes always get the playlist's theme.* Correct?
6. **Options.** *Obstacles off, One-handed and Seated are rows on their own screen.* Does Seated duplicate the Comfort setting?
7. **Seeking.** *Pause offers seek points at 25/50/75% plus rewind 10 s,* because dragging a thin timeline with wrists is hard. Enough, or a real drag?
8. **Partial runs.** *Results shows "Partial run" with a note.* Does a partial run still count for the streak and community totals?
9. **Torso-only.** *Knee strikes are off for the whole session once the athlete continues torso-only.* Or re-check per song?
10. **Theme swap flat.** *A crossfade on flat screens* (the design names only the VR fade).
11. **Dev mode.** *Shown only to dev and admin accounts* (the mockup shows it for Premium so it can be reached). How does the game know an account is dev or admin?
12. **Flat sign-in.** *A popup to the hosted login page; "Use a code instead" also offers the device code on flat screens.* Popup or redirect?
13. **"Send me a link".** *It emails the signed-in address and also shows the link and QR.* Email, the QR, or both?
14. **Age picker.** *Month and year with arrow steppers and a −10 y jump, then a confirm step.* A scroll wheel instead?
15. **Code keypad in VR.** *6 keys at a time, paged through the 31 characters.* A full 31-key grid fits flat but is tight in VR. Is paging OK?
16. **Gameplay panel in VR.** *The mockup keeps the panel on the design frame (lower left, 1.6 m away), as on a flat screen.* The HUD proposal puts it world-locked at bearing −55°, angled up at the athlete. That placement comes from the athlete-score Lead's real panel.
17. **Library for free athletes after My Music.** Uploads and personal playlists are Premium, but free athletes can play playlists friends share with them. *Mocked: the Library dome stays unlocked for signed-in free athletes and opens on "Shared with me", with Songs, Add song and My playlists crowned; guests see the crown.* Confirm?
18. **Frutiger Aero preview.** The theme kit has no preview image for Frutiger Aero yet; the grid uses a no-UI screenshot of its review copy.

## Screenshots

`tools/shots.mjs` writes `shots/<screen>-flat.jpg` and `shots/<screen>-vr.jpg` (IWER emulated Quest 3) for every screen. Shots are git-ignored; the published page has the sheet.
