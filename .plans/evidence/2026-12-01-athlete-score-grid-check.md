# Athlete score, slice 0: do all five bsgen charts of a song share one beat grid?

Bead: aerobeat-web-assembly-3r8t.1. Plan: `.plans/2026-12-01-athlete-score.md` section 3.
Date: 2026-12-01. Script: `aerobeat-bsgen-service/scripts/grid-check.js` (read-only).

## Answer

- **Tempo and offset: shared, 20/20 songs.** All five charts (Easy..ExpertPlus) exist in
  every song. Info.dat has one BPM and `_songTimeOffset` 0. No chart has `bpmEvents`
  (all 0, identical across charts). Every chart of a song sits on the same grid phase
  (bsgen snaps to the 1/48 grid shifted by a constant few ms per song, between -4.4 and +2.4 ms in this sample;
  e.g. rabbit is -0.215/48 beat = -1.55 ms). So beat N is the same millisecond in all five charts.
- **Notes, walls and arcs: 0 off-grid objects in 100 charts.** Strictly on the shared 1/48
  grid (|residual| < 1e-3 grid units).
- **Bombs: 193 off-grid bombs, in every one of the 20 songs.** They come in runs of 2-4
  bombs spaced evenly inside one beat (example, rabbit Expert: beats 395.489, 395.605,
  395.720, 395.835 — about 40 ms apart), so they are a generated bomb sweep, not a timing
  mismatch. They are still ordinary objects in time and the switch gap rule already treats
  them as notes. **Strict verdict (every object incl. bombs on the grid): NO. Verdict that
  matters for splicing (shared tempo map + offset, notes/walls/arcs on one grid): YES.**
- **The 8-bar switch rule as written in section 3 is too strict for these charts.** At a
  fixed 8-bar boundary, only 10% of adjacent switches (mean over 20 songs, 8 directed
  pairs Easy↔Normal↔Hard↔Expert↔ExpertPlus) pass "old chart no note within 250 ms after T,
  new chart no note within 250 ms before T, no wall/arc across". Sliding T to a whole beat
  within the next 8 beats raises this to 46%. Bound to all 8 pairs at once: 2% / 12%.
  The main blockers are notes on the downbeat itself: old-chart note ≤250 ms after T 50%,
  new-chart note ≤250 ms before T 61%, wall/arc across T 25%.
  A looser seam rule (spliced stream has a ≥250 ms gap at T, no wall/arc across) passes 59%
  at the fixed boundary. Slice design should expect to slide T off the exact downbeat (or
  use the looser seam rule); waiting for a fully clear 8-bar boundary will rarely happen.
- Longest wall seen: 16 beats; longest arc: 9 beats (mean longest wall per chart 4.3 beats).
  Per-difficulty NJS differs as expected (e.g. 11 / 13 / 14.5 / 15.5 / 16).

## Source and method

- All 20 songs come from S3 `aerobeat-charts-<account>/raw/*.zip` (1355 raw zips; the 20 are
  spread evenly over the sorted key list, one per BeatSaver map). No local output was needed.
- Boundaries: every 32 beats from beat 0 (shifted by the song's grid phase) inside the charted
  span. 250 ms converted to beats with the song BPM. "Slide" = T may move to T+1..T+8 beats.
- "Phase (/48)" is the most common residual of `b*48`; "off 1/48 from beat 0" counts objects
  not on the unshifted grid (all of them, because of the phase); the shared-phase columns are
  the real check.

## Command

```
cd aerobeat-bsgen-service
AWS_PROFILE=aerobeat AWS_REGION=us-east-1 node scripts/grid-check.js --count 20 > report.md
```

Exit 0. Stderr: `bucket aerobeat-charts-<account>: 1355 raw zips`, then one line per song
(`FAIL` there means the strict check, i.e. off-grid bombs).

## Script output

## Grid check: 20 songs

| Song | Source | BPM | offset | 5 diffs | bpmEvents same | phase (/48) same | off-grid notes/walls/arcs | off-grid bombs | boundaries | clear/pair | clear/pair +slide | clear all | clear all +slide | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| rabbit (beatsaver:32b18) | S3 | 173.000 | 0 | yes | yes | yes (-0.215) | 0 | 4 | 14 | 8% | 46% | 7% | 14% | shared (bombs off) |
| Lost Summer (beatsaver:27578) | S3 | 126.001 | 0 | yes | yes | yes (0.078) | 0 | 3 | 10 | 1% | 48% | 0% | 10% | shared (bombs off) |
| Don't Need You (beatsaver:31731) | S3 | 126.001 | 0 | yes | yes | yes (-0.311) | 0 | 4 | 11 | 3% | 47% | 0% | 9% | shared (bombs off) |
| Hurricane (beatsaver:55dd) | S3 | 164.999 | 0 | yes | yes | yes (0.320) | 0 | 8 | 18 | 1% | 36% | 0% | 11% | shared (bombs off) |
| song (beatsaver:5d23) | S3 | 200.000 | 0 | yes | yes | yes (0.174) | 0 | 10 | 17 | 0% | 47% | 0% | 0% | shared (bombs off) |
| song (beatsaver:12dad) | S3 | 130.997 | 0 | yes | yes | yes (0.047) | 0 | 8 | 22 | 9% | 35% | 5% | 9% | shared (bombs off) |
| luminescent (beatsaver:43a26) | S3 | 169.995 | 0 | yes | yes | yes (0.304) | 0 | 3 | 14 | 9% | 59% | 7% | 36% | shared (bombs off) |
| kradness_senbonzakura (beatsaver:1ffd) | S3 | 174.987 | 0 | yes | yes | yes (-0.177) | 0 | 8 | 14 | 25% | 47% | 0% | 7% | shared (bombs off) |
| Seven Pillars of Wisdom (beatsaver:a934) | S3 | 152.002 | 0 | yes | yes | yes (-0.114) | 0 | 6 | 14 | 53% | 82% | 14% | 50% | shared (bombs off) |
| Freedom Dive (beatsaver:1a459) | S3 | 222.220 | 0 | yes | yes | yes (0.330) | 0 | 16 | 30 | 11% | 27% | 0% | 3% | shared (bombs off) |
| Don't Start Now (beatsaver:8039) | S3 | 123.999 | 0 | yes | yes | yes (-0.046) | 0 | 8 | 11 | 5% | 42% | 0% | 18% | shared (bombs off) |
| Lindsey Stirling (beatsaver:49ae) | S3 | 145.002 | 0 | yes | yes | yes (0.148) | 0 | 28 | 21 | 7% | 59% | 5% | 10% | shared (bombs off) |
| Hadaka No Yusha (beatsaver:2afcd) | S3 | 163.008 | 0 | yes | yes | yes (0.024) | 0 | 8 | 17 | 17% | 47% | 0% | 12% | shared (bombs off) |
| UTDummy (beatsaver:14aa) | S3 | 250.001 | 0 | yes | yes | yes (-0.285) | 0 | 4 | 19 | 7% | 30% | 0% | 5% | shared (bombs off) |
| Let it Go (2021 Version) (beatsaver:27306) | S3 | 286.001 | 0 | yes | yes | yes (-0.268) | 0 | 16 | 30 | 3% | 28% | 0% | 3% | shared (bombs off) |
| song (beatsaver:8dc3) | S3 | 137.992 | 0 | yes | yes | yes (-0.218) | 0 | 19 | 17 | 3% | 51% | 0% | 12% | shared (bombs off) |
| song (beatsaver:b) | S3 | 124.999 | 0 | yes | yes | yes (-0.084) | 0 | 8 | 13 | 34% | 69% | 8% | 23% | shared (bombs off) |
| Retro Funky (Sundance Remix) (beatsaver:74bb) | S3 | 115.000 | 0 | yes | yes | yes (-0.407) | 0 | 4 | 12 | 0% | 26% | 0% | 0% | shared (bombs off) |
| MORE (beatsaver:1059c) | S3 | 141.999 | 0 | yes | yes | yes (0.175) | 0 | 12 | 15 | 1% | 54% | 0% | 13% | shared (bombs off) |
| song (beatsaver:1672d) | S3 | 185.999 | 0 | yes | yes | yes (-0.310) | 0 | 16 | 16 | 10% | 42% | 0% | 0% | shared (bombs off) |

### Summary

- Songs: 20 (20 from S3, 0 local); errors: 0.
- Same BPM, _songTimeOffset, bpmEvents and grid phase in all five charts: 20/20.
- Mean clear per adjacent switch: 10% at the boundary, 46% with slide ≤8 beats.
- Info (looser rule): spliced stream has a ≥250 ms seam gap and no wall/arc across, at the boundary: 59%.
- Mean clear for every adjacent switch at once: 2%, 12% with slide.
- Mean blockers at the boundary (per directed pair; can overlap): wall/arc across 25%, old-chart note ≤250 ms after 50%, new-chart note ≤250 ms before 61%.
- Strict verdict (every object incl. bombs on the shared 1/48 grid): NO (0/20).
- Notes/walls/arcs verdict (bombs excused): YES (20/20).
- Off-grid objects in total: 0 notes/walls/arcs, 193 bombs.
- Songs not strictly shared:
  - rabbit (beatsaver:32b18): off-grid objects: Expert 4 bombs
  - Lost Summer (beatsaver:27578): off-grid objects: ExpertPlus 3 bombs
  - Don't Need You (beatsaver:31731): off-grid objects: Easy 4 bombs
  - Hurricane (beatsaver:55dd): off-grid objects: Easy 8 bombs
  - song (beatsaver:5d23): off-grid objects: Easy 3 bombs, Normal 4 bombs, Expert 3 bombs
  - song (beatsaver:12dad): off-grid objects: Easy 4 bombs, Normal 4 bombs
  - luminescent (beatsaver:43a26): off-grid objects: Hard 3 bombs
  - kradness_senbonzakura (beatsaver:1ffd): off-grid objects: Easy 4 bombs, Normal 4 bombs
  - Seven Pillars of Wisdom (beatsaver:a934): off-grid objects: Normal 3 bombs, ExpertPlus 3 bombs
  - Freedom Dive (beatsaver:1a459): off-grid objects: Easy 4 bombs, Normal 4 bombs, ExpertPlus 8 bombs
  - Don't Start Now (beatsaver:8039): off-grid objects: Easy 8 bombs
  - Lindsey Stirling (beatsaver:49ae): off-grid objects: Easy 8 bombs, Normal 8 bombs, Hard 4 bombs, Expert 4 bombs, ExpertPlus 4 bombs
  - Hadaka No Yusha (beatsaver:2afcd): off-grid objects: Easy 4 bombs, Hard 4 bombs
  - UTDummy (beatsaver:14aa): off-grid objects: Easy 4 bombs
  - Let it Go (2021 Version) (beatsaver:27306): off-grid objects: Normal 12 bombs, ExpertPlus 4 bombs
  - song (beatsaver:8dc3): off-grid objects: Easy 15 bombs, Expert 4 bombs
  - song (beatsaver:b): off-grid objects: Easy 2 bombs, ExpertPlus 6 bombs
  - Retro Funky (Sundance Remix) (beatsaver:74bb): off-grid objects: Normal 4 bombs
  - MORE (beatsaver:1059c): off-grid objects: Easy 8 bombs, ExpertPlus 4 bombs
  - song (beatsaver:1672d): off-grid objects: Easy 8 bombs, Normal 4 bombs, Hard 4 bombs

### Per song

#### rabbit (beatsaver:32b18) — shared grid except bombs

Source: S3 raw/0022c2b20face40362ed548d5712136e0240b2bde2e4f711bfa648b665398d7b.zip. BPM 173.0000, _songTimeOffset 0, shared grid phase -0.215/48 beat (-1.55 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.142 | 0 | 299 | 71 | 2/0 | -0.215 | 372/372 | 0 | 0 | 22 | 4.00 | 4.00 |
| Normal | 13 | 1.345 | 0 | 371 | 40 | 1/0 | -0.215 | 412/412 | 0 | 0 | 0 | 2.00 | 4.50 |
| Hard | 14.5 | 0.831 | 0 | 536 | 71 | 2/0 | -0.215 | 609/609 | 0 | 0 | 2 | 1.00 | 2.00 |
| Expert | 15.5 | 0.506 | 0 | 652 | 92 | 0/0 | -0.215 | 744/744 | 4 | 4 | 11 | 1.00 | 0.00 |
| ExpertPlus | 16 | 0.305 | 0 | 796 | 89 | 0/0 | -0.215 | 885/885 | 0 | 0 | 37 | 1.00 | 0.00 |

8-bar boundaries: 14. Clear per adjacent switch (8 directed pairs, averaged): 8%; with slide ≤8 beats: 46%. Clear for every adjacent switch at once: 7%; with slide: 14%. Blocked at the boundary by: wall/arc across 11%, old-chart note ≤250 ms after 91%, new-chart note ≤250 ms before 29%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 71%.

#### Lost Summer (beatsaver:27578) — shared grid except bombs

Source: S3 raw/0d28f19a5e01852c503ff3c405904b850e368e744a3b4b44a4645763240fcffd.zip. BPM 126.0011, _songTimeOffset 0, shared grid phase 0.078/48 beat (0.77 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.81 | 0 | 230 | 83 | 0/0 | 0.078 | 313/313 | 0 | 0 | 3 | 3.00 | 0.00 |
| Normal | 13 | 0.436 | 0 | 346 | 77 | 0/0 | 0.078 | 423/423 | 0 | 0 | 0 | 8.00 | 0.00 |
| Hard | 14.5 | 0.062 | 0 | 452 | 99 | 2/0 | 0.078 | 553/553 | 0 | 0 | 3 | 4.00 | 2.50 |
| Expert | 15.5 | -0.175 | 0 | 513 | 83 | 1/0 | 0.078 | 597/597 | 0 | 0 | 2 | 3.00 | 2.00 |
| ExpertPlus | 16 | -0.321 | 0 | 594 | 124 | 0/0 | 0.078 | 717/718 | 3 | 3 | 5 | 5.00 | 0.00 |

8-bar boundaries: 10. Clear per adjacent switch (8 directed pairs, averaged): 1%; with slide ≤8 beats: 48%. Clear for every adjacent switch at once: 0%; with slide: 10%. Blocked at the boundary by: wall/arc across 38%, old-chart note ≤250 ms after 0%, new-chart note ≤250 ms before 99%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 63%.

#### Don't Need You (beatsaver:31731) — shared grid except bombs

Source: S3 raw/18926ed0f98bc768609addc7e70ab64ea2b5e82f0d393bf90596ba034cdc4932.zip. BPM 126.0013, _songTimeOffset 0, shared grid phase -0.311/48 beat (-3.09 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.81 | 0 | 294 | 107 | 7/0 | -0.311 | 408/408 | 4 | 4 | 13 | 1.00 | 2.00 |
| Normal | 13 | 0.436 | 0 | 368 | 172 | 10/0 | -0.311 | 550/550 | 0 | 0 | 0 | 1.00 | 3.00 |
| Hard | 14.5 | 0.062 | 0 | 505 | 168 | 4/0 | -0.311 | 677/677 | 0 | 0 | 0 | 1.00 | 1.00 |
| Expert | 15.5 | -0.175 | 0 | 689 | 87 | 1/0 | -0.311 | 777/777 | 0 | 0 | 0 | 0.25 | 1.00 |
| ExpertPlus | 16 | -0.321 | 0 | 808 | 102 | 0/0 | -0.311 | 910/910 | 0 | 0 | 48 | 0.04 | 0.00 |

8-bar boundaries: 11. Clear per adjacent switch (8 directed pairs, averaged): 3%; with slide ≤8 beats: 47%. Clear for every adjacent switch at once: 0%; with slide: 9%. Blocked at the boundary by: wall/arc across 18%, old-chart note ≤250 ms after 95%, new-chart note ≤250 ms before 44%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 50%.

#### Hurricane (beatsaver:55dd) — shared grid except bombs

Source: S3 raw/24344dad72ce880ec0055b95fbcd49d332fa24f424a1a8d4fe87707ed42df287.zip. BPM 164.9993, _songTimeOffset 0, shared grid phase 0.320/48 beat (2.42 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.321 | 0 | 291 | 161 | 4/0 | 0.320 | 456/456 | 8 | 8 | 456 | 2.50 | 8.50 |
| Normal | 13 | 1.19 | 0 | 444 | 433 | 16/0 | 0.320 | 893/893 | 0 | 0 | 892 | 8.00 | 4.50 |
| Hard | 14.5 | 0.7 | 0 | 683 | 59 | 25/0 | 0.320 | 767/767 | 0 | 0 | 765 | 6.73 | 5.50 |
| Expert | 15.5 | 0.39 | 0 | 859 | 160 | 30/0 | 0.320 | 1049/1049 | 0 | 0 | 1043 | 3.00 | 3.50 |
| ExpertPlus | 16 | 0.199 | 0 | 964 | 148 | 4/0 | 0.320 | 1116/1116 | 0 | 0 | 1114 | 8.00 | 4.00 |

8-bar boundaries: 18. Clear per adjacent switch (8 directed pairs, averaged): 1%; with slide ≤8 beats: 36%. Clear for every adjacent switch at once: 0%; with slide: 11%. Blocked at the boundary by: wall/arc across 46%, old-chart note ≤250 ms after 51%, new-chart note ≤250 ms before 97%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 44%.

#### song (beatsaver:5d23) — shared grid except bombs

Source: S3 raw/3103364f9153e413cb6347a3c66dc2c9a0c35a0a4804e2ceff196a2563cbdd99.zip. BPM 199.9996, _songTimeOffset 0, shared grid phase 0.174/48 beat (1.09 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.46 | 0 | 302 | 94 | 12/0 | 0.174 | 405/408 | 3 | 3 | 408 | 10.00 | 8.00 |
| Normal | 13 | -0.133 | 0 | 396 | 73 | 6/0 | 0.174 | 475/475 | 4 | 4 | 467 | 2.00 | 4.50 |
| Hard | 14.5 | -0.727 | 0 | 468 | 68 | 9/0 | 0.174 | 545/545 | 0 | 0 | 541 | 2.00 | 4.50 |
| Expert | 15.5 | 0.897 | 0 | 619 | 132 | 14/0 | 0.174 | 764/765 | 3 | 3 | 765 | 8.00 | 5.00 |
| ExpertPlus | 16 | 0.665 | 0 | 717 | 104 | 20/0 | 0.174 | 841/841 | 0 | 0 | 841 | 2.00 | 4.50 |

8-bar boundaries: 17. Clear per adjacent switch (8 directed pairs, averaged): 0%; with slide ≤8 beats: 47%. Clear for every adjacent switch at once: 0%; with slide: 0%. Blocked at the boundary by: wall/arc across 57%, old-chart note ≤250 ms after 13%, new-chart note ≤250 ms before 96%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 36%.

#### song (beatsaver:12dad) — shared grid except bombs

Source: S3 raw/3ceaff4f8c5229597d2e84e581dd20ea80a6d239944283f58f322ba9516c288b.zip. BPM 130.9974, _songTimeOffset 0, shared grid phase 0.047/48 beat (0.45 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.921 | 179 | 450 | 223 | 4/0 | 0.047 | 677/677 | 4 | 4 | 12 | 5.00 | 7.00 |
| Normal | 13 | 0.533 | 179 | 610 | 143 | 12/0 | 0.047 | 765/765 | 4 | 4 | 17 | 6.00 | 7.50 |
| Hard | 14.5 | 0.144 | 179 | 824 | 168 | 15/0 | 0.047 | 1007/1007 | 0 | 0 | 12 | 8.00 | 8.00 |
| Expert | 15.5 | -0.103 | 179 | 1058 | 246 | 3/0 | 0.047 | 1307/1307 | 0 | 0 | 23 | 16.00 | 7.00 |
| ExpertPlus | 16 | -0.254 | 179 | 1164 | 235 | 12/0 | 0.047 | 1411/1411 | 0 | 0 | 19 | 4.00 | 7.00 |

8-bar boundaries: 22. Clear per adjacent switch (8 directed pairs, averaged): 9%; with slide ≤8 beats: 35%. Clear for every adjacent switch at once: 5%; with slide: 9%. Blocked at the boundary by: wall/arc across 40%, old-chart note ≤250 ms after 27%, new-chart note ≤250 ms before 59%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 58%.

#### luminescent (beatsaver:43a26) — shared grid except bombs

Source: S3 raw/4ce54d093b6e6dadbc4004f702edf182c868544d4ffecf97b909442df4ce7c59.zip. BPM 169.9954, _songTimeOffset 0, shared grid phase 0.304/48 beat (2.24 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.209 | 0 | 235 | 179 | 1/0 | 0.304 | 415/415 | 0 | 0 | 415 | 8.00 | 4.00 |
| Normal | 13 | 1.287 | 0 | 289 | 123 | 5/0 | 0.304 | 417/417 | 0 | 0 | 417 | 8.00 | 2.00 |
| Hard | 14.5 | 0.782 | 0 | 372 | 181 | 2/0 | 0.304 | 555/555 | 3 | 3 | 555 | 3.00 | 1.50 |
| Expert | 15.5 | 0.462 | 0 | 530 | 145 | 2/0 | 0.304 | 677/677 | 0 | 0 | 677 | 8.00 | 2.50 |
| ExpertPlus | 16 | 0.265 | 0 | 674 | 193 | 7/0 | 0.304 | 874/874 | 0 | 0 | 874 | 8.00 | 3.50 |

8-bar boundaries: 14. Clear per adjacent switch (8 directed pairs, averaged): 9%; with slide ≤8 beats: 59%. Clear for every adjacent switch at once: 7%; with slide: 36%. Blocked at the boundary by: wall/arc across 39%, old-chart note ≤250 ms after 17%, new-chart note ≤250 ms before 80%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 49%.

#### kradness_senbonzakura (beatsaver:1ffd) — shared grid except bombs

Source: S3 raw/5abb84715c8949505989c374d9e4447ebed46246c7de20627c3f59fa5c70b92e.zip. BPM 174.9875, _songTimeOffset 0, shared grid phase -0.177/48 beat (-1.26 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.098 | 0 | 307 | 122 | 6/0 | -0.177 | 435/435 | 4 | 4 | 435 | 1.50 | 3.50 |
| Normal | 13 | -0.617 | 0 | 338 | 59 | 5/0 | -0.177 | 402/402 | 4 | 4 | 402 | 1.00 | 2.00 |
| Hard | 14.5 | 0.864 | 0 | 512 | 143 | 5/0 | -0.177 | 660/660 | 0 | 0 | 660 | 2.00 | 2.00 |
| Expert | 15.5 | 0.534 | 0 | 634 | 87 | 4/0 | -0.177 | 725/725 | 0 | 0 | 725 | 1.00 | 2.00 |
| ExpertPlus | 16 | 0.332 | 0 | 750 | 110 | 1/0 | -0.177 | 861/861 | 0 | 0 | 858 | 3.00 | 1.50 |

8-bar boundaries: 14. Clear per adjacent switch (8 directed pairs, averaged): 25%; with slide ≤8 beats: 47%. Clear for every adjacent switch at once: 0%; with slide: 7%. Blocked at the boundary by: wall/arc across 32%, old-chart note ≤250 ms after 25%, new-chart note ≤250 ms before 42%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 62%.

#### Seven Pillars of Wisdom (beatsaver:a934) — shared grid except bombs

Source: S3 raw/690b3859c803725035c8e2e9e4d69be72e1962ed13591a23685e58b4c4ac96c7.zip. BPM 152.0021, _songTimeOffset 0, shared grid phase -0.114/48 beat (-0.94 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.61 | 0 | 294 | 121 | 0/0 | -0.114 | 415/415 | 0 | 0 | 415 | 8.00 | 0.00 |
| Normal | 13 | 0.939 | 0 | 402 | 207 | 5/0 | -0.114 | 611/614 | 3 | 3 | 614 | 6.00 | 4.00 |
| Hard | 14.5 | 0.488 | 0 | 587 | 170 | 2/0 | -0.114 | 759/759 | 0 | 0 | 755 | 1.00 | 3.00 |
| Expert | 15.5 | 0.201 | 0 | 726 | 187 | 17/0 | -0.114 | 930/930 | 0 | 0 | 926 | 1.00 | 4.00 |
| ExpertPlus | 16 | 0.025 | 0 | 852 | 171 | 8/0 | -0.114 | 1031/1031 | 3 | 3 | 1027 | 5.00 | 2.50 |

8-bar boundaries: 14. Clear per adjacent switch (8 directed pairs, averaged): 53%; with slide ≤8 beats: 82%. Clear for every adjacent switch at once: 14%; with slide: 50%. Blocked at the boundary by: wall/arc across 7%, old-chart note ≤250 ms after 15%, new-chart note ≤250 ms before 38%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 85%.

#### Freedom Dive (beatsaver:1a459) — shared grid except bombs

Source: S3 raw/73f8d4ce621269bb974b19e1c4b3eb3677484f6c9a95fd1a22646529cec50b3e.zip. BPM 222.2205, _songTimeOffset 0, shared grid phase 0.330/48 beat (1.86 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.956 | 0 | 375 | 306 | 6/0 | 0.330 | 687/687 | 4 | 4 | 4 | 8.00 | 8.00 |
| Normal | 13 | 0.296 | 0 | 557 | 125 | 8/0 | 0.330 | 690/690 | 4 | 4 | 12 | 8.00 | 8.00 |
| Hard | 14.5 | -0.363 | 0 | 1132 | 190 | 5/0 | 0.330 | 1327/1327 | 0 | 0 | 25 | 8.00 | 3.00 |
| Expert | 15.5 | -0.782 | 0 | 1338 | 90 | 1/0 | 0.330 | 1429/1429 | 0 | 0 | 12 | 8.00 | 3.00 |
| ExpertPlus | 16 | -1.039 | 0 | 1579 | 178 | 3/0 | 0.330 | 1760/1760 | 8 | 8 | 20 | 8.00 | 8.00 |

8-bar boundaries: 30. Clear per adjacent switch (8 directed pairs, averaged): 11%; with slide ≤8 beats: 27%. Clear for every adjacent switch at once: 0%; with slide: 3%. Blocked at the boundary by: wall/arc across 17%, old-chart note ≤250 ms after 73%, new-chart note ≤250 ms before 57%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 54%.

#### Don't Start Now (beatsaver:8039) — shared grid except bombs

Source: S3 raw/80b023cf0529e3d499044bf9759713cc5b8be50634e4118899e383edf54825cd.zip. BPM 123.9994, _songTimeOffset 0, shared grid phase -0.046/48 beat (-0.46 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.765 | 0 | 274 | 87 | 0/0 | -0.046 | 361/361 | 8 | 8 | 12 | 1.33 | 0.00 |
| Normal | 13 | 0.397 | 0 | 380 | 98 | 7/0 | -0.046 | 485/485 | 0 | 0 | 0 | 2.00 | 2.00 |
| Hard | 14.5 | 0.029 | 0 | 457 | 193 | 10/0 | -0.046 | 660/660 | 0 | 0 | 27 | 4.00 | 2.00 |
| Expert | 15.5 | -0.204 | 0 | 671 | 65 | 0/0 | -0.046 | 736/736 | 0 | 0 | 36 | 0.04 | 0.00 |
| ExpertPlus | 16 | -0.348 | 0 | 738 | 86 | 0/0 | -0.046 | 824/824 | 0 | 0 | 38 | 1.00 | 0.00 |

8-bar boundaries: 11. Clear per adjacent switch (8 directed pairs, averaged): 5%; with slide ≤8 beats: 42%. Clear for every adjacent switch at once: 0%; with slide: 18%. Blocked at the boundary by: wall/arc across 5%, old-chart note ≤250 ms after 85%, new-chart note ≤250 ms before 27%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 76%.

#### Lindsey Stirling (beatsaver:49ae) — shared grid except bombs

Source: S3 raw/9081d0ab8c40771832c8864c0f5465f1266b926c32d946b0c4f5b3a6d51790f4.zip. BPM 145.0018, _songTimeOffset 0, shared grid phase 0.148/48 beat (1.28 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 1.234 | 0 | 320 | 660 | 9/0 | 0.148 | 985/989 | 8 | 8 | 989 | 16.00 | 6.00 |
| Normal | 13 | 0.803 | 0 | 631 | 129 | 11/0 | 0.148 | 771/771 | 8 | 8 | 760 | 4.00 | 4.50 |
| Hard | 14.5 | 0.373 | 0 | 830 | 199 | 18/0 | 0.148 | 1047/1047 | 4 | 4 | 1032 | 2.50 | 2.50 |
| Expert | 15.5 | 0.1 | 0 | 1072 | 148 | 23/0 | 0.148 | 1243/1243 | 4 | 4 | 1188 | 4.00 | 2.50 |
| ExpertPlus | 16 | -0.068 | 0 | 1265 | 154 | 11/0 | 0.148 | 1430/1430 | 4 | 4 | 1412 | 16.00 | 2.50 |

8-bar boundaries: 21. Clear per adjacent switch (8 directed pairs, averaged): 7%; with slide ≤8 beats: 59%. Clear for every adjacent switch at once: 5%; with slide: 10%. Blocked at the boundary by: wall/arc across 23%, old-chart note ≤250 ms after 61%, new-chart note ≤250 ms before 56%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 55%.

#### Hadaka No Yusha (beatsaver:2afcd) — shared grid except bombs

Source: S3 raw/9be990e2747d905fdf151b98470fb0e4b085aca6c9925eb51684bb07d3940214.zip. BPM 163.0080, _songTimeOffset 0, shared grid phase 0.024/48 beat (0.18 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | -0.365 | 0 | 327 | 111 | 9/0 | 0.024 | 447/447 | 4 | 4 | 12 | 5.00 | 9.00 |
| Normal | 13 | 1.151 | 0 | 448 | 109 | 8/0 | 0.024 | 565/565 | 0 | 0 | 19 | 6.00 | 4.50 |
| Hard | 14.5 | 0.668 | 0 | 595 | 127 | 6/0 | 0.024 | 728/728 | 4 | 4 | 4 | 5.00 | 8.00 |
| Expert | 15.5 | 0.361 | 0 | 767 | 65 | 6/0 | 0.024 | 838/838 | 0 | 0 | 9 | 1.00 | 3.00 |
| ExpertPlus | 16 | 0.172 | 0 | 980 | 93 | 4/0 | 0.024 | 1077/1077 | 0 | 0 | 4 | 0.04 | 2.00 |

8-bar boundaries: 17. Clear per adjacent switch (8 directed pairs, averaged): 17%; with slide ≤8 beats: 47%. Clear for every adjacent switch at once: 0%; with slide: 12%. Blocked at the boundary by: wall/arc across 24%, old-chart note ≤250 ms after 69%, new-chart note ≤250 ms before 22%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 61%.

#### UTDummy (beatsaver:14aa) — shared grid except bombs

Source: S3 raw/a7444485b301054172e7912b6bcc7e2bd8c1b8278b7146cc94f14344b9ebd43a.zip. BPM 250.0010, _songTimeOffset 0, shared grid phase -0.285/48 beat (-1.42 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 1.575 | 0 | 219 | 84 | 0/0 | -0.285 | 299/303 | 4 | 4 | 240 | 2.00 | 0.00 |
| Normal | 13 | 0.833 | 0 | 385 | 117 | 0/0 | -0.285 | 502/502 | 0 | 0 | 352 | 0.25 | 0.00 |
| Hard | 14.5 | 0.092 | 0 | 627 | 109 | 2/0 | -0.285 | 738/738 | 0 | 0 | 471 | 0.67 | 4.25 |
| Expert | 15.5 | -0.379 | 0 | 731 | 43 | 11/0 | -0.285 | 785/785 | 0 | 0 | 513 | 2.00 | 3.33 |
| ExpertPlus | 16 | -0.669 | 0 | 744 | 157 | 4/0 | -0.285 | 905/905 | 0 | 0 | 626 | 1.00 | 4.33 |

8-bar boundaries: 19. Clear per adjacent switch (8 directed pairs, averaged): 7%; with slide ≤8 beats: 30%. Clear for every adjacent switch at once: 0%; with slide: 5%. Blocked at the boundary by: wall/arc across 8%, old-chart note ≤250 ms after 92%, new-chart note ≤250 ms before 45%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 60%.

#### Let it Go (2021 Version) (beatsaver:27306) — shared grid except bombs

Source: S3 raw/b64af8cf65576a96870b7f920a77883a11b5d91e7d57baf16c7e3f2e28b95717.zip. BPM 286.0014, _songTimeOffset 0, shared grid phase -0.268/48 beat (-1.17 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 2.378 | 0 | 382 | 115 | 4/0 | -0.268 | 501/501 | 0 | 0 | 501 | 8.00 | 7.50 |
| Normal | 13 | 1.529 | 0 | 519 | 130 | 13/0 | -0.268 | 654/662 | 12 | 12 | 660 | 12.00 | 8.00 |
| Hard | 14.5 | 0.681 | 0 | 620 | 135 | 12/0 | -0.268 | 767/767 | 0 | 0 | 765 | 16.00 | 6.00 |
| Expert | 15.5 | 0.142 | 0 | 837 | 198 | 2/0 | -0.268 | 1037/1037 | 0 | 0 | 1001 | 6.00 | 3.50 |
| ExpertPlus | 16 | -0.189 | 0 | 1062 | 105 | 13/0 | -0.268 | 1180/1180 | 4 | 4 | 1157 | 6.00 | 4.00 |

8-bar boundaries: 30. Clear per adjacent switch (8 directed pairs, averaged): 3%; with slide ≤8 beats: 28%. Clear for every adjacent switch at once: 0%; with slide: 3%. Blocked at the boundary by: wall/arc across 43%, old-chart note ≤250 ms after 28%, new-chart note ≤250 ms before 85%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 50%.

#### song (beatsaver:8dc3) — shared grid except bombs

Source: S3 raw/c336eaeeaf8d560e2194f5a1b12fc49f340436c17cd03a534ee84ef3bfb68b97.zip. BPM 137.9920, _songTimeOffset 0, shared grid phase -0.218/48 beat (-1.97 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 1.077 | 0 | 383 | 154 | 8/0 | -0.218 | 544/545 | 15 | 15 | 541 | 6.00 | 7.00 |
| Normal | 13 | 0.668 | 0 | 558 | 243 | 0/0 | -0.218 | 801/801 | 0 | 0 | 801 | 3.00 | 0.00 |
| Hard | 14.5 | 0.258 | 0 | 726 | 119 | 7/0 | -0.218 | 852/852 | 0 | 0 | 852 | 6.00 | 6.00 |
| Expert | 15.5 | -0.001 | 0 | 920 | 156 | 6/0 | -0.218 | 1082/1082 | 4 | 4 | 1081 | 6.00 | 2.50 |
| ExpertPlus | 16 | -0.161 | 0 | 1000 | 126 | 1/0 | -0.218 | 1127/1127 | 0 | 0 | 1126 | 3.00 | 1.00 |

8-bar boundaries: 17. Clear per adjacent switch (8 directed pairs, averaged): 3%; with slide ≤8 beats: 51%. Clear for every adjacent switch at once: 0%; with slide: 12%. Blocked at the boundary by: wall/arc across 15%, old-chart note ≤250 ms after 71%, new-chart note ≤250 ms before 51%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 60%.

#### song (beatsaver:b) — shared grid except bombs

Source: S3 raw/d1cd79b22e7d4d29da789ea583554a46dca4a7b1e2f16550961127e754c2e937.zip. BPM 124.9993, _songTimeOffset 0, shared grid phase -0.084/48 beat (-0.84 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.787 | 0 | 275 | 228 | 10/0 | -0.084 | 511/513 | 2 | 2 | 63 | 1.00 | 6.00 |
| Normal | 13 | 0.417 | 0 | 469 | 102 | 11/0 | -0.084 | 582/582 | 0 | 0 | 151 | 7.10 | 4.00 |
| Hard | 14.5 | 0.046 | 0 | 527 | 160 | 12/0 | -0.084 | 699/699 | 0 | 0 | 149 | 6.00 | 4.00 |
| Expert | 15.5 | -0.19 | 0 | 686 | 103 | 7/0 | -0.084 | 796/796 | 0 | 0 | 246 | 1.00 | 2.33 |
| ExpertPlus | 16 | -0.334 | 0 | 882 | 78 | 27/0 | -0.084 | 981/987 | 6 | 6 | 313 | 0.04 | 3.33 |

8-bar boundaries: 13. Clear per adjacent switch (8 directed pairs, averaged): 34%; with slide ≤8 beats: 69%. Clear for every adjacent switch at once: 8%; with slide: 23%. Blocked at the boundary by: wall/arc across 17%, old-chart note ≤250 ms after 9%, new-chart note ≤250 ms before 63%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 81%.

#### Retro Funky (Sundance Remix) (beatsaver:74bb) — shared grid except bombs

Source: S3 raw/dd0c8133335114cc31093c77cf8d26f54cfdc20e5bf12f01ee314663b2db8738.zip. BPM 115.0004, _songTimeOffset 0, shared grid phase -0.407/48 beat (-4.42 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.565 | 0 | 318 | 120 | 10/0 | -0.407 | 448/448 | 0 | 0 | 5 | 3.00 | 4.00 |
| Normal | 13 | 0.223 | 0 | 458 | 161 | 5/0 | -0.407 | 624/624 | 4 | 4 | 8 | 2.50 | 3.00 |
| Hard | 14.5 | -0.118 | 0 | 585 | 81 | 11/0 | -0.407 | 677/677 | 0 | 0 | 1 | 4.00 | 4.00 |
| Expert | 15.5 | -0.334 | 0 | 805 | 127 | 8/0 | -0.407 | 940/940 | 0 | 0 | 9 | 2.00 | 3.00 |
| ExpertPlus | 16 | -0.468 | 0 | 919 | 140 | 25/0 | -0.407 | 1084/1084 | 0 | 0 | 116 | 0.04 | 1.50 |

8-bar boundaries: 12. Clear per adjacent switch (8 directed pairs, averaged): 0%; with slide ≤8 beats: 26%. Clear for every adjacent switch at once: 0%; with slide: 0%. Blocked at the boundary by: wall/arc across 29%, old-chart note ≤250 ms after 66%, new-chart note ≤250 ms before 83%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 71%.

#### MORE (beatsaver:1059c) — shared grid except bombs

Source: S3 raw/e7cef0339d2cba78ec72bc1e6f36cf53e19f95a113ba0cb977ac7dba0a6e3572.zip. BPM 141.9989, _songTimeOffset 0, shared grid phase 0.175/48 beat (1.54 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 1.167 | 0 | 332 | 164 | 16/0 | 0.175 | 512/512 | 8 | 8 | 8 | 1.00 | 5.00 |
| Normal | 13 | 0.745 | 0 | 469 | 124 | 7/0 | 0.175 | 600/600 | 0 | 0 | 4 | 6.00 | 4.00 |
| Hard | 14.5 | 0.324 | 0 | 632 | 39 | 23/0 | 0.175 | 694/694 | 0 | 0 | 0 | 8.00 | 4.00 |
| Expert | 15.5 | 0.057 | 0 | 778 | 80 | 8/0 | 0.175 | 866/866 | 0 | 0 | 71 | 4.00 | 5.50 |
| ExpertPlus | 16 | -0.108 | 0 | 985 | 68 | 15/0 | 0.175 | 1068/1068 | 4 | 4 | 95 | 4.00 | 4.00 |

8-bar boundaries: 15. Clear per adjacent switch (8 directed pairs, averaged): 1%; with slide ≤8 beats: 54%. Clear for every adjacent switch at once: 0%; with slide: 13%. Blocked at the boundary by: wall/arc across 23%, old-chart note ≤250 ms after 48%, new-chart note ≤250 ms before 82%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 48%.

#### song (beatsaver:1672d) — shared grid except bombs

Source: S3 raw/f5c6a7e32e2b6f30ee2cc990b792ee40c171c0b36e07c47aef11dd82dd8910b2.zip. BPM 185.9990, _songTimeOffset 0, shared grid phase -0.310/48 beat (-2.08 ms). Difficulties missing: none. bpmEvents identical: yes; grid phase identical: yes.

| Diff | NJS | NJS offset | bpmEvents | notes+bombs | walls | arcs/chains | phase (/48) | off 1/48 from beat 0 | off 1/48 (shared phase) | of which bombs | off 1/16 (shared phase) | longest wall (beats) | longest arc (beats) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Easy | 11 | 0.148 | 0 | 281 | 57 | 4/0 | -0.310 | 342/342 | 8 | 8 | 16 | 1.00 | 4.50 |
| Normal | 13 | -0.404 | 0 | 384 | 110 | 0/0 | -0.310 | 494/494 | 4 | 4 | 8 | 2.00 | 0.00 |
| Hard | 14.5 | 1.044 | 0 | 587 | 118 | 0/0 | -0.310 | 705/705 | 4 | 4 | 4 | 1.00 | 0.00 |
| Expert | 15.5 | 0.694 | 0 | 796 | 74 | 0/0 | -0.310 | 870/870 | 0 | 0 | 0 | 0.50 | 0.00 |
| ExpertPlus | 16 | 0.478 | 0 | 966 | 102 | 17/0 | -0.310 | 1085/1085 | 0 | 0 | 0 | 0.04 | 2.00 |

8-bar boundaries: 16. Clear per adjacent switch (8 directed pairs, averaged): 10%; with slide ≤8 beats: 42%. Clear for every adjacent switch at once: 0%; with slide: 0%. Blocked at the boundary by: wall/arc across 19%, old-chart note ≤250 ms after 59%, new-chart note ≤250 ms before 69%. Info: seam gap ≥250 ms in the spliced stream at the boundary: 54%.


## Follow-up: looser seam rule with slide (rerun, script 54cca75)

Rule: spliced stream = old-chart notes+bombs with time < T plus new-chart notes+bombs with
time >= T; pass when the gap across T is >= 250 ms and no wall/arc/chain of either chart
crosses T. T may slide to boundary + k, k = 0..8 beats (whole beats) or k = 0, 0.5, ..., 8
(half beats). All 8 directed adjacent pairs.

**Result (mean of 20 songs): whole-beat slide 93% per pair, 79% of boundaries where all 8
pairs pass; half-beat slide 95% per pair, 84% all 8.** At the exact boundary: 59% per pair.
Worst song (5d23, 200 BPM): whole 83% / 41% all 8; half 87% / 53%. Four songs pass 100%.

Command (exit 0, same 20 S3 songs):
`AWS_PROFILE=aerobeat AWS_REGION=us-east-1 node scripts/grid-check.js --count 20`

### Summary

- Songs: 20 (20 from S3, 0 local); errors: 0.
- Same BPM, _songTimeOffset, bpmEvents and grid phase in all five charts: 20/20.
- Mean clear per adjacent switch: 10% at the boundary, 46% with slide ≤8 beats.
- Info (looser rule): spliced stream has a ≥250 ms seam gap and no wall/arc across, at the boundary: 59%.
- Seam rule with T sliding to a whole beat in [boundary, boundary+8]: 93% per pair, 79% for all 8 pairs at once.
- Seam rule with T sliding to a half beat in [boundary, boundary+8]: 95% per pair, 84% for all 8 pairs at once.
- Mean clear for every adjacent switch at once: 2%, 12% with slide.
- Mean blockers at the boundary (per directed pair; can overlap): wall/arc across 25%, old-chart note ≤250 ms after 50%, new-chart note ≤250 ms before 61%.
- Strict verdict (every object incl. bombs on the shared 1/48 grid): NO (0/20).
- Notes/walls/arcs verdict (bombs excused): YES (20/20).
- Off-grid objects in total: 0 notes/walls/arcs, 193 bombs.
- Songs not strictly shared:
  - rabbit (beatsaver:32b18): off-grid objects: Expert 4 bombs
  - Lost Summer (beatsaver:27578): off-grid objects: ExpertPlus 3 bombs
  - Don't Need You (beatsaver:31731): off-grid objects: Easy 4 bombs
  - Hurricane (beatsaver:55dd): off-grid objects: Easy 8 bombs
  - song (beatsaver:5d23): off-grid objects: Easy 3 bombs, Normal 4 bombs, Expert 3 bombs
  - song (beatsaver:12dad): off-grid objects: Easy 4 bombs, Normal 4 bombs
  - luminescent (beatsaver:43a26): off-grid objects: Hard 3 bombs
  - kradness_senbonzakura (beatsaver:1ffd): off-grid objects: Easy 4 bombs, Normal 4 bombs
  - Seven Pillars of Wisdom (beatsaver:a934): off-grid objects: Normal 3 bombs, ExpertPlus 3 bombs
  - Freedom Dive (beatsaver:1a459): off-grid objects: Easy 4 bombs, Normal 4 bombs, ExpertPlus 8 bombs
  - Don't Start Now (beatsaver:8039): off-grid objects: Easy 8 bombs
  - Lindsey Stirling (beatsaver:49ae): off-grid objects: Easy 8 bombs, Normal 8 bombs, Hard 4 bombs, Expert 4 bombs, ExpertPlus 4 bombs
  - Hadaka No Yusha (beatsaver:2afcd): off-grid objects: Easy 4 bombs, Hard 4 bombs
  - UTDummy (beatsaver:14aa): off-grid objects: Easy 4 bombs
  - Let it Go (2021 Version) (beatsaver:27306): off-grid objects: Normal 12 bombs, ExpertPlus 4 bombs
  - song (beatsaver:8dc3): off-grid objects: Easy 15 bombs, Expert 4 bombs
  - song (beatsaver:b): off-grid objects: Easy 2 bombs, ExpertPlus 6 bombs
  - Retro Funky (Sundance Remix) (beatsaver:74bb): off-grid objects: Normal 4 bombs
  - MORE (beatsaver:1059c): off-grid objects: Easy 8 bombs, ExpertPlus 4 bombs
  - song (beatsaver:1672d): off-grid objects: Easy 8 bombs, Normal 4 bombs, Hard 4 bombs

### Seam rule (looser)

Spliced stream = old-chart notes+bombs with time < T plus new-chart notes+bombs with time >= T. Pass when the gap across T is >= 250 ms and no wall/arc/chain of either chart crosses T. T starts at each 8-bar boundary and may slide up to 8 beats later. Per pair = mean over boundaries x 8 directed adjacent pairs; all = boundaries where all 8 pairs pass (each pair may pick its own T).

| Song | boundaries | at boundary /pair | whole-beat slide /pair | whole-beat slide all 8 | half-beat slide /pair | half-beat slide all 8 |
|---|---|---|---|---|---|---|
| rabbit (beatsaver:32b18) | 14 | 71% | 100% | 100% | 100% | 100% |
| Lost Summer (beatsaver:27578) | 10 | 63% | 88% | 70% | 93% | 80% |
| Don't Need You (beatsaver:31731) | 11 | 50% | 98% | 91% | 98% | 91% |
| Hurricane (beatsaver:55dd) | 18 | 44% | 79% | 61% | 83% | 61% |
| song (beatsaver:5d23) | 17 | 36% | 83% | 41% | 87% | 53% |
| song (beatsaver:12dad) | 22 | 58% | 99% | 95% | 99% | 95% |
| luminescent (beatsaver:43a26) | 14 | 49% | 90% | 64% | 96% | 86% |
| kradness_senbonzakura (beatsaver:1ffd) | 14 | 62% | 88% | 64% | 98% | 93% |
| Seven Pillars of Wisdom (beatsaver:a934) | 14 | 85% | 96% | 86% | 96% | 86% |
| Freedom Dive (beatsaver:1a459) | 30 | 54% | 85% | 60% | 87% | 67% |
| Don't Start Now (beatsaver:8039) | 11 | 76% | 100% | 100% | 100% | 100% |
| Lindsey Stirling (beatsaver:49ae) | 21 | 55% | 91% | 67% | 92% | 67% |
| Hadaka No Yusha (beatsaver:2afcd) | 17 | 61% | 93% | 82% | 95% | 88% |
| UTDummy (beatsaver:14aa) | 19 | 60% | 89% | 68% | 89% | 68% |
| Let it Go (2021 Version) (beatsaver:27306) | 30 | 50% | 90% | 77% | 92% | 77% |
| song (beatsaver:8dc3) | 17 | 60% | 99% | 94% | 99% | 94% |
| song (beatsaver:b) | 13 | 81% | 90% | 77% | 96% | 92% |
| Retro Funky (Sundance Remix) (beatsaver:74bb) | 12 | 71% | 100% | 100% | 100% | 100% |
| MORE (beatsaver:1059c) | 15 | 48% | 98% | 87% | 98% | 93% |
| song (beatsaver:1672d) | 16 | 54% | 97% | 94% | 97% | 94% |
| **Mean** | 16.8 | 59% | 93% | 79% | 95% | 84% |

