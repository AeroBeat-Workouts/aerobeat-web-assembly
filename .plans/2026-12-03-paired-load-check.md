# Paired startup load check from0.1.3

Status: approved implementation. Owner: Release Lead4c; Coordinator43415. Bead: aerobeat-web-assembly-i4g3 in canonical assembly ledger. Current branch: release-tooling; push target origin HEAD:main.

## Decision and boundary

Derrick approved via Coordinator at07:58 ET December3: run stable and candidate3 times each in the same window, compare load medians, candidate allowed at most20% over stable, retain60000ms ceiling and every other gate. This changes the method FROM0.1.3. Do not apply it to frozen0.1.2, its gate scripts, baseline files, immutable artifact or current root validation. For0.1.2 only, Derrick separately accepted the morning8384ms versus8656ms evidence as human acceptance.

## Tasks

1. Implement the smallest integration with the existing perf runner/release gates. Keep navigation/readiness/context/CPU4x/frame sampling unchanged. Use fresh sequential runs, stable/candidate interleaved where practical. Preserve individual results and reject missing/failed measurement; do not select best runs. A load-only historical-baseline miss must not defeat the approved new paired comparison, but unrelated metrics/errors must never be suppressed.
2. Focused existing-suite regressions: median3, exact20% boundary,60000ms ceiling, missing/failed observations and unrelated failures. No toy product proof or new test framework.
3. Update the existing release process/checklist and minimal operator usage. Explain current root must still serve previous stable during candidate comparison, then promote and run original post-promotion functional checks. Do not invent a reference after stable has already changed.
4. Parent review and relevant source validators, then one real existing-runner boundary check in an authorized later window. Source-only tests are not runtime acceptance. Commit/push coherent source and docs; no public deployment in this slice.

## Ownership

Coder owns scripts/release performance/gate code and focused tests only. Parent owns plan, Bead, release checklist integration and current0.1.2 release. No worker may use Spark/browser/credentials, modify publish.sh, product pins, goldens or baselines. No other gate changes. Flag material ambiguity rather than silently choosing a looser rule.

ui_fidelity: N/A; no player-facing UI change. Screenshot: N/A for nonvisual source method; genuine runtime evidence still required before installed acceptance.
