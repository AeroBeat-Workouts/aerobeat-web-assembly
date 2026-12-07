# TRELLIS hand replacement and later R6 rig integration (.8)

The unexecuted procedural Boolean prototype is discarded. Its builder/launcher/laneREADME are restored exactly to847da6fc. Actual003/raw diagnoses remain untouched; no procedural004 call.

## Canonical .9 handoff

Consume only the actual successful .9 outputs after parent checkpoint, separate GO and .9 physical cleanup:

- Remote directory: `/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-001/`.
- Local corresponding directory: `design/ghosts/evidence/round7-trellis-prep-001/trellis-body-001/`.
- Files: `high-body.ply`, `low-body.ply`, `geometry.json`.

They are ALREADY +Y-up/−Z-front, rotation(-x,z,y), uniformly registered height3.42/floor0. **No second rotation, scale or independent normalization.** Native PLY import uses identity I/O axes/global_scale1/no vertex merging; actual imported counts and bounds must match the appropriate JSON stage. The Y-forward/Z-up importer settings are identity numeric I/O, not a second semantic registration.

Body targets are high120k/low5000, not yet produced or claimed. .8 owns actual wrist-cut measurements, removal of old curled hands and new geometry. Explicit signed X cuts are positive Left/negative Right, measured from canonical actual-body geometry/fixed actual review—not012 framing. The helper computes LOD-specific loops; no reused high/low vertex indices. .9 is not assigned hand work or extra landmark artifacts.

## Owned helper behavior

`scripts/ghosts-r7-trellis-hands-rig.py` removes all geometry distal to the selected wrist planes, builds shared-root flat palm/four straight adjacent fingers/relaxed thumb, then bridges each surviving wrist loop. Palms lieXZ/normal−Y; no extra finger bones. Proximal body vertices are not refit, remeshed or normalized. Body materials are cleared for zero-map clay review.

The actual pure-Python generator creates398triangles per unattached hand and one16-edge wrist opening, without extra boundary/nonmanifold edge incidence in its source check. Wrist bridges also consume triangles. Native cut/bridge geometry, intersections, actual attached counts and art remain UNTESTED. Stop on invalid attachment or final low>=6000. Counts are not an art PASS.

Default: four body views perLOD, high/low dorsal/palmar hand closeups, `hands.blend`, source and `result.json`. Camera positions/768²/ORTHO4.15 unchanged; no unregistered overlay. These actual hand/body views precede rigging.

Optional `--rig` requires later approval. It uses the exact00631-joint rest/hierarchy/sharedrig, existing heat/spatial/twist and extracted elbow/shaft fields plus existing Wrist/Hand blend; max4 normalized weights. Saves `rigged.blend`; no poses, clips, GLBs, maps, scores or publication authored.

The helper reports actual wrist-loop center versus frozen Wrist and actual imported body bounds versus frozen toe tails, without silently moving bones/body. Prior raw boundsZmin−.301752 versus ToeBase−.40 show≥.098248 outside the raw body's bound; this is not final retopo/foot-center registration. Other real joint mismatches still need actual-body inspection before rig qualification.

## CPU checks / later command

```sh
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --self-check
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --help
# After actual .9 output exists; check only, no Blender import:
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --check-inputs \
  --body-dir "$BODY_DIRECTORY" --left-cut-x "$LEFT_WRIST_X" \
  --right-cut-x "$RIGHT_WRIST_X" --out "$FRESH_HANDS_OUTPUT"
```

The later native call uses those arguments without `--check-inputs`, inside parent's fresh CPU-only native/cgroup/watchdog/memory/thread limits. Current prep authorizes no Blender/model/native/GPU load or remote staging. Positive actual handoff input check remains pending actual production of the three files; no fabricated fixture is a substitute.
