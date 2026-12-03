# Achievements and cosmetic unlocks

Status: Decided earning/activation slice APPROVED to implement by Derrick via Coordinator43415, December3 16:32 ET. Seasonal Vault held for a separate decision. No rollout approval.
Owner: Achievements Task Lead, session-53427342-c9e4-4297-bb43-5ed2d7b4ba29.
Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8 (pico).
Bead: aerobeat-web-assembly-n6g0. Goal: existing same-session achievements goal; round cap Maximum safe integer.

## Current decision and next check

Earn achievements free with an account. Pro pays for using cosmetic rewards, not for earning them. Keep earned rewards after Pro expires. Holiday rewards are earned by playing in their published day/range. Release existing designed themes through this system rather than creating more art.

Next: API Lead6364dc40 implements the existing completion/account reward contract; Integration4672642e agrees the pickup base. Client coder84baf4cb-b4af-4f0e-8dd4-fbf68bf24c88 (verified running) owns only isolated theme-picker policy/tests in .achievements-client from menu-integration c0b66884, Bead fwsz. QA Bead3uo58 owns actual journey validation. First-workout/UTC holiday earning/current-Pro activation start now; reward mapping and exact holiday dates were proposed to the Coordinator, message989c38fa. No product/API deployment or release-version commitment is made by this plan.

Dependencies: API6364dc40 owns account persistence and authenticated completion; Integration4672642e owns the live menu/game boundary; Theme kit92c70166 and Themesf68f86c2 own theme manifests, approved art and runtime. Coordinator assigns cross-repo work. Preserve their live dirty trees. This plan was drafted in a clean detached worktree from origin/main ced28ea8 because canonical main is divergent and contains other owners' edits.

## Goal and product shape

An athlete can see what they earned and why; a Pro athlete can equip earned rewards. A free athlete does not lose earning progress or awards. Guest workouts stay playable but do not silently become account achievements.

Proposed first slice:

1. **First workout:** one genuine completed workout grants an achievement. Start with this one milestone, using existing completed-workout truth, not a new score system. Further streak/count milestones and reward mappings are content additions after approval.
2. **Holiday collector:** one qualifying completed workout during the theme's explicit event window earns that holiday achievement and theme reward, even on Free. Use existing Winter Holidays and New Year's theme IDs/art; asset readiness remains with their owners. Do not assume occasion display dates are approved earning windows.
3. **Use rewards:** earned reward plus current Pro entitlement enables personal theme/equipment selection. Default equipment and the default theme stay available. Losing Pro restores the default effective selection without deleting the earned collection or saved preference; signing back into the same account restores server truth.
4. **Seasonal Vault: HOLD.** Derrick wants missed themes to feel earned, not bought access. Options sent: Annual Return (recommended: earn in next year's same UTC window; simple/earned but long wait); Remembrance (3 workouts on distinct UTC days after the season; earlier access but more history/state and less rarity); You Had To Be There (no later access; strongest rarity but excludes newcomers). Do not implement Vault acquisition or automatic Pro access before his choice.

The first runnable release should focus on achievements plus the two existing holiday themes. Equipment uses the same reward-kind rule only when approved equipment assets/IDs exist; no new equipment art, collision changes or invented gear promises. Aqua/Aero/default availability is preserved until the Coordinator explicitly changes it.

## Rules requiring review

- **Approved qualifying play:** complete any workout. Opening the game, preview, Test/replay and abandoned workouts do not count. No new minimum-duration or score requirement.
- **Approved event calendar:** UTC worldwide, explicit server-owned start/end instants, start inclusive/end exclusive, displayed with the time zone. Exact first-season dates await the proposed mapping decision; no public clock mutation for tests.
- **Proposed milestone backfill:** new first-workout award can use existing trustworthy account completion history; holiday awards require dated completion evidence in the configured window. No guessed retroactive awards or bulk data rewrite.
- **Theme precedence:** preserve existing playlist-provided themes and one-world behavior. A free athlete experiencing a playlist theme is not the same as personally equipping its reward. The theme-kit plan previously allowed paid selection of any theme; this proposal changes reward themes to earned-plus-Pro, so owners must agree that delta rather than silently changing the resolver.
- **Vault distinction:** retaining a reward is permanent; activating a Pro reward depends on current Pro. Confirm any Pro-only vault acquisition semantics before enabling it.

## Implementation tasks after review

### 1. Agree catalog and service boundary

Owner: this Lead with API6364dc40. Pending.

Use stable achievement IDs, reward IDs, requirement text and optional explicit event windows. Store earned-at and the acquisition reason on the existing account. Reuse authenticated workout completion and the current free/paid/admin entitlement contract (Pro is the product label). Make each grant idempotent by account plus achievement ID. The inspected activity normalizer currently creates a fresh server timestamp/random event ID per submission, so do not assume retry-stable completion identity or add count-based milestones on that assumption. Completion is validated client-reported activity, not a server-observed physical workout; preserve that existing trust boundary rather than invent anti-cheat. Do not trust a client-supplied earned list, clock or paid flag. No new anti-cheat, receipt/provenance service or parallel progress database.

Next acceptance check: focused service tests cover Free and Pro earning, guest behavior, repeated completion, event boundaries, persistent readback and entitlement transitions. API owner implements in its owning repo under a linked Bead.

### 2. Wire collection and activation into the actual game

Owner: this Lead's ordinary worker for owned isolated modules; integration/menu files only through agreed owner pickup. Pending.

Reuse the existing theme registry and contract resolver. UI distinguishes Not earned, Earned / Pro required, and Equipped. Reuse current account/session loading, real tier state and existing Pro prompt. Error/loading states do not grant rewards. Theme swaps preserve the existing shared flat/VR world and XR session rules. No separate achievement overlay framework or redesign.

Before visible UI implementation, obtain/register the approved achievement/collection design with the Layouts/menu owner. Existing approved Round5 screens remain unchanged. UI fidelity: no new approved achievement mockup yet; no fidelity pass is claimed. Register design truth, states and tier before building those screens.

### 3. Validate the affected product boundary

Owner: Lead plus one focused QA worker. Pending.

Extend existing project E2Es rather than build another runner. Test real signed-in Free completion -> earned collection -> blocked equip; real Pro account/readback -> equip -> reload; downgrade -> default with retained rewards; account switch isolation; holiday award and vault acquisition separately. Source fixtures cover clock boundaries; never change public server time or fabricate installed holiday acceptance. Document any test-date/service-fixture limitation.

Run on the real built assembly in flat/fake-webcam and IWER, then the Coordinator-approved public review target with real API calls. Capture named earned/locked/equipped states, compare against approved golden/candidate at the existing 5% tolerance, and keep candidate versus Derrick-accepted labels truthful. Acquire the project browser lock; Pico runs one browser at a time. Shared hardware and publishing remain Coordinator-owned.

Native acceptance tracker owner is this Task Lead's exact native session, with row keys to adopt after the execution scope is approved: account-earning, holiday-earning, reward-activation, seasonal-vault, collection-visual. Required build/reference/evidence levels are pinned at adoption; no source-only result counts as public acceptance. Screenshot N/A for nonvisual service tests. No product acceptance rows pass at planning time.

### 4. Document and hand off

Owner: this Lead, API owner and docs gardener for their repos. Pending.

Update relevant README/product rules with Free earning versus Pro use, event dates/time zones, retained rewards, vault semantics and actual available assets. Keep pricing copy free of undelivered equipment or blanket theme promises. Run relevant owner tests, inspect exact owned diffs, commit/push coherent changes, update Beads and send integration commits plus exact E2E output to the Coordinator. Only the Release owner declares shipped acceptance.

## References

- .plans/2026-12-03-safe-harbor-execution.md, feature decisions and entitlement boundary.
- .plans/2026-12-01-theme-kit.md, theme selection and manifest contract.
- .plans/2026-11-30-aerobeat-verification-standard.md.
- .plans/2026-12-01-release-process.md.
- src/menu/themes.js: registry stores a selection hint, not account ownership.
- aerobeat-web-contracts/src/theme-kit-contracts.js: existing resolveTheme.
- aerobeat-web-assembly-menu-integration/src/integration/round5-account.js: owner-supplied account and entitlement presentation.

## Planning result and resume point

Planning baseline: origin/main ced28ea8. No product code changed and no product tests/builds claimed. Memory search used healthy local-vector retrieval but returned no authoritative achievements design. Relevant repo plans and Coordinator assignment are the authority.

Resume after review: settle event calendar, completion qualification, milestone reward mapping and vault acquisition semantics; request the API owner's smallest existing completion/readback contract; register approved collection UI before implementation. Keep the existing achievements goal and hourly check armed while awaiting that review.
