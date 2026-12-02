# Menu Premium-tip regression on Spark

## Exact observed failure / expected behavior
Merged mockup E2E on Spark Chromium: 148 passes, 8 failures. Premium tip exists after aiming at a locked item, but premium-close is missing by the next click; tapped tip should stay until close or Upgrade. Separate failures: the transient theme-swap screen is already gone at assertion, and the temporary Python server returns a 404 (resource identification pending).

## Execution path / most likely root cause
Mouse move aims at foryou-popular → kit update calls showTip(it,false) → showTip mutes every target except Upgrade/close, including the originating locked target → following mouse click cannot call its onSelect/showTip(it,true) → pointer leaves → unpinned 1800ms timeout destroys tip. Slower Spark software rendering exposes the sequence. Code: kit.js showTip target filter lines 380–382. Targeted Spark reproduction: move to popular, wait150ms, click, leave; after3s premium-tip list is empty.

## Alternatives / prior fixes / unknowns
Prior delivery pinned tapped tips with Infinity but did not preserve the source target long enough to receive the tap. A slow screenshot/assertion alone does not explain why a pinned tip disappears: Infinity cannot expire. Unrelated hover-target overlap remains possible; retaining only the originating target alongside tip controls is the smallest candidate fix. Theme-swap assertion timing and the precise404 resource remain separate unknowns, not diagnosed product defects.

## Minimal reproduction / proposed verification
On settled guest Home, aim at popular for150ms, click, leave, wait3s. Expected: tip still alive, not removing. Repeat with candidate source-target exclusion; then run the existing complete E2E. Close/Upgrade must still win where their controls overlap neighbours.

## Recommended fix
Exclude the originating locked target from the modal mute filter; keep all other background targets disabled. This lets click/hold upgrade the hover tip into a pinned tip without restoring unrelated neighbours.

## Debugging record
Problem: tapped Premium tip expires.
Observed symptom: source hover tip gone after3s despite click.
Root cause: modal disables its originating click target before it can pin the tip.
Evidence: showTip mute filter and targeted Spark reproduction above.
Failed approaches: earlier Infinity pin alone did not keep source selectable.
Corrective action: retain originating target in modal target set.
Verification test: targeted hover-then-click retention; existing E2E afterward.
Related files/components: design/menu-layouts/src/kit.js, tools/e2e.mjs.
Remaining uncertainty: full integrated round3 regression suite pending. Targeted rebuilt Spark check PASSED at13:13: tip survives hover150ms→click→leave→3s; screenshot round3-premium-flat.png shows foreground prompt with padding and dimmed background. Server log identified404 as favicon.ico; inline empty favicon declaration eliminates that request without suppressing page errors. Theme-swap assertion is being changed to require the actual navigation-log entry and final picker, not that a transient screen outlives software-renderer settling.
