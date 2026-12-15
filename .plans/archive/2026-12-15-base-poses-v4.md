# Static fit v4 · aerobeat-web-assembly-wzc9m

Derrick requested six corrections to 8e6bd401. Owner session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4, acceptance keys male-boxing, male-flow, female-boxing, female-flow. Static Blender review only. No motion or release.

1. Diagnose shorts side distortion, toe and cheek artifacts, female front and seat fit and ankle width on Spark C CPU.
2. Repair generator, preserving poses, equipment and concepts.
3. Reopen four scenes and independently review three views each and detail crops.
4. Publish to Cookie and Explorer, document findings and push ghosts/helmet-fit.

## Diagnosis and repair

The male side print is already split into different angular graphics across the baked texture islands. The UV map (how the flat print wraps the mesh) and long triangles amplify this under load. Across 72 outer-side triangles the median directional stretch ratio is 1.30 in fitted rest versus 1.29 posed. Pose alone contributes 1.08 median. Face 38 spans 0.345 vertically and stretches 1.50 during posing. The shorts have no open edges. Replace the split print with one continuous cyan-edged white side panel on the same geometry. The first test re-used the original roughness map and left patches; use one fabric finish instead.

Flow: the right-of-image cheek slit is an inward fold, not an open hole. Front rays jump from face 3965 to 3977. The shared point has three identical UV copies and no open edge. Move all three in the base mesh and morphs; changing morphs alone left the evaluated vertices unchanged. The toe spike hits outsole face 385, not the body. Pull the corners in and level the tread.

The female ankle tuck cuts width from 0.110/0.112 to 0.052/0.055 in Boxing at 0.28 above sole. Keep the shoe scale. Ease compression above the collar. The shirt grew from a half-width of 0.230 to 0.285 at its bottom. Fit a straight taper instead. Shorten the seat depth and taper the hips earlier. The first fit exposed thigh faces 2065 and 2038, which cross the hem coverage boundary. Tuck only the upper ends instead of hiding the whole triangle.

## Completed · December 15

All four static scenes reopened on Spark C CPU. All 31 rotations per rig match v3 exactly. No actions, garment crossings, glove-to-helmet or glove-to-glove intersections. Minimum helmet gaps A 0.17593 and B 0.02676. All soles grounded within 0.000003. B ankles measure 0.099/0.103 Boxing and 0.098/0.104 Flow. Flow grips contain each palm, with 233/239 and 174/239 contact triangles at lengths 2.08725 and 2.08933.

Fresh reviewer c17231c8-f63a-454f-aab6-f85529d8dd23 gave GO after both comparison sheets, three detail sheets, eight full front/side views and v3 comparisons. No new actionable defect. B inner thigh shadows remain tracked as oqw5b. This does not establish motion or runtime fit.

The base-poses-v4 folder contains the scenes, pose data, gallery and sheets. Cookie and Explorer match across all 18 review files. Spark C scratch cleared and unit inactive. Await Derrick’s static review.
