# Offline validation

Executed `python3 .ui-fidelity/evidence/round5-c0b-webcam/prepare-offline.py` twice after initial generation; final counts reproduce exactly. No capture was rerun.

Independent PIL/hash assertions passed:
- Six copied input files have the same SHA256 as their retained originals and `pair-context.json` values.
- Actual hash matches its observation and the assigned PNG hash.
- `diff-raw.png` equals ImageChops.difference(reference RGB, actual RGB) byte-for-pixel.
- Independent per-pixel iteration counts828,703 any-different pixels and199,190 pixels with max-channel difference >40.
-879 listed connected regions plus447 tiny regions account for all199,190 pixels; tiny regions contain613 pixels.
- Side-by-side dimensions3200×1000; reference/actual/diff composite4816×1000.
-312 sourced property rows:118 PASS,132 UNKNOWN,59 N/A,2 RESIDUAL,1 ACTUAL-ONLY. These are not acceptance counts.
- Actual before/after part arrays equal; observed sample span4892.5ms, not an atomic-frame assertion.

Final Git inspection: branch `menu-integration`; only this new evidence directory is newly untracked alongside the pre-existing unrelated `:memory:.ses`. The parent's already-dirty plan remains dirty and was not edited by this slice. Index diff is empty. No stage/commit, product/golden edits, background jobs, network, browser or delegates.
