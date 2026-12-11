"""Reopen actual1024 GLBs: unobstructed branding and measured cuff/forearm sections.
No source geometry or rig changes. Addresses final-word occlusion and apparent wrist crossing.
"""
def inspect_exported_glove_fit():
    def section(mesh,points,x):
        result=[]
        for face in mesh.polygons:
            ids=list(face.vertices)
            for i,j in zip(ids,ids[1:]+ids[:1]):
                a,b=points[i],points[j]
                if (a.x-x)*(b.x-x)<=0 and abs(b.x-a.x)>1e-10:
                    t=(x-a.x)/(b.x-a.x)
                    if 0<=t<=1:result.append(a.lerp(b,t))
        return result
    def yz(points):return [min(p.y for p in points),max(p.y for p in points),min(p.z for p in points),max(p.z for p in points)]
    report={}
    for sex,d in BODIES.items():
        for side in ('Right','Left'):
            before=set(bpy.data.objects);path=R/'fitted'/'gloves'/('ghost-'+sex+'-'+side.lower()+'-glove.glb')
            bpy.ops.import_scene.gltf(filepath=str(path));created=set(bpy.data.objects)-before
            objects=[o for o in created if o.type=='MESH'];assert len(objects)==1
            obj=objects[0];points=[obj.matrix_world@v.co for v in obj.data.vertices]
            w=Vector(HAND_FITS[sex][side]['joint']);sign=1 if side=='Right' else -1
            station=min(sign*(p.x-w.x) for p in points)+.025;x=w.x+sign*station
            cuff=section(obj.data,points,x)
            body=d['mesh'];posed=[body.matrix_world@v.co for v in body.data.shape_keys.key_blocks['fist'].data]
            forearm=section(body.data,posed,x)
            if cuff and forearm:
                g,h=yz(cuff),yz(forearm)
                report[sex+'-'+side]=dict(cuffStationOutX=station,cuffOuterYZ=g,forearmYZ=h,centerShiftYZ=[(h[0]+h[1]-g[0]-g[1])/2,(h[2]+h[3]-g[2]-g[3])/2],bodyBeyondOuterBounds=[max(0,g[0]-h[0]),max(0,h[1]-g[1]),max(0,g[2]-h[2]),max(0,h[3]-g[3])])
            lo=Vector(tuple(min(p[i] for p in points) for i in range(3)));hi=Vector(tuple(max(p[i] for p in points) for i in range(3)))
            render_prod(objects,(lo+hi)/2,max(hi-lo)*1.2,'v46kl/glove-export1024',res=1024,tag=sex+'-'+side.lower()+'-',up=(0,1,0),views={'back':(0,.001,3)})
            for obj in created:bpy.data.objects.remove(obj,do_unlink=True)
    (R/'out'/'v46kl'/'glove-cuff-check.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
inspect_exported_glove_fit()
