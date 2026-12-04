# Proposal: varied straight-punch heights

Status: queued draft; no implementation. Owner: C19, reporting to C4. Bead: `aerobeat-web-assembly-4x3av`, blocked by the Flow knee fix `aerobeat-web-assembly-cj4yw.8`.

## Decision and limits

Derrick kept the current row-based punch families after the comparison, relayed by C4 on Dec4 at11:17 ET. Add variation to straight-punch height, not to the straight/hook/uppercut classification. Stay within the existing low/middle/high tiers, at most ±0.40 world units (WU). Preserve comfortable upper-body reach, deterministic charts and the current scoring geometry. Do not change the current knee candidate or add settings.

## Options for review

1. **Phrase position — recommended first version.** Use existing beat/bar timing to choose a small repeating height contour over a phrase. Prefer the middle tier between deliberate low/high accents. This is cheap, reproducible and works without reliable pitch analysis; it is less closely tied to a song's melody.
2. **Musical intensity.** Select more varied tiers at stronger accents, using an existing intensity signal only if the producer already exposes one reliably. This can feel more musical, but busy sections must not become constant high reaches. Fall back to middle when the signal is absent.
3. **Pitch contour.** Follow confident rising/falling melodic phrases. This may be expressive, but mixed/percussive music makes pitch unreliable and could require work outside this small change. Use middle when confidence is insufficient; do not add a new analysis service for this version.

## Execution after review

Confirm available inputs in the owning generator, then send the short recommendation/options to C4/Derrick **before implementing**. After the design choice, write a deterministic focused regression and exercise a normal built straight-punch section. Verify varied height with unchanged punch family, tier bounds and contact geometry. Record actual comfort feedback separately. Documentation and source commit/push belong to that approved implementation slice.
