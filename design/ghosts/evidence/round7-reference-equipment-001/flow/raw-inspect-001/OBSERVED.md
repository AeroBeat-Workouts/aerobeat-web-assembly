# Raw saber inspection — correction required

One released Blender inspection completed16:52:08ET, exit0/full physical return. Source raw geometry is unchanged:317000vertices/693270triangles. Saved editable `raw-inspection.blend` and personally opened front.png, side.png, back.png and three-quarter.png. No cleanup or low-mesh export has run.

## Actual visible gaps

- Front/back/three-quarter: blade is a broad rounded paddle, not the reference's narrow rounded cyan/glass blade.
- Side: blade is nearly flat/edge-on, with split/spiked tip. It is not an acceptable solid blade volume.
- Hilt retains suggestive asymmetric shell, narrow neck, emitter flare and bottom attachment forms. Surfaces show scanline-like seams/gaps; guard seating is rough.
- Strap has multiple thin torn loops/ribbons rather than one sound strap route.
- Raw product axis is diagonal in XZ. Inspection did not register or deform it to improve the images.

## Next correction, awaiting separate parent release

Retain raw unchanged in the editable source. Register only the derived working copy into canonical axes. Isolate and retopologize the actual generated hilt/guard form against literal product views, retaining sculpted asymmetry rather than replacing the whole object with stacked primitives. Remove internal/scanline scraps and reconstruct missing shell surface. Replace the visibly wrong paddle with a reference-derived narrow rounded SOLID blade, seated in the emitter. Rebuild one sound strap loop following the observed route. Author distinct real PBR shell/grip/glass/glow; no flat-colour/emission workaround. Preserve narrow grip <=.014asset units at scale2; exact actual-hand fit still belongs to the later factory check. Keep raw/cleanhigh and editable blend, derive gameLow<=1500triangles/4PBRfamilies/0maps, then open four corrected views.

## Resource result

`../native-inspect-001/` contains executed source/launcher, command, fresh baseline, live controls, exit/result, summary and before/after ports. CPU Cycles was used despite released GPU visibility: no GPU compute allocation was observed.5.01s,9samples/47TIDs; sampled native+Docker limits64GiB/noSwap, CPU0–7/kernel cpuset, CPUquota8; maximumhostavailabledrop541114368B, maxcgroup382885888B. Physical return true: no observed liveTIDs/PIDs/cgroups/container/GPU. No claim release performed. Parent notified16:54ET; all heavy work held pending nextGO. No visual/fit/runtime/Quest acceptance.
