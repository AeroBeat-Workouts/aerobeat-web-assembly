# Meshy review fixes: correct the equipment and prove it on the new avatars

Status: IN PROGRESS. Bead `aerobeat-web-assembly-v46kl`; read-only glove diagnostic child `.1`. Lead pico/session-ac7c7ec8-461f-4036-a216-16f142311665. Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Audit owner pico/session-839aed8b-fb9f-48e7-9ac7-c2583ba3e7c4.

## Next passing check

Load the current Meshy saber and new nude male/female bases in the owned persistent Blender session. Compare the grip/logo against the reviewed source, remove any remaining text-background seam without squeezing the grip, and render the fitted hand close-up. Reuse Dec10 fixes already present; do not redo geometry or branding merely because the old review mentioned it.

## Approved scope and ownership

Derrick's exact reviews: `/home/derrick/.dsh/projects/aerobeat/.c4hist/derrick.txt`, lines57–91. Immediate correction work relayed by C4 December11 at08:40 Eastern. No new Meshy spend, regeneration, broad runtime refactoring or public deployment. Keep originals and existing completed asset fixes intact.

- Saber: seamless gray grip behind AEROBEAT, correct approved wrist-trace01 logo (web-ui-xqm.32), no grip thinning; fit on the NEW male/female naked bases, not the old avatar.
- Glove: disc flush with the surface and no underside artifacts. Show raw Meshy versus cleanup side by side and identify which stage introduced the defects.
- Avatars: retain nude base bodies and separate garments. Correct demonstrated foot/limb pose failures; show helmet/headgear and knee pads both on and off. Existing Dec10 pose/gear boards are a starting point, not installed acceptance.

Asset source: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`, detached3b33e745, clean at intake; push target ghosts-xke31-ingame-review. Current assets and authoring scripts: `design/ghosts/evidence/meshy-remesh-001/`, with saber/, glove/, bodies/, equipment/ and remeshed/. Existing source owner586efecf is being contacted for handoff. The Lead does hands-on modelling; ordinary workers may diagnose or perform fresh critique, not model these assets.

Renderer owner pico/session-982755c7-296a-45c3-b172-a864fce56e39: `/home/derrick/.dsh/projects/aerobeat/.ghosts-renderer`, c09a1a3, ghosts-7s3p-renderer-eaf4d05. Its skin/retarget/actor/import files remain theirs. They report no current attachment of equipment to Hand bones; attachment is new scope beyond closed77urm. They offered to own pose/attachment work once C4 assigns it. C4 authorized this Lead to take it over only if that Lead is unresponsive; they have answered, so obtain their formal integration lane instead of editing their files.

Menu-integration is the Bead/plan ledger here; it has foreign dirty runtime/README/test changes. Do not stage, edit or reset them. Source fixes will be committed explicitly in the asset worktree and handed to renderer/integration owners.

## Execution

1. In progress: recover current sources, establish handoff and compare the reviewed defects against already-completed changes. Diagnostic worker reads raw/remeshed/cleanup glove stages and reports origin of artifacts.
2. Pending: one hands-on persistent Blender correction pass, preserving editable source and exports. Fit against actual posed new hands; use functional game dimensions and measured contact, not a smaller guessed grip.
3. Pending: renderer owner integrates the exact corrected assets and sockets, poses, headgear/pad attachments; agree output axes, dimensions and attachment transforms before integration.
4. Pending: fresh critics inspect multiview/close-up renders, fix demonstrated defects, then capture real flat and VR build video and a physical Quest view. Keep source, render-only, emulated VR and actual-device results distinct.
5. Pending: update affected asset docs, commit/push explicit files, report each audit row with build/video/render/critic paths, close the completed slice's Beads. Retain unfinished acceptance rather than claim a static board proves it.

## Resources and acceptance

C4 assigned Spark-B claim14933e47ae114fcb9a5479bca18a7c0a for Blender/builds. Share with prebake Lead4a820ce6; agree CPU/GPU split before workloads. Use managed processes with the agreed AllowedCPUs; no Qwen or stopped turntable generation. Pico is below the project-space admission floor; avoid large local builds. Ask C4 for a Quest2 window once the candidate is ready; do not interfere with the existing Quest3 audio lane.

Audit required installed rows: **C7-ghosts-review-fixes** and **C6-ghosts-meshy-lowpoly**, currently RC-pending with no pinned candidate/golden. For each: exact candidate build ID, real flat video, VR/Quest video, multiview image(s), fresh critic result. The existing renderer review harness uses SwiftShader/IWER and is not the actual game build or a physical Quest pass.

Native acceptance tracker belongs to the audit owner for these C6/C7 rows; this plan references those keys rather than duplicating its live matrix. `ui_fidelity`: N/A to UI; the asset reference and explicit review defects above define the art check. Do not waive other retained product acceptance. Failed historical attachment inspection is not proof of absent defects: use the original boards/assets and verbatim review as the starting reference.
