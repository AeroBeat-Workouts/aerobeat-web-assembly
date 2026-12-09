ob=bpy.data.objects['GhostCage']; dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh()
import collections
for z0 in [1.80,1.75,1.70,1.65,1.60,1.55,1.50,1.42,1.35,1.28,1.20,1.10,1.02,0.95,0.88,0.80,0.70,0.60,0.50,0.40,0.32,0.25,0.15,0.05]:
    vs=[v.co for v in me.vertices if abs(v.co.z-z0)<0.012]
    body=[v for v in vs if abs(v.x)<0.24] ; leg=[v for v in vs if v.x>0.02]
    if not vs: continue
    ys=[v.y for v in body]; xs=[v.x for v in body]
    print(f"z={z0:.2f} depth(y) {min(ys):+.3f}..{max(ys):+.3f} = {max(ys)-min(ys):.3f}  halfwidth {max(xs):.3f}")
