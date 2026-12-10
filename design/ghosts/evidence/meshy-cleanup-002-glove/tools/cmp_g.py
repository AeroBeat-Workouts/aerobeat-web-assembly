exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove2.py').read().split('def sup')[0])
exec(open('/home/derrick/aerobeat-solo-equipment-001/gl.py').read())
STAGE=globals()['STAGE'];OUT='cmpG'
M=Matrix.Translation((-.02,0,-.01))@Matrix.Rotation(math.radians(20),4,'Z')@Matrix.Diagonal((.31*1.15,.31*1.1,.31,1))
def shots(S,tag):
    render_prod(S,(0,0,-.03),.6,OUT,tag=tag+'_',res=500,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)})
    render_prod(S,(.02,0,.042),.16,OUT,tag=tag+'_zE',res=500,up=(0,0,1),views={'front':(0,-3,0),'side':(3,-.6,0)})
    render_prod(S,(-.02,0,-.20),.24,OUT,tag=tag+'_zC',res=500,up=(0,0,1),views={'back':(0,3,0),'bottom':(0,.001,-3)})
if STAGE in('raw','dec','push'):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'AeroBeat-Boxing-Glove.glb'))
    H=[x for x in bpy.data.objects if x not in b and x.type=='MESH'][0];H.matrix_world=M;bpy.context.view_layer.update();gl_apply([H])
    if STAGE=='dec':
        H.data.calc_loop_triangles();d=H.modifiers.new('d','DECIMATE');d.ratio=2490/len(H.data.loop_triangles)
        bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=H;H.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
    if STAGE=='push':
        bm=bmesh.new();bm.from_mesh(H.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00002);bm.to_mesh(H.data);bm.free()
        Mid=gl_mid(H,20000);P=watertight_proxy(Mid,.004);gl_push([P,Mid,H],HPTS+CASES['high-left'],margin=.003,R=.09,iters=6)
        Mid.hide_render=True;P.hide_render=True
    shots([H],STAGE)
else:
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'meshy2'/'boxing-glove-meshy-clean-high-left.glb'))
    shots([o for o in bpy.data.objects if o not in b and o.type=='MESH'],STAGE)
bpy.ops.wm.read_factory_settings(use_empty=True)
