# Builds parts.json = authored targets (from reference) + latest measured actuals.  usage: parts_build.py <actual.json> <iteration-tag>
import json, sys
H=0.262  # 1 head (crown->chin) in metres, from reference
act=json.load(open(sys.argv[1])); tag=sys.argv[2]
def heads(m): return None if m is None else round(m/H,2)
T={
 "head":   dict(target=dict(height_heads=1.0,width_heads=0.61,depth_heads_inferred=0.78,crown_z=1.805,chin_z=1.543),
                joint_loops=["jaw/chin ring z1.575","neck-head junction ring z1.548"],method="6 stacked 16-vert rings + crown pole; egg shape, featureless face; ears extruded from head-ring face (3 segments)",reference_view="T-pose front (width/height); concept B Flow/Boxing (depth, chin projection)"),
 "neck":   dict(target=dict(width_heads=0.49,length_heads=0.2,trapezius_slope="falls from neck base to deltoid"),
                joint_loops=["neck base ring z1.525","neck mid ring z1.548"],method="torso rings continued upward; trap ring z1.485 widens",reference_view="T-pose front"),
 "torso":  dict(target=dict(deltoid_span_heads=2.27,chest_width_heads=1.43,waist_width_heads=1.10,V_taper_shoulder_to_waist=2.07,pec_lower_border="diagonal, rises to armpit",abs="6-pack plane, linea alba groove"),
                joint_loops=["armpit/shoulder socket rings z1.25-1.40","rib ring z1.17","waist ring z1.05"],method="16-around rings with per-angle multipliers and per-vertex z offsets; armpit socket of 12 verts",reference_view="T-pose front; Flow for chest/back depth"),
 "pelvis": dict(target=dict(hip_width_heads=1.25,crotch_z=0.818,glutes="rounded, project back"),
                joint_loops=["hip ring z0.92","crotch ring z0.80 (leg socket)"],method="torso rings + crotch pole vertex bridging into leg rings",reference_view="T-pose front; Boxing (glute/back)"),
 "upper_arm": dict(target=dict(length_heads=1.0,shoulder_joint_x=0.23,elbow_x=0.50,deltoid_cap="separate rounded cap, insertion notch",biceps="front bulge"),
                joint_loops=["shoulder socket ring","deltoid ring x0.32","deltoid insertion x0.385","elbow ring x0.495"],method="12-around rings along +X",reference_view="T-pose front (thickness per column)"),
 "forearm": dict(target=dict(length_heads=0.64,wrist_x=0.67,taper="bulge near elbow, slim wrist"),
                joint_loops=["elbow ring x0.495","wrist ring x0.645"],method="12-around rings",reference_view="T-pose front"),
 "hand":   dict(target=dict(length_heads=0.66,fingers="4 fingers distinguishable (at least grouped), thumb separate and opposed",palm_width_heads=0.38),
                joint_loops=["wrist ring","palm/knuckle ring","finger mid ring"],method="12-around palm rings; 4 fingers extruded from knuckle-ring faces (4 segments each); thumb extruded from palm face (4 segments)",reference_view="T-pose front hand crop"),
 "thigh":  dict(target=dict(length_heads=1.6,top_width_heads=0.75,quads="sweep outward, vastus medialis teardrop above knee"),
                joint_loops=["hip/leg root ring z0.73","quad ring z0.62","knee loop z0.47"],method="10-around rings from crotch socket",reference_view="T-pose front"),
 "shin":   dict(target=dict(length_heads=1.3,calf_max_width_heads=0.55,calf="big gastrocnemius bulge back/medial",ankle_width_heads=0.29),
                joint_loops=["knee loop z0.47","calf ring z0.38","ankle loop z0.14"],method="10-around rings",reference_view="T-pose front; Flow/Boxing (calf depth)"),
 "foot":   dict(target=dict(length_heads=1.0,width_heads=0.38,toes="toe group / big toe separation, arch, heel",yaw_out_deg=20),
                joint_loops=["ankle loop","instep ring","ball ring","sole ring"],method="10-around foot rings with yaw, squared forefoot, sole cap; toe grooves/arch/instep from displacement field",reference_view="T-pose front feet crop"),
}
MUSC="muscle forms (pecs, abs, deltoids, traps, lats, glutes, quads, knees, calves) = analytic displacement field along normals, applied to HIGH (subd3) and GAME (subd1) meshes"
for k,v in T.items():
    v["surface"]=MUSC
    a=act.get(k)
    if a: v["actual_m"]=a; v["actual_size_heads"]=[heads(x) for x in a["size"]]
    v["status"]=v.get("status","in progress")
out=dict(note="part extents are axis-aligned boxes of the subd-2 surface sliced at fixed z/x bounds, so neighbouring masses (traps, deltoids) bleed in; key widths are the reliable comparison",iteration=tag,unit="metres; 1 head = 0.262 m (crown->chin in approved trial-012 front)",total_height_target_m=1.805,total_height_actual_m=act["height"],
         height_heads_actual=heads(act["height"]),key_widths_actual_m=act["widths"],
         key_widths_target_m={"deltoid_span(ref silhouette row 380)":0.601,"neck":0.128,"chest_below_armpit":0.375,"waist":0.287,"hip":0.327,"arm_length_shoulder_to_tip":0.62},
         axes="Blender Z-up, -Y forward, +X = character left; mirrored at X=0. GLB export is Y-up.",
         budget=dict(game_triangles_max=10000,game_lod="Subdivision level 1 applied"),parts=T)
json.dump(out,open('design/ghosts/evidence/opus-single-agent-002/parts.json','w'),indent=1); print('parts.json written for',tag)
