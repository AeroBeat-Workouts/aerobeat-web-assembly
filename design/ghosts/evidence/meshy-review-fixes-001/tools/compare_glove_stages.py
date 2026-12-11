"""Same-camera raw/FIN/API/current comparison, without editing any source mesh.
Original object transforms are restored after display normalization.
"""
stages={'raw':PROPS['glove-raw'],'current':PROPS['glove-current']}
for stage,filename in [('historical-fin','legacy-fin-glove.glb'),('api-remesh','api-glove-retained.glb')]:
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'inputs'/filename))
    stages[stage]=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
report={}
for stage,objects in stages.items():
    saved={o:o.matrix_world.copy() for o in objects};pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
    lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)]);center=(lo+hi)*.5;length=max(hi-lo)
    report[stage]={'triangles':tris(objects),'originalBounds':[list(lo),list(hi)],'displayScale':2/length}
    try:
        normalize=Matrix.Scale(2/length,4)@Matrix.Translation(-center)
        for obj in objects: obj.matrix_world=normalize@saved[obj]
        render_prod(objects,(0,0,0),2.4,'v46kl/glove-stage-comparison/'+stage,res=1024,up=(0,0,1),views={'front-palm':(0,3,.1),'back-disc':(0,-3,.1),'side':(3,0,.1),'bottom-cuff':(0,.001,-3),'threeq':(2,-3,1.2)})
    finally:
        for obj in objects: obj.matrix_world=saved[obj];obj.hide_render=True
(R/'out'/'v46kl'/'glove-stage-comparison-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
