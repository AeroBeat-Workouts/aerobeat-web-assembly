# Start facing forward and recover from the Quest menu

In progress — aerobeat-web-assembly-zhi31, owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6. Goal cap: Maximum safe integer. Acceptance tracker: facing, recovery. No new UI or golden.

1. Reproduce the reported leftward start with a rotated IWER headset and interrupt active play with XR visibility loss. No headset operations: the registered tool lacks read-only screenshot retrieval.
2. Trace and fix the two paths, preserving intentional turns, calibration and pause controls. Add targeted regressions; c19 owns the countdown sign separately.
3. Exercise the built Guest journey and hand off to 467. Verify Latest with screenshots, timing and a fresh independent review. Check demo applicability.
4. Document affected behavior, proof and residual gaps here and in the Bead, then push and close.

References: Derrick’s December 18 playtest quoted in zhi31; verification standard November 30; release process December 1. Base menu-integration cb7c1d51.
