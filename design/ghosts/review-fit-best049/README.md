# Best049 — ghost alone / with reference

Four unchanged1024×1024 PNGs for Derrick's Dec5 review toggle. Each pose uses the same existing best049 capture and framing in both views. No new fitting or rendering was performed.

| Pose | Ghost only | With reference |
| --- | --- | --- |
| Flow | `flow-ghost-only.png` | `flow-with-reference.png` |
| Boxing | `boxing-ghost-only.png` | `boxing-with-reference.png` |

**What is being shown:** Ghost only is the actual white, untextured production-skin GPU fitting capture on black. With reference is the existing50/50 RGB blend of that capture and concept B. Its shaded detail, cyan contour lines and detailed anatomy are from the concept, not the runtime. These are shape-comparison images, not finished shader/particle screenshots.

Source: `../evidence/round4-parent-gpu-fit-footframe-001/iteration-049/{flow,boxing}/render.png` and `comparison/composite.png`. All four deliverables were byte-compared with those originals. Both original captures, profiles, masks, scores and every other trial remain retained.

Use a simple per-pose **Ghost only / With reference** toggle on the existing `review/ghosts-fit/` page. Keep identical image dimensions and framing when toggling. No threshold, metric, reference or runtime-default change is implied. Recorded shared IoU remains Flow0.8274067919825527 and Boxing0.8285072047872205; anatomy approval is still pending.
