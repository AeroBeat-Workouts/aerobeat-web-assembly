# Make browser console checks explicitly opt-in

Status: source guard and all owned validation complete. C4 approved this bounded incident repair. Bead aerobeat-web-assembly-o34jv, discovered-from aerobeat-web-assembly-fz8cg. Owner: delegated content/loading worker reassigned only to this policy slice. Current branch menu-integration; preflight HEAD1e5111e78ce650430b259a6aa68e5df5f828b391.

## Decision and remaining parent action
An actual full-check invocation accidentally launched Chromium on Pico. The existing CLI now requires AEROBEAT_BROWSER_CHECKS to equal the exact string "1" before creating Vite, HTTP servers or Chromium. Its ReadPixels policy and console-collector source checks still execute first. All other values print an explicit SKIP, say no browser validation ran, and exit0. There is no fake browser pass.

Only the parent-authorized Spark runner may set the real flag. This worker did not enable it, launch a browser, contact Spark or attach to the existing diagnostic browser. Explicit1 was exercised only in a mock environment object passed to the existing source-execution test style. Parent still owns setting the opt-in inside its authorized remote Spark launcher. The flag is an explicit policy switch, not host authentication or a new security framework.

## Owned change and validation
- scripts/validate-playwright-console-noise.js: seven-line comment/guard after both existing source checks, before the first createViteServer call. Direct CLI invocation is guarded, not only the npm wrapper. Existing browser assertions remain unchanged.
- test/integration-validation-profile.test.js: six new actual-entry-prefix regressions using mocked process, source-check and Vite boundaries. Default/unset, undefined, empty,0 and true all retain source checks then skip before server creation. Mocked exact1 reaches the Vite boundary with the integration config and no SKIP. No real server/browser is created by these tests.
- This plan is the documentation output. README, package.json, parent plans, E2E, pins and product/UI code are outside the assignment and untouched.

Passing source-only checks, December8 around18:02ET:
1. Read back guard at lines17–40 and verified exit precedes both createViteServer and chromium.launch before invoking any validator/check command.
2. node --check on both owned JS files: PASS.
3. node --test test/integration-validation-profile.test.js:12/12 PASS,0fail/cancel/skip,1.998675918s. Existing provenance, package-root and profile gates retained; six opt-in regressions added. Job930 exit0.
4. env -u AEROBEAT_BROWSER_CHECKS npm run check: PASS. JSDoc/import/component/docs checks pass. Actual console CLI runs ReadPixels/collector source checks, prints SKIP browser console validation and explicitly says no browser validation ran. Job932 exit0. No real opt-in was set on Pico.
5. git diff --check: PASS. Exact source patch reviewed: seven validator lines plus42 test lines. No browser/installed-product acceptance claimed.

## Ownership and delivery
Pre-existing foreign dirt was preserved: .npmignore, parent plans, e2e-integration.mjs, release-fingerprint.js, integration-supplier-snapshots.test.js, local DB and build directories. No package.json edit. Commit/push only these two JS files and the archived owning plan on current menu-integration; full SHA/tree belongs in the Bead/handoff after push. Parent alone owns the next actual Spark browser run and flag setting.
