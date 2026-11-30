# Map format audit: is the stored BeatSaver backfill safe for webcam and VR?

Date: 2026-11-30. Research only; no code was changed. Repo root: `~/.dsh/projects/aerobeat/`.
Asked by the AeroBeat Coordinator before Derrick approves the large BeatSaver backfill.

## Verdict

**Go, after three cheap fixes. The expensive part of the backfill is already mode-neutral.**

- **What costs GPU time is stored in Beat Saber's own format, not webcam form.** For every song the service keeps bsgen's full generated map, minus the song, as `raw/<intermediateKey>.zip`. That includes the 3D note layout, cut directions, angle offsets, bombs, walls and arcs. Nothing is filtered before it is stored.
- **All webcam assumptions sit in the cheap step.** AeroBeat's converter turns the raw map into Flow and Boxing charts in about 2 seconds of CPU time. The service already stores those charts separately (`converted/<chartKey>.json.gz`) and can rebuild them from `raw/` without the GPU or the audio (`reconvert()`).
- **So this is already the design you wanted:** a mode-neutral source plus cached, derived variants. A VR variant later is a CPU re-conversion, not a GPU regeneration.
- **The catch: the converter's version is hard-coded.** Today a converter change does not change the cache key, so stored charts would never be rebuilt, and nothing records which rules made them. Fix that before the backfill, or the backfilled library cannot be cleanly re-derived.
- **The only choices that need the GPU again if changed later are the bsgen generation settings:** the star ladder (2–6 stars today), seed, and whether chains are generated (off today). Settle them now.

### Must fix before the backfill (all cheap, under a day together)

1. **Make the converter version real.** Derive `CONVERTER_VERSION` from the converter code (git commit or a hash of `aerobeat-web-content-authoring/src`) instead of the fixed `web-content-authoring@0.1.0`. Also stamp that version into each package's `source` block. *Why:* without it, converter fixes never reach stored charts, and no one can tell which rules made a package.
2. **Use one converter identity everywhere.** `precompute.js` uses `"1.0.0"` while production uses `web-content-authoring@0.1.0`, so precomputed charts would miss the production cache. The backfill driver must use the production identity.
3. **Write the full recipe on the catalog row.** Seed, weights hash and format exist today only on queue items. The catalog row keeps just a fingerprint hash. A durable library should record what made each entry on the entry itself.

### A decision for Derrick before the backfill (GPU cost if changed later)

4. **The bsgen generation settings.** The star ladder 2, 3, 4, 5, 6 was picked for the first test run, not tuned for webcam or VR (bsgen Lead). Chains are off (bsgen makes them only when asked), and arcs appear only when the model chooses them. Changing any of these later means regenerating on the GPU, because they are part of the generation key. **Recommendation:** keep 2–6 stars and the defaults. They suit a fitness game in both modes, and Beat Saber's own maps rarely use chains. Revisit only if VR playtests ask for harder maps; those could be added later as a separate, smaller generation version.

### Can wait (CPU only, later)

- A bulk re-convert command (today re-conversion is lazy, per request). It is only needed the first time the converter changes after the backfill.
- VR chart variants (see section 3). They are new converter profiles over the same `raw/` data.
- Keeping the human BeatSaver map files. The product never converts them, so there is no current need. It would also raise a mapper-licensing question.

## 1. What a stored package contains today

**What happens to a BeatSaver song** (`aerobeat-bsgen-service/src/pipeline/generate.js`, `providers/beatsaver.js`):

- The service downloads the map's zip, hashes it (`inputDigest`) and extracts the song.
- bsgen generates a brand-new map from the song. **The human map is never converted and never stored.** Only its hash and map ID are kept.
- The generated map must pass AeroBeat's intake check (`gate.inspect`) before anything is stored.

**What is stored:**

| Stored item | Contents | Webcam-specific? |
|---|---|---|
| `raw/<intermediateKey>.zip` (S3) | bsgen's map minus the song: `Info.dat`, every `*Standard.dat` (v3) with notes, bombs, walls, arcs and any chains; lights; cover; `aerobeat-generation.json` audio manifest | **No.** Plain Beat Saber format |
| `converted/<chartKey>.json.gz` (S3) | Per difficulty: one Flow chart, one Boxing chart and one Boxing-with-knees chart, plus the audio manifest and a pointer to `raw/` | Boxing yes; Flow nearly no (section 3) |
| `aerobeat-catalog` row (DynamoDB) | Keys, input hash, generator and converter fingerprints, bsgen version, stars, modes, difficulties | No |
| Audio | **Not stored.** The client fetches the song itself and replays bsgen's audio edits (lead-in silence, gain) from the manifest | — |

**Two keys keep generation and conversion separate** (`aerobeat-bsgen-service/src/domain/identity.js`):

- `BsIntermediateKey` = map + input hash + generator fingerprint (bsgen version, weights hash, stars, seed, format, njs/nps, bpm, offset). This part costs GPU time.
- `ChartKey` = intermediate key + converter fingerprint (converter version, profile hash). This part costs CPU seconds.

**What is fixed when the map is generated (GPU):** star ladder 2–6, seed 42, v3 format, bsgen's default wall and bomb amounts, arcs as the model picks them, no chains. The service passes no `--no-walls`, `--no-bombs` or `--no-arcs` flags and no density cap (`aerobeat-bsgen-service/src/local/compute-runner.js:59-75`).

**What is fixed at conversion (CPU, cached):** every Boxing authoring rule, the Flow crossed-hand swap, and Flow's merging of note positions into the 4×3 grid (section 2).

**What is decided at play time:**

- The body grid's size, from the T-pose.
- The Flow direction tolerance (45°, adjustable) and timing window (180 ms).
- Collider sizes for sabers and gloves.
- Row reach.
- Runtime modifiers: `no_obstacles`, `no_squats`, `no_weaves`, `any_punch`, `cross_body`.

## 2. Webcam-specific assumptions in the stored data

None of these are in `raw/`. All of them are in the converted charts or at play time.

| Assumption | Where | When decided | Webcam-specific? |
|---|---|---|---|
| Body grid sized from the T-pose wrist span | `aerobeat-web-input` `calibratedGeometry()`; charts store only cell IDs 0–11 and subcells 0–47 | **Play time** | Yes, but the charts hold no sizes, so VR swaps in its own calibration |
| Direction tolerance, swing check | `aerobeat-web-gameplay/src/flow-collider-collision.js:28-50` (`directionToleranceDegrees` 45) | **Play time** | Tunable per mode |
| Boxing punch type from the note's row (top = uppercut, middle = straight, bottom = hook); cut direction ignored | `aerobeat-web-content-authoring/src/definitions.js:31`, `converter.js:670` | Conversion | Yes |
| Boxing targets in the centre columns only; guards are fixed centre pairs | `definitions.js:16-22`, `converter.js:584` | Conversion | Yes (camera framing and reach) |
| Boxing minimum punch spacing 360 ms, plus hand alternation and an even mix of punch types | `definitions.js:15`, `converter.js:294, 318, 369-399` | Conversion | Yes. This is the real body-tracking guard against note density |
| Boxing timing window 180 ms, freshness 150 ms and straight qualification 100 ms, copied onto every beat | `definitions.js:12-14`, `converter.js:297, 554` | Conversion | Yes. "Freshness" is a tracking-sample age limit |
| Knee strikes in place of some guards | `converter.js:243-256, 321-329` | Conversion, but in a **separate** Boxing-with-knees chart | Yes (webcam leg landmarks) |
| Walls become squat or weave; at most 3000 ms each, 4000 ms cooldown, one at a time; no punches during a wall; walls with no safe cell are dropped | `converter.js:150-151, 285, 310, 466-547` | Conversion | Partly. Dodges are checked against the head, which VR also has |
| Boxing ignores bombs, arcs and chains | `converter.js:203-204` | Conversion | Mode rule, not webcam |
| Flow swaps simultaneous crossed-hand pairs | `converter.js:597-638` (`swapCrossedFlowNotes`) | Conversion | Partly (crossed arms are hard on webcam) |
| Note positions clamped to the 4×3 grid | `aerobeat-web-vendor-beatsaver` `beatmap.js:268` | Conversion | No. bsgen only writes on-grid notes |
| Difficulty or star estimate tuned for webcam | None exists | — | No. The star ladder is bsgen's, and it is not webcam-tuned |
| Note-density or speed cap for 15 Hz tracking at generation | None exists | — | No |

## 3. What VR needs, and what is lost or distorted

**From `raw/`: nothing is lost.** The full Beat Saber map is there: positions, cut directions, angle offsets, bombs, walls with exact sizes, arcs, NJS and offset.

**Flow (the Beat Saber-style mode): the chart is VR-ready, with one exception.**

- **Kept:**
  - every note at full density, with cell, cut direction (0–8), angle offset and colour;
  - bombs;
  - walls with exact source geometry (x, y, w, h) and duration;
  - arcs, with both directions and curve multipliers;
  - chains, with slice count and spacing;
  - NJS and offset.
- **Distorted:** crossed-hand pairs are swapped at conversion (`swapCrossedFlowNotes`). Beat Saber players expect crossovers as mapped. **Fix later on the CPU:** give the VR converter profile an option to skip the swap, or move the swap to play time.
- **Minor:** only one BPM is kept, and BPM-change events are ignored. This affects only the note-to-millisecond mapping of maps with tempo changes, and bsgen writes a single BPM. It is the same for webcam.
- The 3D scoring Derrick chose for VR (saber and glove collider volumes) is gameplay code. It needs no chart change: the chart already has the positions and directions it needs.

**Boxing: the chart is re-authored for webcam, but it is playable in VR as is.**

- Punch types come from rows, targets are centre-only, and spacing is at least 360 ms. That is a conservative fitness-boxing chart. It is similar to what VR boxing titles use, so VR can play the existing Boxing chart, with punch reach counting as Derrick decided.
- **What VR loses:** density (the 360 ms spacing drops notes a VR player could hit), cut direction (it is ignored), and bombs, arcs and edge columns.
- **Webcam values baked onto each beat:** freshness 150 ms is harmless at 72–120 Hz, because samples are always fresh. The 180 ms timing window is fine for both modes. These values should move to play time eventually, but nothing breaks now.
- **Knee strikes:** VR has no leg tracking. VR should play the plain Boxing chart. It is already stored separately from the knee variant, so no change is needed.
- **Squat and weave:** the head pose replaces the webcam nose, so these work in VR.
- **A denser "VR Boxing" chart** is a converter profile over `raw/`: lower spacing, no fixed per-beat freshness. It is CPU only and can come later.

## 4. Recommendation

**Keep the current architecture. It already does "mode-neutral source, derived variants".**

- `raw/` is the mode-neutral source. AeroBeat generates its own maps, so "the original map" means bsgen's output, and that is stored in full.
- Each `converted/` bundle is one cached, derived variant. A VR variant is a new converter profile with its own `profileHash`, so it gets its own `ChartKey` beside the webcam one, under the same `raw/` entry. `reconvert()` already finds the stored `raw/` sibling and converts it on the CPU without audio.
- Deriving at play time instead (shipping `raw/` to the client and converting there) is possible too. The converter is deterministic and pure: its "random" choices come from SHA-256 hashes of source IDs, and the clock is never read. Server-side cached variants match the current design (Derrick, 2026-11-29: "no Beat Saber parsing or conversion on the client"), so keep that.

**Before the backfill:**

| # | Change | Repo | Cost | Why now |
|---|---|---|---|---|
| 1 | Content-derived `CONVERTER_VERSION` (git commit or source hash), and stamp it into each package's `source` | aerobeat-vendor-aws (`ops/deploy.sh:24`, `src/worker.js:45`), aerobeat-web-content-authoring (`converter.js` `source` block) | Hours | Otherwise converter changes never invalidate stored charts, and stored packages cannot say which rules made them |
| 2 | One converter identity for precompute, backfill and production | aerobeat-bsgen-service `scripts/precompute.js:65` | Minutes | Precomputed charts otherwise miss the production cache |
| 3 | Full resolved recipe (seed, weights hash, format, stars) on the catalog row | aerobeat-bsgen-service `generate.js:150-168` | Minutes | Durable provenance without relying on queue items |
| 4 | Confirm generation settings: stars 2–6, seed 42, v3, chains off, default walls, bombs and arcs | Decision only | None | These are the only GPU-cost choices |

**Can wait (CPU only):**

- A bulk re-convert command that walks the catalog and re-runs conversion for every `raw/` entry under a new converter fingerprint. Build it the first time the converter changes after the backfill.
- A VR Flow profile that skips the crossed-hand swap.
- A VR Boxing profile: denser, with timing values left to play time.
- Recording every effective converter setting in the package trace. Lane flags and obstacle duration and cooldown are not recorded today. Item 1 covers this as long as settings stay tied to the code version.
- Updating the stale calibration ADR (it says a 4000 ms hold; the code uses 2000 ms).

**Versioning and re-conversion, in one line:** yes, stored packages can be re-derived later without the GPU. `raw/` plus `reconvert()` already do it. Fix 1 is what makes that dependable at library scale.

## Evidence index

- Service pipeline: `aerobeat-bsgen-service/src/pipeline/generate.js:84-171` (generate, gate, store raw, convert, store bundle, catalog row), `:211-266` (`cachedOrReconverted`, `reconvert`); `src/pipeline/convert.js` (calls `inspectBeatSaverArchive`, `prepareAllStandardSourceMaterials`, `executeWorkerConversion`, `validateAuthoredPackage`); `src/domain/identity.js:31-190` (recipe, two keys); `src/local/compute-runner.js:59-75` (bsgen flags).
- Worker and deploy: `aerobeat-vendor-aws/src/worker.js:45`, `ops/deploy.sh:24` (`CONVERTER_VERSION` default `web-content-authoring@0.1.0`).
- Converter: `aerobeat-web-content-authoring/src/flow-contract.js:6-15` (package v6, Flow chart v5), `definitions.js:10-31` (Boxing constants, guard pairs, row-family rule), `converter.js` (Flow oracle `:590`, crossed swap `:597-638`, Boxing rules `:150-151, 203-547`, deterministic choice `:332-337`).
- bsgen defaults: `gambit-bsgen/scripts/generate.py:212-235` (arcs, walls, bombs, chains), `bsgen/sample.py:330` (wall rate by stars).
- Design: `gambit-bsgen/.plans/2026-11-28-aerobeat-bsgen-service-architecture.md:259-271` (two keys), `:789-791` (server-side conversion); `2026-11-30-aerobeat-spark-first-generation.md:3-4` (backfill on hold for this audit).
- VR decisions: `aerobeat-web-assembly/.plans/2026-11-30-vr-gameplay-input-audit.md` ("Decisions (Derrick, 2026-11-30)").
- bsgen Lead (session-6364dc40) confirmed: the star ladder is not tuned for webcam, the human map is not stored, and backfill runs exactly the compute-runner flags.
