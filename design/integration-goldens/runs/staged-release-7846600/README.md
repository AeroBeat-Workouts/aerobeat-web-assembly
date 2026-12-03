# Staged 0.1.2 — actual login and native feature checks

Actual target: https://www.aerobeat-workouts.com/review/release/0.1.2/

Build: 78466004896aa5b2e85f691d6e5749bd26d7a7a6, bundle integration-BPSfkvfe.js. Native test source: b293a6d. Runs completed December 2, 2026, 21:29–21:54 America/New_York, through the Release-assigned remote browser. No product source or global configuration changed.

## Results

- Genuine existing-account hosted login: **4/4 PASS**. Actual Settings → Cognito PKCE → live code exchange → exact returned paid menu → completed real profile/developer flags. No fixture-token injection or profile writes in this login check.
- Original auth + Friends: **44/44 PASS**. Actual free/paid tiers, restored paid privacy preferences, requests/accept/feed/reaction/bests, and six existing comparisons.
- Original birthday/handle/rights setup: **28/28 PASS**, including seven existing comparisons.
- Original SMS consent: **31/31 PASS**, including four existing comparisons. Real start returned sent:false; no code confirmation or bypass; SMS remained off.

The native batch totals **103/103**, including **17 unchanged comparisons**, worst difference 2.34%. The legacy Friends18/setup27/SMS30 predicates remain; the current canonical runner additionally checks game initialization once per family. Original masks, 5% thresholds, and the existing loose progress comparison are unchanged. Reference candidates were neither replaced nor promoted. This is actual staged proof, not an old 3f2 result relabeled current. The token-fixture auth group is distinct from the genuine hosted-login4/4 above; no daily-play/pick charging claim follows from either.

## Failures preserved and cleanup verified

`real-menu-signin/attempt1-observer-gap/` preserves the first1/4 run: the actual exchange returned HTTP200, but CDP could not read its body after callback navigation. `attempt2-pass/` is the genuine4/4 rerun after a read-only real Response.clone observer correction. It neither replaces the Response nor changes assertions. All four actual screenshots and safe profile/result files are retained.

The strict birthday/SMS wrappers each exited1 after their UI oracle passed: original cleanup left one rights row in each exact NEW owned partition. Both original failure logs are retained. `cleanup-recovery.log` records measured rights-only residue, guarded deletion of only those two rows, then independent reads proving exact owned Cognito, canonical/email/identity mappings, social/activity partitions, handle/code indexes and SMS pending absent. Recovery exited0. Both global email and SMS delivery flags were explicitly OFF before/after and never changed.

All owned browser clients/contexts closed; Release received BROWSERFREE. This evidence does not authorize publication, prove physical-headset behavior, accept future menu ports, or replace the owning live acceptance tracker. Separate local My Music main52/52 plus exact omitted public-help predicate1/1 remains under `../local-release-7846600/my-music/`; its main localhost GAP is not rewritten53/53.
