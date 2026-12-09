ob=bpy.data.objects['GhostCage']; dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh()
for x0 in (0.0,0.06,0.11,0.15):
    row=[]
    for z0 in [1.12,1.16,1.20,1.23,1.26,1.29,1.32,1.35,1.38]:
        vs=[v.co.y for v in me.vertices if abs(v.co.z-z0)<0.012 and abs(v.co.x-x0)<0.02]
        row.append(f"{min(vs):+.3f}" if vs else '  -   ')
    print('x',x0,' '.join(row))
