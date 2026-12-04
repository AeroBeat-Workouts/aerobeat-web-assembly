# Proposal: varied straight-punch heights

Status: **READY FOR CHOICE — source inputs confirmed; human choice pending, no implementation.** Owner: C19, reporting to C4. Bead: `aerobeat-web-assembly-4x3av`; original Flow dependency `aerobeat-web-assembly-cj4yw.8` is closed.

## Decision and limits

Derrick's Dec4 choice keeps row-based straight/hook/uppercut families. Propose straight-height variation only, within existing low/middle/high tiers and ±0.40 world units (WU). No implementation before design choice.

## Confirmed source inputs

Inspected local content HEAD `471902d3511058cf6669f3575ffab976c6fc74ef` and authoring HEAD `d5007521baed89561695f39f349fd82b746b4224` on December4. Content's README identifies authoring as the converter owner; followed that boundary only.

- `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content/src/package-content.js` lines220–240: runtime composition copies existing beats and applies modifiers; it does not derive musical features.
- `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content-authoring/src/converter.js` lines49–55,218–239,703–704: available inputs include positive song BPM, chronological source-note beat starts, cells, hands and directions; beat-to-ms uses that BPM. A fixed beat grid is available, not detected bars, meter or musical phrases.
- Same converter lines327–334,598,686–688: row selects punch family; balanced-row selection exists, but `spatialTarget` currently fixes straights to row0. A proposal must change straight placement deliberately, not assume balanced rows already vary its final target. Keep family classification separate.
- `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-content-authoring/src/worker-protocol.js` lines111–126: conversion boundary exposes timing/source metadata and audio path/hash, not measured loudness/onset strength, melodic pitch or confidence. Chart density/positions are not musical intensity. Those signals are unavailable on this inspected path.

## Three options

1. **Beat-grid phrase proxy — recommend.** Deterministic accents using existing beat starts/BPM; cheap, reproducible, but not true phrase detection. Do not claim 4/4 meter was supplied.
2. **Musical intensity.** Stronger audio accents could select occasional high/low tiers, but no actual intensity input is exposed here. Middle fallback; defer rather than substitute note density or introduce audio analysis.
3. **Pitch contour.** Confident melodic rises/falls could select tiers, but neither pitch nor confidence is exposed. Middle fallback; defer without a new analysis service.

## Recommended rule and comfort

Use middle by default. In each fixed32-beat block anchored to source beat0, nominate the first straight within beats8–9 for high, and24–25 for low; all others stay middle. Missed windows are skipped, never queued. This is a proposed sparse beat-grid pattern, not detected song structure.

Example at120BPM: eligible straights at beats0,8,16,24,32 become middle/high/middle/low/middle, repeating identically on reimport. Never change family, hand, lateral position or timing to fit the pattern.

Allow accents only when adjacent same-hand heights are at most one tier apart and existing speed, spacing and reach checks permit the transition. Otherwise use middle; no direct low↔high jumps. Keep calibrated reach and ±0.40WU limits: approved constraints, not measured comfort. Preserve Seated, One-handed, speed, obstacle/spacing checks and scoring/contact algorithms; visible/judged placement must agree. Missing timing means no added variation, never bypass invalid-input rejection.

## Next decision

C4/Derrick: choose the sparse beat-grid rule or defer for a genuinely available musical signal. No settings, schema, runtime, artwork or product edits now. After approval, the generator owner implements with deterministic regressions and a normal built straight section; human comfort remains a separate actual check.
