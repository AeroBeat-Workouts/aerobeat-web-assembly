# Preview Global leaderboard

Status: Both Latest builds are ready for Derrick’s design review. At 6:13 PM ET bb75 relayed Derrick: “global leaderboard design, I haven't seen it yet, but put it on latest and I'll review.” e5a4 owns the API and 467 owns Latest. No independent releases.

Next: verify Global refresh when 467 completes the next scheduled catalog workout. No separate playback.

Installed Search passed at 10:11 PM ET. I checked the manifest, screenshot and results in `search-copy-1797563217314`. Latest Game a3701e21 / UI 1128c9a1 showed “Global boards are for playlists.” on Guest Search 570. There were no recorded leaderboard requests, errors, writes or workouts. 467 reported fresh review by f987ad5d. This does not demonstrate a catalog refresh.

The local integration passed at 9:50 PM ET. Assembly 224b4303 with UI 1128c9a1 matched the submitted adapter and reader. 467 reported 138/138 tests. Guest Search 570 → Preview → Global at 1600×1000 showed the intended copy. I inspected `search-copy-1797562200742/global.png` and `result.json`: no board requests, writes, errors or workout. Fresh QA fc2df80f-121e-44a3-9fdd-798a220ca7b8 was verified running and completed the copy, layout and request review. No changes recommended: one readable line in the existing style, no clipping, no unsupported lookup. This is local desktop evidence only.

Search acceptance: Expect “Global boards are for playlists.” and zero leaderboard requests for the Search ID. Tracker key search-playlist-only was added for this correction approved by bb75 at 9:37 PM ET. Assembly 8f0fcb46 was pushed and sent to 467. Both new regression tests failed before the patch. All 131 focused tests passed after it. The installed Search result is recorded above. Verify refresh on 467’s next scheduled catalog workout only. No replay or sign-in. 06f3 and 467 received the separate chart reset issue.

Diagnosis: the captured 570 Global tab said “Global scores are unavailable.” Search creates a synthetic `beatsaver-search` playlist. The reader accepted it even though activity submission and ranked finishes do not. Re-entry also reset the chart provider, so the BeatSaver-only predicate could not establish refresh. No request detail survived. e5a4 separately confirmed HTTP 404 for this Search ID with both providers. The service requires a scheduled, nonempty playlist for reads and ranked finishes. The new tests verify zero requests and explanatory copy for Search while preserving requests for catalog playlists with BeatSaver charts. At 9:32 PM ET 467 reported that Guest 570 finished with 46,650 and Personal Best matched on re-entry. The exact Global request assertion failed without retaining request details. Refresh is unverified, not a confirmed product defect.

Opening the playlist again clears song edits and restores the AeroBeat provider. Preview requests Global for the current mode and difficulty before the Global tab is clicked. Selecting BeatSaver Expert before playing does not imply BeatSaver on a fresh open. Compare the original assertion with any retained post-workout network evidence.

Privacy passed at 9:26 PM ET. On Latest Game 57ece3e8 / UI 1128c9a1, 467 corrected Pico navigation after the first attempt stopped in Settings. The flagged signup account reached Privacy. The preference read returned HTTP 200, eligible false and enabled false. The leaderboard row was disabled. There were no preference writes. Page and global sign-out were confirmed after each attempt. This verifies exclusion, not an eligible score or opt-in.

Assembly 7fdfc53c, SDK c8d188ba. Children 55fdl.2 Preview, 55fdl.3 completion. Tracker keys ranking, consent, guest, desktop, phone, latest-ui, latest-game. Existing Preview v3 layout is unchanged; Global content has no approved golden yet.

```yaml
ui_fidelity:
  design_truth: {repo: aerobeat-web-ui, files: [preview.js], approved: 2026-12-16, revision: 3}
  viewports: {desktop: {width: 1440, height: 900}, mobile: {width: 390, height: 844}}
  states:
    - {state: Global content, tier: freeform, drive: Open Playlist Preview and select Global}
  real_app: {build: assembly local SDK substitution}
  human_gate: Latest review by Derrick
```

History: Bead aerobeat-web-assembly-55fdl; assembly issue #1904.
Owner: session-a6479cff-da53-4f1a-9b6c-ea32ca4227c1. Goal cap: Maximum safe integer.

## Integration contract

Coder f3108fad-b536-461e-adce-b582631fa59c (SDK rows) and 099ac37b-5a7d-4af8-a2d1-2d806cbdf1a8 (run helper) verified running. Parent stages dependencies. API requires top-level completionId, completed:true, partial:false and score.points equal to sum. No context requirement communicated. Use map.mapId ?? map.id, no provider prefix. Board dimensions are ordered comma-separated values where different, otherwise scalar. Auto requires songs[].difficulty resolved.

## Debugging record — inherited tests

Problem: 6/30 failures in integration-preview-v2 and integration-utilities-v2. Expected native controls, observed undefined target/slice/y/alive and a different mode callback. Fixture → SDK presenter → missing or changed control. The same six errors occur with `node --test test/integration-preview-v2.test.js test/integration-utilities-v2.test.js` in an unmodified archive of 7fdfc53c with its original dependencies (baseline.log vs preview-test.log in work root). This rules out new Global code as the cause. Likely stale fixtures; an existing product failure remains possible. No fixes attempted. Keep tests intact, check actual tab and Privacy behavior on the built game and isolate any real mismatch before changing fixtures.

## Build diagnosis and next check

Problem: `npm run build` failed before compilation. Expected a menu integration build; observed `fatal: cannot change to .../aerobeat-web-hash: No such file or directory`. The default Vite config computes a release fingerprint by reading sibling Git trees; the staged integration packages are snapshots, not sibling checkouts. A code error cannot explain this pre-transform failure. No prior fix attempted. Verify using the actual menu target from scripts/build-integration-review.sh (`vite build --config vite.integration.config.js`), leaving release controls intact. Remaining unknown: integration bundle and browser outcome. SDK 80fffa25 and completion ce60e50d are local; worker tests passed separately. Parent must ensure numeric resolved levels on the wire.

## Local integration checkpoint

The integration target needed sibling Git archives and the installed MediaPipe WASM directory. Linked canonical Git suppliers and 467's MediaPipe installation into this isolated workspace. Temporarily selected SDK 80fffa25 locally only; restored the original pin after the build. 1,605 modules transformed; build passed. Focused tests for global-scores, leaderboard-run and integration-api-content passed 117/117. The host now uses the completed session's last chart package, numeric Auto levels, a per-run completion ID and rounded summed timeline seconds. Next: exercise the built game on Spark D, then obtain fresh review and verify Latest with the owners. No installed result yet.

## Browser check and correction

36b6188e with SDK 80fffa25 and live API 3c88335c: native Guest desktop and phone GET returned 200 and no scores. Local sample response showed all ten with tied ranks, but read-only text was faint in both empty and full states. Global disables the Guest sign-in target, which also multiplies its entire canvas opacity by 0.45 (kit.js). Separate response types rule out missing data. No previous contrast fix attempted. Follow the existing menu disabled-label fade compensation, not a change to input eligibility. Rebuild and compare both states with the same native clicks; verify Friends remains active. Built API check on Pico passed 32 private activities and 25 transaction attempts, including ties, adult consent and withdrawal. Demo adapter coder b9ba3351-9d39-4ba4-9d7e-dedb1eb60fe6 verified running for 55fdl.4 on b7621de4. 467 owns one shared Latest Guest 570 completion.

## QA handoff

SDK cc14df78 restores contrast. Rebuilt 36b6188e against it. Guest passed on Spark D at both sizes, live empty and synthetic ten-row results. Reviewer 9f4d8c0e-3fae-40b6-b2a0-a918abedc0ab confirmed readable rows and ties, and noted the test opened Friends first. Changed scripts/global-preview.cjs to open Global directly, then check Friends restores sign-in and Global stays read-only. Retain existing kit fade behavior for now.

Demo 1c353cef on b7621de4 passed four checks and both browser sizes. Initial temporary demo archive omitted src/integration and LICENSE; using the full source and license fixed the build. 467 has the combined QA inputs. Pending: installed Demo and game, one shared Guest completion, read-only Privacy with one flagged free adult cleared by bb75 and verified sign-out. Do not use an eligible identity or change settings on Latest.

The direct Guest route in b91288c1 passed on both local builds at both sizes. Captures are on Cookie in `/home/derrick/aerobeat-review/global-leaderboard/`: demo-direct (sample), game-direct (live empty), fixture2 (local sample). Preview Lead 06f3 independently compared all six with prior Preview anchors. No layout, distortion, clipping or navigation regressions observed; rank 10 clears the footer on phone. Different desktop widths preclude an exact pixel comparison. This is not installed or VR proof.

## Approved scope

Derrick said “global leaderboard: yes” at 5:00 PM ET on December 17. Latest publication stays with the integration owner.

Show the ten highest scores for the selected playlist, mode, difficulty and provider. Count one best complete run per athlete. Equal points share rank. Guests can read but cannot post. Only signed-in adults who explicitly opt in appear, by handle and points. Turning sharing off removes the entry. Friends sharing does not grant public consent.

Estimate: under $1/month extra for 10,000 views and 1,000 finishes if existing AWS services can use small indexed reads and writes. Revisit if that assumption fails.

## Latest review — Dec 17, 8:26 PM ET

Global is ready for Derrick’s review. Spark D ran `scripts/global-preview.cjs` on both published builds without fixtures. Guest opened Global directly, switched to Friends (sign-in required), then returned to Global and Personal. Desktop and phone passed on both builds. Demo adb14347 showed ten readable samples with ties at 2 and 7. Game 57ece3e8+ returned HTTP 200 for daily-2026-12-17, Flow, Auto, AeroBeat. Both views correctly said “No global scores yet.” Cookie holds the four captures in `~/aerobeat-review/global-leaderboard/{latest-ui,latest-game}/`.

The browser and shared lock were released. No eligible installed score is claimed here.

At 9:15 PM ET the separate approved Privacy run stopped before login. Chromium exited with `Trace/breakpoint trap` before the launcher could start the sign-in controller. Kernel logs show an AppArmor capability denial at startup; browser stderr was unavailable, so causation is not confirmed. The launcher warns on any nonzero SSH exit. Independent checks confirmed the browser gone, both tunnel ports closed, temporary profile absent and lock free. The slot was returned unused; neither sign-out applied. No protections were changed. Verify through 467’s existing Pico session instead: expect a disabled row and a successful preference read with both flags false.

Fresh QA c1c00c89-12a2-44ef-9b10-73e2f5e8ea7b (verified running, now complete) reviewed the four installed captures and Guest route. No actionable visual defects. All ten demo scores fit, including ties, and the game empty state was legible. The runner clicks Personal without asserting selection. It observes a response, not necessarily a new fetch after a click. Neither Personal selection nor a post-workout refresh is credited from this run.

## Delivery after approval — 55fdl

1. Confirm the current pins with the owners. Next check: submit two comparable local finishes and verify that only the higher one appears. Validate identity, song coverage, duplicate finishes and impossible totals. Reject incomplete runs. Exclude discovery seeds, test and Pro test events and currently flagged athletes before ranking. This is not cheat-proof.
2. Coordinate with the game and service owners to carry resolved song choices. Do not guess missing historical settings. Address Mixed and Auto explicitly. Keep personal progress independent of public eligibility.
3. Coordinate the separate opt-in with Settings. Keep Preview v3 layout, let Guest read Global without opening Friends, and display server ranks. Refresh after completion and selection changes. Document public visibility and eligibility in affected product and service docs.
4. Check real game completion, opt-out, ties, exclusions and selection changes. Verify ten-row readability on desktop and phone and Guest access on assigned hardware. Preserve existing release and visual checks. Record local and installed evidence separately in this session’s tracker after approval. Obtain fresh independent review before handoff.

## References

- Assembly e9579c5c, game owner 467: playlist finish currently sends partial, points and duration.
- UI a0ead42d, Preview owner 06f3: Guest sign-in guard hides social rows; rank currently derives from row number.
- Service owner e5a4: activity v3 lacks provider and accepts Flow and Boxing only. Commit 279500d exports isTestAccount for both stored events and current athletes.
- Verification standard and release process in the assembly plans. Source references above describe the starting point.
