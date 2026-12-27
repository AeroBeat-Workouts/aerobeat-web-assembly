# Video hover wording proposal

Status: proposal ready; no product copy changed.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-yuhzf, assigned to owner.
Branch: docs/06f3-video-wording; base c480f087b.

## Request and result
Derrick asked to quote the current Video hover and propose generic wording, not subtitle-specific copy.

Current exact text: “Show lyric videos during your workout”.
Proposed text: “Show videos during your workout”.

Source checked: UI supplier 4234198de2ab141d5da2cdfae531e6f5f2d1c44c, src/screens/menu/preview.js line 41. The Game model supplies kind video, so the UI supplier owns this hover. No product copy change is authorized or made in this slice.

## Tasks
1. Quote pinned source and propose smallest generic wording: complete.
2. Fresh independent document review: complete. Reviewer f7835db1-b6b0-4cf0-b2b7-a5adf8be9eda read the actual document and pinned source extract; no actionable changes. Text-only review, no runtime claim.
3. Commit/push proposal and await Coordinator wording decision. Implementation is a separate approval step.

No build or screenshot applies to this text-only proposal. Review the actual document rather than claiming runtime validation.
