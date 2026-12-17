# Preview Global leaderboard

Status: Proposed, not approved for implementation. Bead aerobeat-web-assembly-55fdl; assembly issue #1904.
Owner: session-a6479cff-da53-4f1a-9b6c-ea32ca4227c1. Goal cap: Maximum safe integer.

## Decision needed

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
