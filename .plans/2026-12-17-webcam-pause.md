# Keep webcam Pause stationary

In progress. Owner session-c99ab301-b2fd-439d-a9ca-7dc301f546f6, aerobeat-web-assembly-ep1zs. Coordinator bb75 assigned a local candidate on pause-flow-dec17 only. Latest frozen.

1. Checkpoint the ticket and plan. Reference: Derrick at 7:54 PM ET: “In webcam, the pause button during gameplay still follows your head when it shouldn't.”
2. Trace the Playing layout, test changing head position and correct only the webcam anchor. Preserve T-pose, pointer input and XR. Document the rule in owning source.
3. Check the real Guest build using recorded camera movement on Spark-D under the shared lock. Compare screen positions and captures. This is a behavior check, not a mockup revision.
4. Get fresh review, record results, push and hand off to bb75. Prior pause-flow evidence remains specific to its archived build.
