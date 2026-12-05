# R2 driver reads the canonical content envelope

Scope: existing vzbl.19 regression driver only. Product assemblyac4a8a3b/SDK972 actual frozen build PASS; do not rebuild or edit it for this test-only correction.

- Problem: the new native dense-pair inspection applies an SDK-normalized event shape to the content snapshot.
- Symptom: actual Spark case20261205T153026Z-3556717 exits1 before VR Start at the dense-pair assertion. Actual R2/final394 chooser/import/library/Flow/full-circle Ready succeeds with0pageerrors; no native24-cue pass exists.
- Expected: inspect both original124186.0465/124534.8837ms note contacts in the real selected Flow stream, then continue unchanged normal VR Start/cues/transport checks.
- Execution path: driver143 queries game.graph.content.getSnapshot().resolvedEvents; native times are on each wrapper, but type/hand belong to wrapper.authoredBeat.
- Root cause: filter e.type==='note' discards every canonical wrapper. Content timelineFor664–676 explicitly returns {schema,version,eventId,variantId,chartId,centerTimestampMs,authoredBeat}; SDK normalization subsequently flattens the authored beat. No product note loss has been established.
- Alternatives: wrong package/build contradicted by exact394 SHA/11708041bytes, ac4asset bundle and Ready58cad46e99bc identity; schema/timing/cue checks already pass. A producer regression is not established by this wrong-layer filter.
- Previous attempts: first real native attempt only; no repeated product patch or gate relaxation. SDK972 all4 actual producer bindings separately PASS.
- Unknowns: native VR Start/24cues/transport remain untested after this early driver stop.
- Reproduction: actual local case native/result.json646 and native/failure.png; source content-runtime.js664–676.
- Minimal fix: read e.authoredBeat?.type and authoredBeat.hand while retaining native wrapper.centerTimestampMs; retain BOTH existing dense-pair assertions and the existing measured prototype report.
- Verification: syntax/diff check, commit/push test-only correction, then rerun the SAME ac4/972 real R2 case. No package regen, source/runtime repin, new hardware gate or assertion removal.
- Cleanup: all recorded owned IDs gone, profileGone/cgroupGone true, pidFiles empty/listeners empty; standing C4 SparkDclaim retained. Job1002 completed/collected. No live browser/server remains.
