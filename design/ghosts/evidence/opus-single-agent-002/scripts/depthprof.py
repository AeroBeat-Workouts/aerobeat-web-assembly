ob=bpy.data.objects['GhostHigh']; V=[v.co for v in ob.data.vertices]
for z0 in [1.70,1.60,1.50,1.45,1.25,1.20,1.10,1.00,0.92,0.85,0.75,0.65,0.55,0.47,0.40,0.32,0.25,0.15,0.08]:
    sel=[v for v in V if abs(v.z-z0)<0.006 and (abs(v.x)<0.25 if z0>0.8 else 0.02<v.x<0.30)]
    if sel: ys=[v.y for v in sel]; print(f"z={z0:.2f} depth={max(ys)-min(ys):.3f} front={min(ys):+.3f} back={max(ys):+.3f}")
