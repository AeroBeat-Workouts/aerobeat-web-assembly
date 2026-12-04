# Executed offline validation

Final command:

```sh
python3 .ui-fidelity/evidence/round5-c0b-primary/validate-offline.py
```

**PASS** on all four artifact sets. This validates evidence integrity, not fidelity acceptance; each pair's structural result remains FAIL.

-24 retained original/copy SHA256 and byte-size checks passed. Originals were not rewritten.
- Actual PNG hash/bytes matched its observation; source pin810b438, CCDNW_zl bundle, exact state IDs, modes, tier/identity, difficulty3 where applicable, native viewport/DPR and productc0b/test687d matched expected input context.
- Before/after have the same time origin and recorded load/kit/menu/route/part flags. Before explicitly awaited font readiness; after did **not** await again (`fontReadyAwaited:false`); both report loaded font sets. This distinction is preserved, not converted into an atomic screenshot assertion.
- All1,254 property rows have resolvable original JSON Pointer sources. UNKNOWN values remain UNKNOWN. Property counts are not acceptance counts.
- Independent PIL per-pixel iteration reproduced exact/max-channel>40 counts for all four pairs; `diff-raw.png` equals direct ImageChops RGB difference.
- Listed regions plus tiny-region pixels exactly account for each threshold40 total. No masks, alignment, crop or resize.
- Side-by-side/composite dimensions match each original viewport. No dropped Canvas operation count was reported in the actual before samples.
- Owned new text files passed `git diff --no-index --check /dev/null <owned-file>` with no whitespace diagnostics. Exit1 under `--no-index` means the file differs from empty input; no staged changes were made.

Two initial failures were **owned check assumptions**, not product failures: the check first expected the after sample to await fonts again, then incorrectly expected exit0 from no-index added-file checks. Both were corrected against the retained observation/actual command semantics. No input/reference/tolerance or product code was changed to make validation pass.

The producer was rerun after final token classifications. It uses only existing ImageChops operations and the historical pure regions function; historical output loops are not executed. Re-running it only overwrites this task's generated artifacts from the retained original paths.

No relevant existing offline Home/Options evidence validator was found. Existing `scripts/validate-play-calibration-fidelity-browser.js` imports Chromium/Vite and tests other states; it was read, not run. No source suite, browser capture, auth/API request, credentials, hardware, native trace analysis, delegate, stage, commit or publish action occurred. Parent retains functional/trace ownership and final QA.
