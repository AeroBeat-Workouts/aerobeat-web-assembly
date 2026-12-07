# Single static-hand and bone-pose003 result

The one native Blender run succeeded in84.059seconds on December7,14:55–14:56EST. It used source `ee8125106375109df50782fc6f61d78a659f0743`, the existing pose002 character as input, and no repeat of the LOW weight correction. No retry. **Functional export succeeds; clean-art and original-B matching remain unqualified.** Production003 QA and the one comparison are separate next checks.

## Actual pair

- HIGH SHA256: `5ecf89f196e356a4d65b77bc4520c23d3e826f52b82a735f8f9e6839e9bb5b67`.
- LOW SHA256: `9296d38e67fe17d6c08784b4da9389dced12dde17220fef510071a370cf57482`.
- Against002, BOTH retain exact31 joint names/order/parents/rest matrices/native rig contract/inverse binds/base positions/triangle indices/joint and weight arrays. HIGH56044vertices/112084triangles; LOW2756/5508. No maps or material definitions.
- Each Flow/Boxing clip has31 finite rotation-only channels; no translation/scale/weight-animation channels. **The hands nevertheless use static morph deformation, not finger-bone articulation or whole-model bone-only acceptance.**
- Both meshes contain exactly two dense base-sized float32 VEC3 POSITION/NORMAL targets, named `grip` and `fist`. Initial mesh weights are `[0,0]`; node weights are absent. Each position target changes304 existing digit vertices only. Both native LODs recorded Neutral00/Flow10/Boxing01 before their views.
- Root scene translations are Neutral `[0,0,0]`, Flow `[0,-0.1454388052225113,0]`, Boxing `[0,-0.08767342567443848,0]`. Shared pair-minimum grounding is not proof that both soles are planted.

## Normal differences — explicitly retained

Against002, HIGH base normals have3 differing rows, all outside the exact authored hand set; maximum component difference9.164214134216309e-5. LOW base normals are exact. EACH HIGH target has39209 nonzero normal-delta rows outside the384 authored hand vertices, maximum9.164214134216309e-5;2 grip/3 fist rows exceed1e-6, none exceeds1e-4. EACH LOW target has453 outside-hand nonzero normal rows, maximum1.1920928955078125e-7, none above1e-6. Most differences are tiny exported recomputation/rounding residuals. The larger HIGH residual's cause is not isolated. No patch or export retry concealed these differences. This is not byte-exact normal isolation; positions, topology, rest and weights remain exact.

## Actual visual inspection

Worker a835 personally opened ALL24 original native images: HIGH/LOW × Neutral/Flow/Boxing × front/side/back/three-quarter. The Lead opened LOW Flow/Boxing fronts, HIGH Flow three-quarter and HIGH/LOW Boxing sides; this is not a claim that the Lead opened all24 native views.

Neutral hands remain open and attached. Flow fingers visibly curl from side/three-quarter rather than merely foreshortening, but remain angular hooks with prominent thumbs and an open handle gap. Boxing fingers fold into compact, blocky shapes; clean thumb contact and anatomy are not qualified. Fists sit near the collar/shoulders, below a tight cheek guard. Elbows are more tucked, but HIGH stretch ridges and LOW dark elbow wedges remain. The LOW Flow knee slit persists, and HIGH body ripples and coarse LOW knee/calf creases remain. Boxing head rotation is subtle, not a proven reference match.

**Feet are not marked fixed.** Yaw, stance depth and knee alignment changed, but no explicit foot/toe pitch or roll correction was made. Side/three-quarter views retain heel/sole slope, asymmetry and depth staggering. No body mesh correction or clean-art approval is implied. The next measurement remains the approved single production comparison, not another pose/hand loop.

## Existing controls and physical return

Parent bash71 exited0; bash72 collected all outputs. All561 active samples cover both actual native and Docker cgroups,32GiB memory maximum/no swap and CPU0–7;55 distinct observed kernel threads obeyed those affinities. The existing host watcher recorded42 samples: peak used6.923244GiB, minimum available114.766312GiB, host swap growth−4096bytes. Stop bounds were not reached. GPU hidden, cached image/no pull, network disabled,270s watcher/300s unit and Blender/OMP/OpenBLAS/MKL4 retained.

Raw cleanup at14:56:51EST reports inactive/dead/MainPID0/no owned container/helpers. The Lead independently checked both actual cgroup paths, all55 observed thread IDs and the owned container absent at15:02:21EST; see actual `cleanup-independent.json`. Optional Draco-unavailable warnings were nonfatal; uncompressed GLBs exported successfully. Standing claimB14933 remains for C4, not released or repurposed. No publication, installed model, recorded31-joint retarget or Quest approval.
