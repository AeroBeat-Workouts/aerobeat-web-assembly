# VR Boxing: recording-informed appearance distance and height spacing

## Decision status — 13:09 ET

Coordinator43415 approved the ±0.40-WU tier spacing. **HOLD the 34-WU distance value:** Coordinator is taking its speed/lookahead tradeoff to Derrick. No distance or speed implementation is approved by this measurement. All product implementation still waits for kpb9. Parent independently reran the saved recipe at13:05 ET:32contacts,355tracks, factor and tier/lead arithmetic passed. This is data validation, not product or physical acceptance.

## Recommendation — measurement only, 2026-12-03

Propose **34 AeroBeat world units (WU) of approach travel**, giving **5,666.7 ms lead at the existing 0.006 WU/ms speed**, as the one live VR Boxing default at every difficulty. Propose **high/middle/low offsets of +0.40 / 0 / −0.40 WU around the accepted middle anchor**. These are candidates for the approved plan, not implemented settings or physical acceptance.

34 WU is measured from the target-centre hit plane along the track, NOT from the athlete's eyes, and NOT 34 metres. It matches the approximate apparent starting size of reference straight targets after mapping the reference target-size units onto AeroBeat's actual 0.70-WU circle. It does **not** recover ShadowBoxr's configured spawn distance. Practical uncertainty is roughly ±25% (about 26–43 WU), not a statistical confidence interval. Start with the single 34-WU candidate rather than adding a tuning UI or automatic scaling policy.

Important tradeoff: ShadowBoxr's much faster apparent travel gives about 1.1 s of Expert visibility. Matching its small/far appearance at AeroBeat's unchanged speed yields about **5.7 s**, not 1.1 s. Matching both distance and duration would require changing speed, which is outside this slice. The longer view will contain more simultaneously visible targets; actual built performance and Quest comfort must be observed, not assumed.

Owner: C19; measurement Bead `aerobeat-web-assembly-m5ix.27`. Parent plan: `.plans/2026-12-03-vr-boxing-spawn-and-height-tiers.md`. Coordinator approved retained-family scope at 12:46 ET. kpb9 still owns implementation priority. This pass used local existing files only: no new media, browser, hardware, Spark access, publication, delegation, product edits or commits.

## Inputs and coordinate facts

All research inputs below are under `/home/derrick/.dsh/projects/aerobeat/.research/`:

- `sbx/targets_still.json`: Back 2 Back Expert, standing-still recording. This is the primary appearance sample because head/hand movement does not frequently hide approaching targets.
- `sbx2/targets_crabrave-expert.json`, `targets_crabrave-hard.json`, `targets_shelter-expert.json`, `targets_shelter-hard.json`: independent song/difficulty comparisons.
- `sbx/glove_results.json`, `glove_report.txt`, `glove_analyze.py`: previously hand-read contact widths, usable/confidence flags, and tracker-to-outer-body ratios. The report says the source knuckle model is oversized, so it is not a real-world ruler.
- `sbx/extract_targets.py`: the saved track `points` use **min(width,height)** (`dsize`, lines 73–75), not the raw detector's `sqrt(width*height)` field. Saved `fit` uses `1/s = a + b*t`, weighted over unclipped sizes 20–140 pixels. `t_zero = −a/b` extrapolates arrival at the **eye**, not physical glove contact.
- `sbx/sbx_detect.py`: component and brightness thresholds can delay first detection. Therefore `t_first` is first detected visibility, not proven engine spawn time.
- `sbx/glove_report.txt`: rotation-calibrated focal length about **580 px at 960×540** for the Back 2 Back recording (roughly 79° horizontal field of view). The Quest 3 sbx2 crop has not independently had its focal length established here; compare its pixel-size distributions, not falsely calibrated absolute distances.

Actual owning source, inspected without changes:

- Assembly `src/gameplay-visual-runtime.js`: `canonicalWorldUnitsPerMs = .006`; `selectedNormalSpawnDistanceWorldUnits` currently uses an explicit override first, otherwise Beat Saber reaction time. `src/index.js:3270–3278` passes distance/speed to the target index.
- Assembly `src/xr-equipment-source.js`: `xrModeCalibration` gives Boxing `cellMetres = armSpanM/4`, hit plane `h = max(0.3, .875*(armSpanM/2 − .18))` metres ahead of the body. Captured standing eyes are `.08 m` ahead of the body. `xrRendererRig` uses `scale = 1/cellMetres`; renderer hosted world is its inverse. Thus **one WU becomes cellMetres physical metres**, not one metre.
- Renderer `src/gameplay-scene-model.js`: `assetForTarget` uses the circle when a punch has no direction. Authoring `src/converter.js:598` gives straights no entry direction; assembly `src/session-render-projection.js:230` passes null direction. Target icon scale is `noteScaleFactor`, default 1 at 100% note scale. The legacy `targetSize: .9` field is NOT the actual circle diameter in this render path.
- Renderer actual `assets/gameplay/0.0.13/any-note/outlined-circle-v1.glb`: parsed POSITION accessor bounds are ±0.349999994 in X/Y, ±0.090000004 in Z, with no node transform: **0.70 WU outer diameter**. Its manifest agrees. Arrow bounds are 0.78 WU; shield is 0.72×0.82 WU. Do not substitute one common exact physical icon width for all families.
- Accepted middle remains `xrBoxingTargetWorldY`: `1 + (0.769/0.818 − 1)*shoulderHeightM/cellMetres`. In physical metres this is `0.769/0.818 * shoulderHeightM`. Preserve this, existing family offsets, and zero VR bounce.

## Appearance measurement and math

Select straight tracks with confidence ≥0.8, an existing fit with ≥8 fit points and relative RMS ≤0.15, a source match, and `0.35 < fit.t_zero − t_first < 2` seconds. For the primary early-visibility sample, also require first saved point size ≤14 px, rejecting tracks first acquired after occlusion or fragmentation. This is a measurement filter, not a product rule.

For each retained track, calculate:

```
u_first = fit.a + fit.b * t_first        # inverse tracker size, px^-1
s_first_fit = 1/u_first                  # fitted starting tracker size, px
```

Do not use `size_last` as glove contact: standing-still targets continue toward the camera without being punched. Fit-at-first avoids the strong 1-pixel quantization and occasional incomplete first-frame contour. It extrapolates backwards from larger, cleaner observations; sensitivity is reported below.

| Recording | N retained | Fitted first size median [Q1,Q3], px | Eye-extrapolated lifetime median, s |
|---|---:|---:|---:|
| Back 2 Back Expert, still | 78 | 10.398 [9.956,10.973] | 1.0558 |
| Crab Rave Expert | 75 | 10.312 [10.060,10.666] | 1.0889 |
| Crab Rave Hard | 71 | 10.251 [10.073,10.458] | 1.2439 |
| Shelter Expert | 78 | 10.224 [9.991,10.569] | 1.0791 |
| Shelter Hard | 53 | 10.196 [10.049,10.435] | 1.3520 |

Similar starting size alongside slower Hard growth supports a common appearance-distance reference. It does not prove a shared configured distance, and these data do not cover Easy, Normal or ExpertPlus. Using one AeroBeat constant for all five is the approved design requirement, not an inference about unrecorded ShadowBoxr levels.

Convert tracker size to outer-circle size using previously hand-read usable **medium-confidence straight contacts**, requiring `us`, `b0>0`, `bm1>0`, type straight, and `conf != low`. There are **32** such contacts:

```
k = median(trk_m1 / bm1) = 0.8937338501
Q1 = 0.87811; Q3 = 0.90526
```

Here `bm1` is visually measured outer-body width one frame before the final contact-area frame, and `trk_m1` is the corresponding saved tracker size. This corrects for the tracker's smaller bright-icon extent. The relation is established for straights; it is not a universal chevron/shield factor.

Under a simple pinhole/roughly front-facing-target model, `s/f = S/Z`. Map the reference tracker extent to `S_AB = k * 0.70 WU` at default note scale. Then:

```
Z_first_AB = f_ref * k * 0.70 * u_first   # eye-to-target centre, WU
D_AB = Z_first_AB − d_hit_AB             # approach travel beyond hit plane, WU
```

For an illustrative **1.60-m arm span**: `cellMetres=.40`, `h=.5425 m`, and upright eye-to-hit-plane depth `d_hit_AB=(.5425−.08)/.40=1.15625 WU`.

The **primary Back 2 Back sample** yields:

- Eye-to-target starting depth median **34.897 WU**, IQR **33.069–36.445**.
- Approach travel median **33.741 WU**, IQR **31.913–35.289**.
- Round to the single proposed **34 WU** normal appearance travel.

Cross-check, assuming only for comparison that all crops use f=580: 355 retained tracks pooled give travel median **34.172 WU**, IQR **32.975–35.025**. Per-recording medians are 33.741 / 34.032 / 34.242 / 34.333 / 34.431 WU. Since sbx2 focal length is not separately calibrated, the primary known-FOV Back 2 Back result is the actual basis for the recommendation, not an assertion of five calibrated absolute measurements.

### Contact-size sanity check, without claiming metres for ShadowBoxr

For those 32 usable medium-confidence contacts, `f_ref / b0` gives eye depth in outer-body-width units: median **1.7186**, IQR **1.5785–1.9415**. Scaling to AeroBeat's 0.70-WU circle gives median contact depth **1.2030 WU**, IQR **1.1049–1.3591**. AeroBeat's reference upright contact depth **1.15625 WU** lies inside that range. This supports the relative target-size mapping; contact-frame quantization and glove overlap prevent an exact contact-depth claim.

The reference fitted first size is roughly 29 times smaller than the contact-area bright-icon proxy (`337.5 px median outer contact width * k / ~10.3 px`). This is why copying only the ~1.1 s lifetime would put AeroBeat's slower targets much closer/larger than the reference.

### Sensitivity and limits

- Relax first-point ≤14 px while retaining the other appearance filters: pooled N=414, travel median **33.847 WU** rather than 34.172. Tighten fit RMS to ≤.10 with the early-point filter: N=108, median **34.771 WU**. Rounding to 34 WU is not sensitive to these choices.
- Using raw first-point size instead of the fitted value gives pooled median **35.129 WU**, but a wider IQR **35.129–39.161** from 1-pixel quantization/incomplete contours. This is not a more precise spawn estimate.
- Hypothetical focal lengths 530/580/640 px yield pooled travel medians **31.127/34.172/37.827 WU**. The extremes are a sensitivity range, not three recovered focal lengths. Varying k over its contact-sample IQR changes size mapping by about ±2%.
- First detected frame may be later than true spawn; exact configured spawn could be farther. Head movement, bloom, face/body extent, moving contacts, and projection all add systematic uncertainty. No real-world scale for ShadowBoxr has been recovered. Use a rough **±25% engineering uncertainty** for the candidate, not the much narrower track-sample IQR.
- The 0.70-WU mapping assumes the default 100% note visual scale and default renderer profile. Preserve explicit user visual sizes; do not make spawn distance vary with note scale merely to maintain pixel parity.
- At 34 WU, the normal lead is **34/.006 = 5,666.7 ms**. Existing index logic clamps `normalSpawnMs` to song time zero: notes before 5.667 s cannot receive the full lead without additional preroll. Leave that existing early-song clamp unchanged in this slice; describe the constant as the steady-state/default distance, not a promise about impossible pre-song visibility. Adaptive swaps must use the same configured visible lead.

Physical conversion examples, NOT fixed world-unit definitions:

| Calibrated arm span | Metres/WU | Standing eye-to-hit plane | Eye-to-target depth at 34-WU appearance | Physical speed at 6 WU/s | One 0.40-WU tier step |
|---|---:|---:|---:|---:|---:|
| 1.20 m | .30 | .2875 m | 10.4875 m | 1.8 m/s | .12 m |
| 1.60 m | .40 | .4625 m | 14.0625 m | 2.4 m/s | .16 m |
| 2.00 m | .50 | .6375 m | 17.6375 m | 3.0 m/s | .20 m |

These are source-formula examples with upright captured eyes, not measurements of Derrick or of a live headset. Leaning changes eye-relative depths while the calibrated world remains fixed.

## Height tiers around the accepted middle

Use the previously defined independent height filter: confidence ≥.7, an existing fit, last unclipped size ≥40 px, a recorded `hex_last`, and a matched **single-note source group**. No appearance filter is applied here. The per-target height coordinate is:

```
y_size = dy_hex_last / size_last  # positive below the horizon, target tracker-size units
```

Saved `dy_hex_last` is evaluated at the last unclipped target position with the recorded horizon marker. Comparing source rows within the same family avoids conflating chevron/circle widths. Source `lineLayer` is Beat Saber's bottom=0, middle=1, top=2; AeroBeat `targetCell` rows are top=0, middle=1, bottom=2.

| Recording / type | Source bottom median (N) | Source middle median (N) | Source top median (N) |
|---|---:|---:|---:|
| Crab Expert straight | 1.64707 (80) | .99975 (18) | .34293 (11) |
| Crab Hard straight | 1.64732 (85) | 1.01116 (16) | .41595 (2; weak) |
| Back 2 Back straight | 1.54425 (79) | .88768 (22) | .28675 (4; weak) |
| Shelter Expert straight | 1.64112 (106) | .98819 (7) | none |

Crab Expert's measured separations are **.64732 / .65682 tracker-size units**. Map through the straight-specific factor and actual circle diameter:

```
low step  = .64732 * .8937338501 * .70 = .40497 WU
high step = .65682 * .8937338501 * .70 = .41092 WU
```

Round symmetrically to **±.40 WU**, with a rough candidate uncertainty of **±.10 WU**. Do not use an unscaled 1-WU row jump: at a .40-m cell that would be 40 cm rather than the approximately 16-cm recording-informed tier step. Do not move the accepted anchor to recreate the reference's absolute eye angle.

Suggested coordinate expression, not implementation:

```
base = xrBoxingTargetWorldY(calibration) + existingFamilyOffset
high = base + .40; middle = base; low = base − .40
```

For shoulder height 1.40 m and a .40-m cell, the accepted middle is **1.31614 m above the floor**, with high **1.47614 m** and low **1.15614 m**. The same tier offset must reach the target renderer, collider judge and aftermath. These are proposed positions, not yet proven reachable/scorable.

### Family exceptions and deliberately retained rules

This measurement does **not** authorize replacing AeroBeat's source-row→punch-family classification. Retain it as approved. A tier-placement rule can use existing authored target cells, but which events receive each cell is an explicit conversion policy, not a newly recovered ShadowBoxr algorithm.

- **Uppercuts:** Back 2 Back bottom/middle source rows sit almost together (.85236/.83070, N=16/42) while top is .25047 (N=18), consistent with a low-uppercut lift toward middle. Crab Expert middle/top are .92647/.31318 (N=68/14). Shelter Expert middle/top are .93913/.91699 (N=127/26), with a mixed top distribution; an exact universal clamp has NOT been established. A conservative no-low-uppercut rule can be a named product choice, not a parity claim.
- **Hooks:** own-side placement stays. Crab Expert bottom/middle 1.35841/.89116 (N=7/5) differ by about .47 tracker sizes rather than a universal .65; motion/orientation affect chevron extent. Do not calibrate a new family-specific metric scale from this small sample.
- **Guards:** Crab Expert bottom/middle 1.57721/.93153 (N=12/6) support height variation, but the shield has different extent and paired-hand semantics. Do not infer a universal guard tier/clamp from the straight diameter alone.
- Keep middle, no-hop presentation, 200-ms VR event floor, 400-ms same-hand floor, no knees, event times/density, own-side hooks, webcam/knee/Flow variants, recorded replay and explicit custom spawn overrides unchanged. Preserve existing per-family user offsets as additive adjustments rather than overwriting them.

## Reproduce the principal numbers without writing files

Run the following with system Python. It uses only existing JSON and the standard library; stdout is the result. This is an inline measurement recipe, not a new test framework or product acceptance check.

```python
import json, statistics as st
from pathlib import Path
B = Path('/home/derrick/.dsh/projects/aerobeat/.research')
def load(p):
    return json.loads((B / p).read_text())
def q(v, p):
    v = sorted(v); x = (len(v)-1)*p; i = int(x)
    return v[i] + (v[min(i+1,len(v)-1)]-v[i])*(x-i)
def stats(v):
    return len(v), [round(q(v,p),5) for p in (.25,.5,.75)]
G = [r for r in load('sbx/glove_results.json')
     if r['us'] and r['b0']>0 and r['bm1']>0
     and r['type']=='straight' and r['conf']!='low']
k = st.median([r['trk_m1']/r['bm1'] for r in G])
print('k', stats([r['trk_m1']/r['bm1'] for r in G]))
print('contact WU', stats([580*.70/r['b0'] for r in G]))
files = ['sbx/targets_still.json'] + [
    'sbx2/targets_'+n+'.json' for n in
    ('crabrave-expert','crabrave-hard','shelter-expert','shelter-hard')]
pooled = []
for name in files:
    R = []
    for r in load(name)['targets']:
        f = r.get('fit')
        if (r['type']=='straight' and r.get('confidence',0)>=.8
            and f and f['npts']>=8 and f['rms']<=.15 and r.get('match')
            and .35<f['t_zero']-r['t_first']<2
            and r['points'][0][3]<=14):
            R.append(r)
    u = [r['fit']['a']+r['fit']['b']*r['t_first'] for r in R]
    pooled.extend(u)
    print(name, 'fitted first px', stats([1/x for x in u]),
          'D WU assuming f580', stats([580*k*.70*x-1.15625 for x in u]))
print('pooled assuming f580', stats([580*k*.70*x-1.15625 for x in pooled]))
R = load('sbx2/targets_crabrave-expert.json')['targets']
medians = []
for layer in (0,1,2):
    v = [r['dy_hex_last']/r['size_last'] for r in R
         if r['type']=='straight' and r.get('confidence',0)>=.7
         and r.get('fit') and r['size_last']>=40 and r.get('hex_last')
         and r.get('match',{}).get('group_size')==1
         and r['match'].get('lineLayer')==layer]
    print('height layer',layer,stats(v)); medians.append(st.median(v))
print('mapped tier steps WU', (medians[0]-medians[1])*k*.70,
      (medians[1]-medians[2])*k*.70)
```

## Validation performed

At 13:00 ET, executed the saved inline recipe successfully with system Python. Assertions passed for 32 usable contacts, 355 retained appearance tracks, the tracker/body factor, 34-WU lead arithmetic and both mapped tier steps. Direct binary GLB POSITION-bound inspection confirmed the target dimensions listed above. Repository status remained unchanged except this one new note; pre-existing dirty files were preserved. No product build, gameplay test, screenshot comparison or installed/physical acceptance is claimed.

## Required product observation after implementation approval

Use the existing actual composed-build VR Boxing journey, not a parallel simulation: confirm steady-state appearance at 34 WU / 5.667 s on all five difficulties and adaptive swaps; custom override still wins; first-song notes retain the documented time-zero clamp. Verify default-sized target appearance, the longer stream's existing performance budget, and unchanged Flow/webcam/recorded paths. Verify the three tier centres agree between renderer, judge and aftermath, with middle unchanged and no bounce.

Then Derrick's **physical Quest** check must establish that the long preview is comfortable, low/high targets are reachable and scored where drawn, middle is still correct, and no-hop remains better. IWER geometry, this source math, and previous height acceptance cannot establish those new physical outcomes. No new hypothetical gate, scale/provenance layer, speed change or release authority is added here.
