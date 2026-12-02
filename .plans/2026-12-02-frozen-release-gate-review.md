# Frozen release provenance gate — review only

Status: approved to prepare a separate patch; changed release semantics await Derrick's approval.
Parent: 0833ef4. Branch: review/frozen-release-provenance-0.1.2.
Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8.
Beads: aerobeat-web-assembly-sv77 (patch), aerobeat-web-assembly-sndk (release, remains open).
Active release plan: .plans/2026-12-02-release-0.1.2.md in the release-tooling worktree.

## Scope and next check

Prepare only an opt-in AEROBEAT_FROZEN_RELEASE=1 gate correction and focused local Git fixture tests. Keep strict default, exact checkout/tree/cached origin/main/clean status/canonical SSH origin checks and every dependency pin unchanged. No launcher wiring, candidate application, Spark work, browser, build, golden updates or publication. Next check: actual gate function against local public-main ancestry fixtures. Screenshot N/A: nonvisual test tooling only.

1. Complete: inspect README, release plan, gate and isolated parent; claim patch Bead.
2. Complete: change only public-tip comparison in frozen mode; test existing invariants.
3. Complete: focused tests, syntax and JSDoc; document results and separate review commit. No push: GitHub reports this repository is PUBLIC, outside the conditional private-repository push authorization. Release Bead stays open.

## Diagnosis before editing

### Exact observed failure

Release owner reports scripts/validate-shared-hash-provenance.js:70 fails its current-public-main equality assertion after contracts public main advanced from frozen 93da740 to 8eaa01e57c70af9505bf1805414cddfc758be1a9. Exact checkout/tree/status/origin/tuple reportedly pass. This lane has not rerun live QA.

### Expected behavior and execution path

The normal unit gate reads committed releaseDependencyPins, validates exact dependency identities, then runs ls-remote origin refs/heads/main for each pin. Strict mode should still require equality. Explicit frozen mode should accept only public main containing the frozen pin, not a repin or a diverged public branch.

### Root cause and alternatives

Line70 directly compares mutable public main with an immutable release pin. Legitimate descendant advancement therefore fails despite an unchanged checkout. Dirty checkout, wrong origin or wrong pin are alternatives, but the owner reports those checks pass and they remain mandatory. No previous fixes attempted in this lane. Unknown: final full-QA result; reserved to release owner.

### Minimal reproduction and verification

Create a real Git repository and bare remote. Freeze checkout and cached origin/main at a pin, then advance remote main. Strict must reject; frozen must accept a descendant while retaining checkout/cached refs/status. Divergent and unrelated tips must fail. Wrong HEAD/tree/cached ref/origin and dirty content must still fail in both modes. Missing remote tip objects must be fetched by exact SHA without changing checkout or cached refs; command errors must propagate.

### Recommended fix

A small gate-only helper exposes the existing six checkout assertions for real fixture tests, with only the public-tip assertion branching on the explicit flag. No production fingerprint or runtime changes, framework or manifest. Simpler inline-only branching avoids a helper but leaves tests duplicating logic or requiring unsafe canonical sibling mutation; the small helper keeps tests on the actual gate implementation.

Problem: immutable freeze versus mutable public tip.
Observed symptom: current public main drifted assertion at line70.
Root cause: unconditional equality.
Evidence: direct source comparison and release-owner report.
Failed approaches: none in this lane.
Corrective action: explicit frozen ancestry check, strict default unchanged.
Verification test: real local Git gate fixtures.
Related files/components: provenance validator and focused test.
Remaining uncertainty: full pinned-runtime suite and release acceptance belong to release owner.

## Results

- `node --test test/release-dependency-checkout.test.js test/release-tuple.test.js`: PASS 17/17 (9 focused gate tests plus 8 existing tuple tests). Uses real local repositories, bare public-main transport, exact origin strings and actual Git ancestry/fetch operations. Expected transport-failure cases print Git errors but pass their rejection assertions.
- `node --check` on both changed scripts and the new test: PASS.
- `npm run check:jsdoc`, `check:imports`, `check:components`, `check:docs`: PASS. The combined `npm run check` stops at `check:console` because this isolated worktree has no installed Playwright (`ERR_MODULE_NOT_FOUND`). No dependency installation or browser retry attempted.
- `git diff --check`: PASS. New fixture is included in normal `test:unit` and matches the existing `test:release` glob.
- Full pinned-runtime unit suite and live release QA deliberately not run: canonical sibling versions have diverged and this lane must not alter them. These are local gate-fixture/source results, not installed-product acceptance.
- Runtime source, dependency pins, package-lock, tuple and release launcher are unchanged versus0833ef4. No candidate apply, Spark/ref/source/browser changes or publication performed. Read-only final observation: release owner independently advanced candidate to7803400 (golden update); this branch remains based on0833ef4 and does not contain that change.
- `gh repo view ... --json visibility,isPrivate`: PUBLIC / false. Review branch stays local; private-repository push condition is not met.

Review handoff: use `AEROBEAT_FROZEN_RELEASE=1` only after Derrick approves the semantics and the release owner chooses to apply this separate commit. Default behavior remains strict. The helper is the only small extraction: it lets fixtures exercise the exact existing checkout checks rather than duplicate them or mutate canonical siblings. Batch object lookup avoids catching/ignoring Git failures; exact-tip fetch adds only missing commit objects, never rewrites refs. No new provenance framework. The simpler inline-only alternative is fewer helper lines but much less safe isolated regression testing.
