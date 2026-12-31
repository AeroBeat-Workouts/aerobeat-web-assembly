# Match Boxing turn warnings to the punching hand

Approved Dec 31 by Derrick via bb75. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-uvfl2 (#2658).

1. Source verified. Renderer 07b9054 on 53aceab uses the current presentation at the warning, including Mixed sections. Left turns show the right hand’s color and right turns the left hand’s. Flow, direction, timing, position, other signs, final note and scoring stay unchanged. With UI fa5e2a0 and V6 reference 8a155b34a, validate-transition-sign-source, validate-gameplay-lane-frame and validate-ghost-notes passed after rebasing.
2. Candidate on 14ac93f8f changes the renderer pin and matching supplier snapshot. This supersedes 9da577182, which had a stale test expectation. Confirm actual Latest and scheduler clearance before staged Chip gameplay and fresh independent visual review.
3. Record results here and in the ticket. Request bb75 GO before publisher handoff. Verify Latest before closing. No other documentation change expected for a color correction.
