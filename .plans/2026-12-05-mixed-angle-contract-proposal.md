# Mixed-angle lane turns: minimum consumer contract proposal

Status: PROPOSAL ONLY for producer-owned samd3. No implementation authorized here. It does not delay the current30° prototype. Lead71 supplies the consumer boundary; producer6364 owns the joint plan and final schema choice. C4 must approve executable scope before changes.

## Why a new version is needed

Current musical-variants v3 `ninety` and `full-circle` encode30° steps. SDK97216575 validates their exact old routes. A literal90° turn cannot be represented by three same-time30° steps or by relabeling an authored route. Keep old v3 behavior and rejection unchanged.

## Smallest proposed change

1. Introduce a new closed plan identifier, provisionally `lane-turns`, in musical-variants v4. Keep initialState and each transition's existing absolute cueTimeMs/cutTimeMs and numeric clockPosition/headingDegrees. Derive the shortest signed angular difference from successive states; allow only±30°,±60°,±90°. No redundant angle field is needed. Require forward12 initially and finally, chronological unique cuts and coherent clock/degree values. Producer owns the musical policy for complete circles versus bounded excursions; do not force the old multiple-of12 transition count on a mixed-angle route.
2. Authoring and content readers explicitly support v4 and preserve every chart/audio byte. They continue rejecting unknown versions/fields. Existing v3 exporters/defaults/caches remain unchanged. The opt-in producer path chooses v4 only when it actually emits the new plan. Include that profile/configuration in the existing generation cache identity, not a parallel cache/provenance layer.
3. Extend the existing three-field next-run selection with direction `lane-turns`; do not add another player or command channel. A matching SDK adds that closed identifier to configureAuthoredHeadingPlan and uses the actual numeric states. Existing cue compiler, audio clock, heading cursor, equipment projection, world lane, pause/seek/restart and cleanup remain the paths. Old consumers must reject the new format, not silently play it forward.
4. Use existing native Flow/Boxing events for the authored preparation. No new synthetic gesture, body-pose or scoring tag is required to display/judge notes that already have native hand/cell/direction fields. Producer config may select four paired Flow edge swings or Boxing rest+hook for turns>=60°. Below60°, preserve normal notes; only repair opposite preceding motion and actual native-cut conflicts.
5. Keep grace as an actual baked approach-free schedule, not a live scoring-immunity field. Existing producer `graceMs` values30:0/60:1500/90:2500 and preparation cadence/rest are generation inputs. Their effect must be real note approach timing in the exported charts. Display them only as generation settings or truthful read-only metadata. A runtime slider cannot change those charts; do not introduce a fake native grace knob. If serialized per-turn choreography/grace metadata is required, define it in the same v4 proposal with an actual consumer/use before adding it; it is not needed to animate ordinary native events.

## Proposed exact v4 shape for producer agreement

This resolves the open root-policy/uniform-duration choice in producer draft d35aeab. It is a proposal, not approval to implement.

- Keep schema `aerobeat.musical-variants`; select `schemaVersion:4` and `plannerVersion:"4.0.0"` only for an explicitly requested `lane-turns` export. Required root keys stay the current v3 keys, including `stanceActions`; `kneePlans` retains v3 optionality and strict validation. All other root keys remain forbidden.
- The v4 `policy` has exactly `recoveryMs`, `maximumShiftMs`, `minimumSpacingMs`, `beatStep`. Remove `cueLeadMs` rather than retain an ignored uniform heading value. Recovery is the existing reservation policy, not a new grace setting.
- `plans` contains exactly one `lane-turns`, optionally preceded by one `mixed`. Do not also export competing `ninety`/`full-circle` heading plans in this v4 slice. Old exports keep their old versions/identities and route rules.
- The new heading plan has exactly `variant`, `initialState`, `transitions`; forbid `cueDurationMs` on it. Each transition keeps the existing seven fields: `id`, `sourceCandidateId`, `sourceCandidateKind`, `cueTimeMs`, `cutTimeMs`, `authoredBeat`, `state`. Its visible warning duration is strictly positive `cutTimeMs - cueTimeMs`, independently for each cut. Keep authored candidate identity, order, endpoint, global/knee reservations and native cut safety checks; replace only the old uniform-duration equality for this new kind.
- An optional v4 Mixed plan retains its existing per-plan `cueDurationMs`, now required because the root default is gone; its transitions still obey that scalar. Existing stance/knee timing stays in its existing records. Add no angle, grace, gesture or reporting-only wire fields.
- The consumer compiles the new closed heading-kind branch using each cut's actual start/end, while old kind/version decoder paths stay exact. Unknown fields/versions and new-kind data disguised as old v3 remain errors. Initially and finally face12; an empty new plan stays forward. Nonempty mixed routes need not have a multiple-of12 cuts.
- Warning, cadence and grace inputs are authored song-clock milliseconds. The first private check is speed1; other playback speeds do not acquire a physical-duration or comfort guarantee. Grace must change real approach timing, not score immunity.

Proposed exact Flow sequence for four simultaneous pairs, inner→outer twice: LEFT `(L6,R10),(L5,R9),(L6,R10),(L5,R9)` with LEFT arrows; RIGHT `(R7,L11),(R8,L12),(R7,L11),(R8,L12)` with RIGHT arrows. This is future preparation for≥60° only. Producer must choose a cadence that preserves the complete native spans before the cut; this contract does not waive the1000ms late bound. Boxing uses its600ms rest then an existing canonical hook toward the next lane; implementation must state its actual native hand/action/direction mapping rather than invent a new event. These choices still require joint producer agreement and C4's implementation disposition.

## Confirmed art and timing boundaries

Producer6364 reports Derrick approved Flow gridv2 at09:36ET. In1-based cells: LEFT has left/red5/6 above right/blue9/10, arrows left; RIGHT has right/blue7/8 above left/red11/12, arrows right. This is future>=60° authoring, not a current gameplay screenshot, geometry implementation or physical result. Do not reuse rejected v1 LEFT.

The current real SDK gate is not the entire visual approach. For ordinary collider notes with centerC and fresh setup timingW=180ms, start=min(C-W,actual interval start), end=max(actual interval end,C+W,C+1000). Bounds are inclusive. Native guards/checkpoints/obstacles/arcs/bursts/knee phases retain their actual special spans. Preserve this safety rule; do not silently relax it to make a desired cadence fit. Visible approach, cue lead, animation speed and baked pivot recovery are different quantities. Grace units and the effect of playback speed must be stated in the future plan before exposing a control.

## Approval and first implementation check

Approve the v4 identifier/selection and the actual route/gesture/grace generation policy together. Then assign bounded authoring/content/SDK/consumer owners; no default/menu/public release expansion is implied by this proposal. Keep existing entitlement and selected-input restrictions.

First proof is one actual exported package containing literal30/60/90 transitions and real replaced notes, imported by the normal engine with actual audio. Observe native arrows/lanes, preparation notes, approach-free recovery and real judgements, then pause/seek/restart/cleanup. Test invalid120°/zero jumps, unsafe cuts and old-v3 compatibility without weakening the old tests. Quest comfort and full original acceptance remain separate. No implementation or new acceptance PASS is claimed by this document.
