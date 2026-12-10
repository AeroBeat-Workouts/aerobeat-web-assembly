# Measures the evaluated (subd 2) model per named part; writes /work/out/parts_actual.json
import bpy, json
ob=bpy.data.objects.get('GhostHigh') or bpy.data.objects['GhostCage']; dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh()
V=[v.co.copy() for v in me.vertices]
def ext(sel):
    P=[v for v in V if sel(v)]
    if not P: return None
    mn=[min(p[i] for p in P) for i in range(3)]; mx=[max(p[i] for p in P) for i in range(3)]
    return dict(min=[round(a,3) for a in mn],max=[round(a,3) for a in mx],size=[round(b-a,3) for a,b in zip(mn,mx)])
def width_at(z,xmax=0.30):
    P=[v for v in V if abs(v.z-z)<0.02 and abs(v.x)<xmax]; return round(2*max(abs(v.x) for v in P),3) if P else None
top=max(v.z for v in V)
SHW=None
A={'height':round(top,3),
 'head':ext(lambda v:v.z>1.575 and abs(v.x)<0.12),
 'neck':ext(lambda v:1.49<v.z<=1.575 and abs(v.x)<0.12),
 'torso':ext(lambda v:1.05<v.z<=1.49 and abs(v.x)<0.235),
 'pelvis':ext(lambda v:0.73<v.z<=1.05 and abs(v.x)<0.24),
 'upper_arm':ext(lambda v:0.26<v.x<=0.495 and v.z>1.2),
 'forearm':ext(lambda v:0.495<v.x<=0.645 and v.z>1.2),
 'hand':ext(lambda v:v.x>0.645 and v.z>1.2),
 'thigh':ext(lambda v:v.x>0.0 and 0.47<v.z<=0.73),
 'shin':ext(lambda v:v.x>0.0 and 0.14<v.z<=0.47),
 'foot':ext(lambda v:v.x>0.0 and v.z<=0.14),
 'widths':{'deltoid_span_outer_shoulder_x_at_z1.43':round(2*max(v.x for v in V if abs(v.z-1.43)<0.02 and v.x<0.33 and abs(v.y)<0.2 and not (v.z<1.40)),3),'neck_z1.55':width_at(1.55,0.10),'chest_below_armpit_z1.22':width_at(1.22,0.215),'waist_z1.08':width_at(1.08,0.2),'hip_z0.88':width_at(0.88,0.3),'arm_length_shoulder_to_tip':round(max(v.x for v in V)-0.23,3)},
}
A['widths']['deltoid_span_outer_shoulder_x_at_z1.43']=None  # superseded: hit the x<0.33 cap (arm passes z1.43)
A['widths']['shoulder_silhouette_width_at_ref_row_380']=SHW
json.dump(A,open('/work/out/parts_actual.json','w'),indent=1); print(json.dumps(A['widths']),A['height'])
