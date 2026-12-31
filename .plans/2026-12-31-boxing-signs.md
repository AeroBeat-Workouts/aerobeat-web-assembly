# Match Boxing turn warnings to the punching hand

Approved Dec 31 by Derrick via bb75. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-uvfl2. Base Latest 310dda016 and renderer 000337c. Separate from lane visibility.

1. Source verified (#2658): renderer 636f575 uses the current presentation at the warning, including Mixed sections. With pinned UI fa5e2a0 and V6 reference 8a155b34a, validate-transition-sign-source, validate-gameplay-lane-frame and validate-ghost-notes pass. Staged gameplay remains pending. Show right-hand color for left and left-hand color for right. Preserve direction, timing, placement, Flow, other signs, final note and scoring.
2. Test both directions, custom colors and mode changes. Pin the renderer if changed. Check the staged game on Chip with scheduler clearance and obtain fresh independent visual review.
3. Record results here and in the ticket. Request bb75 GO before publisher handoff. Verify Latest before closing. No other documentation change expected for a color correction.
