# Ghost static review evidence

## Public candidate journey
Published candidate 9d88dc6f, 2026-12-03. All three public files returned HTTP 200 and matched local bytes. `scripts/e2e-ghost-design.mjs` passes page/SVG load, full-size board navigation, mobile fit and no failed resources/page errors. Desktop/mobile screenshots are unapproved candidates; no golden or gameplay proof.

Command (under shared browser lock):
`flock -n ../.browser.lock env AEROBEAT_QA_REPO=../aerobeat-web-assembly AEROBEAT_GHOST_REVIEW_OUT=design/ghosts/evidence node scripts/e2e-ghost-design.mjs`

## Observed drawing defect: bands missing
- Exact observed failure: desktop-candidate.png shows the outlined mannequin but no horizontal torso bands, despite the recommended appearance explicitly saying rim + bands.
- Expected: five sparse horizontal lines remain visible inside the body silhouette.
- Execution path: HTML embeds ghost-board.svg; mannequin group paints shell then band strokes clipped by bodyClip; bodyClip contains use referencing the shell group.
- Most likely cause (hypothesis): Chromium does not resolve that group reference as clipping geometry; XML validity did not prove rendering.
- Alternatives: bands too dim/thin (possible but screenshot appears entirely absent); target clipping coordinates wrong (less likely, shared user coordinates align with shell).
- Previous fixes: none. An attempted edit was refused by observation freshness and changed nothing.
- Unknown: whether replacing the group reference with its existing torso path restores the expected line pixels.
- Minimal reproduction: open public full-size SVG in Chromium and inspect mannequin torso.
- Proposed verification: render original and an in-memory clone with only clipPath geometry replaced; confirm pixels along the five bands differ while outside pixels remain stable. If confirmed, use direct existing torso path in clipPath and recheck published artwork.
- Recommended fix, conditional on that check: direct path clipping geometry, no new style/scene/feature.

Problem: static candidate bands absent.
Observed symptom: rendered torso has rim/fill but no stripe strokes.
Root cause: group-reference clipPath suspected, not yet confirmed.
Evidence: actual public desktop screenshot and SVG lines 18–23.
Failed approaches: no code fix applied; static XML checks were insufficient.
Corrective action: compare in-memory clip geometry before editing source.
Verification test: Chromium before/after rendering and targeted band pixel comparison.
Related files/components: design/ghosts/ghost-board.svg bodyClip/mannequin.
Remaining uncertainty: no actual shader or Quest cost measured.

## Diagnosis result and correction
The isolated Chromium experiment changed only bodyClip from a group reference to its existing torso path. All five expected band rows (y=388,424,462,520,576 in the full-size SVG) changed; the full image delta stayed within mannequin areas (bounds 227,387–1023,577). The actual corrected local SVG then matched that experimental image exactly (zero differing pixels). This confirms clipping geometry, not band opacity, caused the absent bands. Source now uses direct path geometry. Publisher refreshed the corrected a0994ad9 candidate. On 2026-12-03 at 16:10 ET, public SVG bytes match source and the real public browser journey passes all four checks, including direct-path clipping. Parent inspected the actual desktop screenshot and confirmed bands visible. Corrected public screenshots/results live in public-r2/. The E2E now requires a direct bodyClip path, protecting this observed defect.

Screenshots: desktop-candidate.png/mobile-candidate.png are the old public candidate; bands-corrected-local.png is the corrected local candidate. All are unapproved. No approved-golden fidelity result is claimed.
