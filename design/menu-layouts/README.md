# Menu layouts: interactive mockup (Frutiger Aqua)

**Status: mockup for Derrick to feel the flow.** It is design work, not game code. It covers every screen in [`.plans/2026-12-01-menu-design.md`](../../.plans/2026-12-01-menu-design.md), in the Frutiger Aqua theme only, with fake data. The friends screens from the friends Lead are included too.

Open it at `/review/menu-layouts/` once it is published. It works flat (mouse, touch, keyboard as pointers) and in VR with Enter VR. Grey dashed pills labelled **Mock · …** stand in for things an API or the athlete would do, such as "approved on phone" or "finish playlist".

## The flow

1. **Loading and setup.** A progress bar, then "How are you playing?": Webcam or VR headset.
   - Webcam: Allow camera, a framing check, then T-pose. Blocked-camera state included.
   - VR: Enter VR, then T-pose.
   - "I have neither" explains that a webcam or headset is required.
   - T-pose: hold for 3 s while a band of sunlight fills the ring. It happens once per session; Settings and the pause panel can redo it.
2. **Home.**
   - The daily playlist is the glass ring on the left (free; guests can play it).
   - **For You** (Recommended, Popular, New To You), **Library** and **Search** carry a crown when locked.
   - The account chip sits top right. A guest sees a sunlit "Sign in to keep your athlete score"; a signed-in athlete sees handle, tier and athlete score.
   - The progress card shows you and a friends summary, with a 26-week trend line (crowned for free athletes).
   - The **system strip** sits bottom centre on every menu screen: Fullscreen (Exit VR in VR), Settings, Account.
3. **Playlist detail.**
   - Left: songs with lengths, total time, a one-line theme note, and paging (Up / More) for long playlists.
   - Centre: the art as a backdrop, **Flow / Boxing** (remembered per playlist in this mockup), the "Play in this playlist's theme" toggle with the theme's preview image (crowned), and **Options**.
   - Right: **Your progress** (last and best), friends' bests, and the community line.
   - Back and Play stay on the left and right domes, as today.
4. **Gameplay.** A stand-in highway with AeroBeat's fixed note shapes in the theme's two note colours (Boxing shows round targets).
   - The panel sits lower left: playlist rows, the current song's timeline, 5 level dots, song score and combo top right, then Pause, Calibrate, Volume and Fullscreen (Recenter and Exit VR in VR).
   - The panel is semi-transparent until a pointer is over it.
5. **Pause.** The notes freeze and the world dims. The panel expands:
   - Resume (the accent), Restart song, Calibrate, Fullscreen (Recenter and Exit VR in VR), and Quit playlist (with confirm, goes to Results);
   - jump to any song (with confirm), seek points on the timeline, rewind 10 s, music and sound volume.
6. **Results.** Minutes, accuracy, athlete score change (+12 → 66), calories, songs N of M, streak, a friend line, reactions, and the community line. A run with skips, rewinds or a quit is marked **Partial**. Play again and Home.
7. **Settings.** Group bubbles: Personal theme, Account, Comfort, Audio, Input, and Dev mode (dev/admin only).
   - Personal theme: a grid of preview images, crowned for free athletes. Choosing one shows the swap: a fade to black in VR, a crossfade flat.
8. **Account.** Sign in/out, tier, handle, friend code, subscription, privacy (capture opt-out, friends and share switches, teen 18+ locks), notifications (email switches, SMS opt-in with consent and a 6-digit code, time zone).
9. **Sign-in.** Flat: "Continue to sign in" (the hosted login page in a popup).
   - VR: the device code **K7QM** with a QR code, "Waiting for you to approve…", expired and done states, and **Open in browser** (with a "Leaving VR" step).
   - The first sign-in then asks for **birth month and year** (with a confirm step; under 13 goes back to guest) and a **handle** (suggestions plus an on-screen keyboard, the `name#4821` preview and a refused-name error).
10. **Premium.** Hover or aim at any crowned item: "Part of AeroBeat Premium" and one **Upgrade** button.
    - Flat: Stripe Checkout in a popup.
    - VR: **Open in browser** or **Send me a link** (email plus a link and QR code to finish on a phone). The tier updates on return.
11. **Friends** (from Account): Your code (and Invite with a QR), Add friend (a 6-key keypad over the 31-character code set, plus find by handle for adults), Requests, Feed with 5 reactions, This week, Friend list (Remove, Block, Report with reasons) and Referrals.

## How it is built

- One scene. The shared menu runtime (`src/menu`, taken from the Frutiger Aqua review copy in `../theme-demo/frutiger-aqua/`) runs the real theme: sky, sea, glass shapes, wrist markers, VR rays and the hold rules. Its own 12 targets stay hidden.
- Every screen is built from glass parts (`src/kit.js`): panels, pills, bubbles, domes and the ring, all on the theme's own shaders, meshes, palette and Aqua Sans. Each selectable part is registered with `menu.addTarget`, so mouse clicks, webcam wrists and VR rays select it on the runtime's rules (hover, then a 520 ms hold).
- Parts bubble up out of the sea when a screen opens and sink back when it closes. Gameplay, pause and results happen in the same place.
- `build.mjs` bundles everything into `index.html` + `assets/` with Vite. Nothing loads from sibling repos at run time.

| File | What |
|---|---|
| `src/main.js` | Boot, navigation (`nav.go`, `nav.back`), the system strip and account chip, Enter VR, probe hooks |
| `src/kit.js` | The glass parts, the Premium tip, show/hide motion, icons |
| `src/screens.js` | Setup, T-pose, home, library, playlist detail, options |
| `src/gameplay.js` | Stand-in highway and notes, the gameplay panel, pause, confirm, results |
| `src/screens-account.js` | Settings, account, privacy, notifications, sign-in, age and handle, payment, friends |
| `src/data.js` | Fake playlists, friends and the mockup's state |
| `src/vendor/qrcode.js` | qrcode-generator 1.4.4 (MIT) |
| `tools/` | `smoke.mjs` (one screen), `shots.mjs` (every screen, flat and IWER VR), `e2e.mjs` (click-through) |

```sh
node design/menu-layouts/build.mjs
flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/shots.mjs
flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/e2e.mjs [url]
```

## Questions for Derrick

Gaps, conflicts and assumptions the design leaves open. The mockup takes the choice in *italics* for now.

**Layout and runtime**
1. **The runtime has fixed slots.** Today every screen is one hero, 4 song bubbles, Library, More, Back and Play at fixed places. These screens need lists, grids, toggles, keypads and panels. *The mockup adds host-built glass parts through `menu.addTarget`.* Should the runtime gain generic parts (panel, row, toggle, grid, keypad) that themes style? The menu themes Lead owns that change, and it would land after the 0.1.0 freeze.
2. **System strip position.** *Bottom centre, below the menu band, on every menu screen; hidden in setup, gameplay and pause* (the gameplay panel has its own Fullscreen or Exit VR). On wide flat screens, should it move to a corner? (The theme kit Lead asked the same.)
3. **Account chip.** *Top right, with the handle's initial on a lagoon disc.* Avatar, initials or a generic icon?
4. **Long lists.** Playlists have 20+ songs and Library has many playlists. *The mockup pages in steps (Up / More) instead of scrolling,* because wrists and rays can't flick-scroll reliably. Is paging right?
5. **Library and Search crowns.** The design says For You, Library and Search are crowned "when locked". *The mockup locks all three for guests and free athletes.* Is a free athlete's own Library really Premium?
6. **Locked Play.** *Play is crowned on paid playlists (For You) for free athletes; the daily playlist is always free.* Can a free athlete play anything besides the daily?

**Playlist detail**
7. **Flow or Boxing memory.** The design says "remembered per athlete". *The mockup remembers it per playlist.* Per athlete, or per athlete and playlist?
8. **Theme toggle for free athletes.** *The toggle shows "on" and is crowned; free athletes always get the playlist's theme.* Correct?
9. **Options.** *Obstacles off, One-handed and Seated are on/off rows on their own screen.* Do they persist, and does Seated duplicate the Comfort setting?

**Gameplay, pause, results**
10. **Seeking.** *Pause offers seek points at 25/50/75% plus rewind 10 s,* because dragging a thin timeline with wrists is hard. Is that enough, or a real drag?
11. **Volume in the playing panel.** *Volume opens the pause panel at the volume controls* (the game pauses). Should volume work without pausing?
12. **Calibrate from pause.** *It goes to the T-pose screen and back to pause.* Fine?
13. **Between songs.** *No interstitial: the next song starts.* Is there a per-song results card? (The integration Lead asked.)
14. **Partial runs.** *Results shows "Partial run" with a note.* Does a partial run still update the streak and community totals?

15a. **Gameplay panel in VR.** *The mockup keeps the panel on the design frame (lower left, 1.6 m away), as on a flat screen.* The HUD proposal puts it world-locked at bearing −55°, angled up at the athlete. That placement comes from the athlete-score Lead's real panel; the mockup does not repeat it.

**Settings and themes**
15. **Theme swap flat.** The design names only the VR fade. *The mockup crossfades on flat screens.* Is that right?
16. **Dev mode visibility.** *Shown only to dev and admin accounts* (the mockup shows it for Premium so it can be reached). How does the game know an account is dev or admin?
17. **Frutiger Aero preview.** The theme kit has no preview image for Frutiger Aero yet. *The grid uses a flat screenshot as a stand-in.*

**Sign-in, payment, first sign-in**
18. **Flat sign-in.** *Popup to the hosted login page; "Use a code instead" also offers the device code flat.* Popup or redirect?
19. **"Send me a link".** *It emails the signed-in address and also shows the link and QR.* Email, the QR, or both?
20. **Handle entry without a keyboard.** *Four suggested handles plus an on-screen keyboard (big keys for wrists and rays; one key for digits).* Is the keyboard needed, or are suggestions plus a reroll enough?
21. **Age picker.** *Month and year with arrow steppers and a −10 y jump, then a confirm step.* A scroll wheel instead?

**Friends** (from the friends Lead)
22. **Friends on Home.** *A compact Friends half-card next to "You" in the progress card (group line and 2 news lines; reactions live on the Friends tab).* The friends plan wants the 3 newest feed items with 5 reaction buttons each on Home, which does not fit beside For You. Keep Home compact?
23. **Code keypad in VR.** *6 keys at a time, paged through the 31 characters (6 pages).* A full 31-key grid fits flat but is tight in VR. Is paging OK?

## Screenshots

`tools/shots.mjs` writes `shots/<screen>-flat.jpg` and `shots/<screen>-vr.jpg` (IWER emulated Quest 3) for every screen. Shots are git-ignored; the published page has the sheet.
