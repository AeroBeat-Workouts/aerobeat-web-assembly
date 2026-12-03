# Paired startup load check from0.1.3

Status: **Complete: source, review and genuine tooling boundary passed.** Parent independently reran40/40 release tests after final edits; JSDoc/import/syntax checks passed. The unchanged publisher accepts explicit AEROBEAT_PERF_STABLE, while old0.1.2 ignores it. Every observation retains the60s hard ceiling. Native batch781 completed six real runs, with all non-load checks passing. Resources were returned08:32:29, before the08:35 deadline. This validates the new tooling against existing1.2/1.1 fixtures; it is NOT product1.3 acceptance or retroactive1.2 gating. Owner: Release Lead4c; Coordinator43415. Bead: aerobeat-web-assembly-i4g3 in canonical assembly ledger. Current branch: release-tooling; push target origin HEAD:main.

## Decision and boundary

Derrick approved via Coordinator at07:58 ET December3: run stable and candidate3 times each in the same window, compare load medians, candidate allowed at most20% over stable, retain60000ms ceiling and every other gate. This changes the method FROM0.1.3. Do not apply it to frozen0.1.2, its gate scripts, baseline files, immutable artifact or current root validation. For0.1.2 only, Derrick separately accepted the morning8384ms versus8656ms evidence as human acceptance.

## Tasks

1. Implement the smallest integration with the existing perf runner/release gates. Keep navigation/readiness/context/CPU4x/frame sampling unchanged. Use fresh sequential runs, stable/candidate interleaved where practical. Preserve individual results and reject missing/failed measurement; do not select best runs. A load-only historical-baseline miss must not defeat the approved new paired comparison, but unrelated metrics/errors must never be suppressed.
2. Focused existing-suite regressions: median3, exact20% boundary,60000ms ceiling, missing/failed observations and unrelated failures. No toy product proof or new test framework.
3. Update the existing release process/checklist and minimal operator usage. Explain current root must still serve previous stable during candidate comparison, then promote and run original post-promotion functional checks. Do not invent a reference after stable has already changed.
4. Parent review and relevant source validators, then one real existing-runner boundary check in an authorized later window. Source-only tests are not runtime acceptance. Commit/push coherent source and docs; no public deployment in this slice.

## Ownership

Coder owns scripts/release performance/gate code and focused tests only. Parent owns plan, Bead, release checklist integration and current0.1.2 release. No worker may use Spark/browser/credentials, modify publish.sh, product pins, goldens or baselines. No other gate changes. Flag material ambiguity rather than silently choosing a looser rule.

ui_fidelity: N/A; no player-facing UI change. Screenshot: N/A for the nonvisual method. Native evidence is under release-qa-evidence/0.1.2/final-7846600/tooling-paired-0.1.3; it validates tooling on existing public fixtures, not an unreleased product build.

## Actual validation, December3

- Source: coder and parent both passed40/40 existing release tests, including9 focused additions. JSDoc/import/syntax/diff checks passed. Publisher and baseline files have no code diff. Raw measurement main is unchanged. CLI forwarding and publisher environment fallback were source-tested and exercised by the existing dry-run command without credential fetch.
- Genuine direct runner: batch781, invocationa229b50349c54651857b321ad96e2fd5, ran13:26:03–13:30:57 UTC (4m55s), exit0. Reviewed runner SHA61f09497775953d3a9ee182663082b4ad5ca83367ff32bff9c7f10097df9f44f matches the executed copy. Existing real fixture targets were stable1.1/full44f immutable and candidate1.2/full784 root. Version1.3 selected the future method only.
- Loads: stable8976/6074/7883ms; candidate5957/6100/6057ms. Medians7883 and6057ms, candidate23.2% lower. All24 individual non-load rows passed, errors[] for every run. Parent independently recomputed the comparison from all six saved JSONs. Raw stable runs1 and3 retain historical-baseline loadFAIL/exit1; the approved paired comparison alone supersedes those load rows. No best-run selection.
- First batch778 failed setup before any browser measurement because the relocated copy lacked the existing IWER path. Its failed aggregate is retained. The established explicit IWER path fixed the operator wrapper; no install or product change. The later successful run uses a different output and fresh results directory.
- Cleanup verified08:32:29: no owned running units or listeners9332/9333/5173, no token file or tunnel, frozen784 clean, baseline SHA06c7…c782 unchanged. No AeroBeat GPU compute; foreign GNOME remote-desktop process left untouched. Center received return589bc0ca before08:35. Owned checkout/dependencies and ignored nonsecret tools/logs are intentionally retained. No further hardware use authorized by this returned booking.

This completes implementation and its affected runner boundary check. It does not pass a future0.1.3 product release, change0.1.2's oracle, or replace its retained11954ms native failure/human acceptance.
