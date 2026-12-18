# Preview Global leaderboard

Status: In progress for Latest review. At 6:13 PM ET bb75 relayed Derrick: “global leaderboard design, I haven't seen it yet, but put it on latest and I'll review.” This supersedes the earlier wait. Local product work here; e5a4 owns API and 467 owns Latest. No independent releases.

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

## Original proposal

Derrick said “global leaderboard: yes” at 5:00 PM ET on December 17. The Coordinator selected the local-build recommendation on timeout, not by an explicit reply. Confirm the following before building. Deployment, spending and Latest require separate permission.

Show the ten highest scores for the selected playlist, mode, difficulty and provider. Count one best complete run per athlete. Equal points share rank. Guests can read but cannot post. Only signed-in adults who explicitly opt in appear, by handle and points. Turning sharing off removes the entry. Friends sharing does not grant public consent.

Estimate: under $1/month extra for 10,000 views and 1,000 finishes if existing AWS services can use small indexed reads and writes. Revisit if that assumption fails.

## Delivery after approval — 55fdl

1. Confirm the current pins with the owners. Next check: submit two comparable local finishes and verify that only the higher one appears. Validate identity, song coverage, duplicate finishes and impossible totals. Reject incomplete runs. Exclude discovery seeds, test and Pro test events and currently flagged athletes before ranking. This is not cheat-proof.
2. Coordinate with the game and service owners to carry resolved song choices. Do not guess missing historical settings. Address Mixed and Auto explicitly. Keep personal progress independent of public eligibility.
3. Coordinate the separate opt-in with Settings. Keep Preview v3 layout, let Guest read Global without opening Friends, and display server ranks. Refresh after completion and selection changes. Document public visibility and eligibility in affected product and service docs.
4. Check real game completion, opt-out, ties, exclusions and selection changes. Verify ten-row readability on desktop and phone and Guest access on assigned hardware. Preserve existing release and visual checks. Record local and installed evidence separately in this session’s tracker after approval. Obtain fresh independent review before handoff.

## References

- Assembly e9579c5c, game owner 467: playlist finish currently sends partial, points and duration.
- UI a0ead42d, Preview owner 06f3: Guest sign-in guard hides social rows; rank currently derives from row number.
- Service owner e5a4: activity v3 lacks provider and accepts Flow and Boxing only. Commit 279500d exports isTestAccount for both stored events and current athletes.
- Verification standard and release process in the assembly plans. No implementation, build or acceptance result yet.
