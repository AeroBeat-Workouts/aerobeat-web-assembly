GLASSBOOST=True
exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene()
exec(open('/home/derrick/aerobeat-solo-equipment-001/glove2.py').read().split('def sup')[0])
exec(open('/home/derrick/aerobeat-solo-equipment-001/gl.py').read())
exec(open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read().split('def ms_import')[0]+'\ndef '+open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read().split('\ndef ms_bake')[1].split('\ndef ')[0].join(['ms_bake',''])) if False else None
src=open('/home/derrick/aerobeat-solo-equipment-001/meshy.py').read();i=src.index('def ms_bake');j=src.index('\ndef ',i+5);exec(src[i:j])
CASE=globals().get('CASE','high-left')
bpy.ops.wm.read_factory_settings(use_empty=True)
setup_scene();hands=reload_hands() if False else {}
H=gl_import();Mid=gl_mid(H,20000)
M=Matrix.Translation((-.02,0,-.01))@Matrix.Rotation(math.radians(20),4,'Z')@Matrix.Diagonal((.31*1.15,.31*1.1,.31,1))
for o in (H,Mid): o.matrix_world=M
bpy.context.view_layer.update();gl_apply([H,Mid])
print('flatten y',gl_flatten([H,Mid],-.030,-.095,.050,.040))
P=watertight_proxy(Mid,.004);allp=HPTS+CASES[CASE]
gl_push([P,Mid,H],allp,margin=.003,R=.09,iters=6)
ins=enclosed_fn(P);ho=sum(1 for p in HPTS if not ins(p));co=sum(1 for p in CASES[CASE] if not ins(p))
Pad=gl_decal('Pad',H,-.050,-.135,.095,.060,'pad.png',nx=6,ny=4) if False else None
PP=gl_decal('Palm',H,-.030,-.092,.085,.075,'palm_patch.png',nx=6,ny=6,back=True)
L=gl_decal('Label',H,-.015,-.226,.165,.072,'cuff_label.png');E=gl_decal('Emb',H,.020,.042,.100,.100,'emblem.png',nx=16,ny=16,ellipse=True)
L.data.calc_loop_triangles();E.data.calc_loop_triangles()
low=2500-len(L.data.loop_triangles)*0-0
P2=watertight_proxy(Mid,.005)
def post(Lo):
    for p in Lo.data.polygons: p.use_smooth=True
    print('low push out',gl_push([Lo],allp,margin=.003,R=.04,iters=6))
Lw=ms_bake(H,[L,E,PP],tris=2490,res=2048,lowsrc=P2,offset=.0025,post=post,ray=.03)
P2.hide_render=True
Lw.name='Glove_'+CASE
for o in (Mid,P,H,L,E,PP): o.hide_render=True
O=R/'meshy2';O.mkdir(exist_ok=True)
for o in bpy.data.objects: o.select_set(o==Lw)
fn=O/f'boxing-glove-meshy-clean-{CASE}.glb'
bpy.ops.export_scene.gltf(filepath=str(fn),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_materials='EXPORT',export_image_format='JPEG',export_cameras=False,export_lights=False)
Lw.data.calc_loop_triangles()
# verify low mesh containment too
insL=enclosed_fn(Lw);print('RESULT',CASE,'tris',len(Lw.data.loop_triangles),'hi:hand_out',ho,'cuff_out',co,'low:hand_out',sum(1 for p in HPTS if not insL(p)),'cuff_out',sum(1 for p in CASES[CASE] if not insL(p)),'/',len(CASES[CASE]))
render_prod([Lw],(0,0,-.03),.6,'g24_'+CASE,res=500,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)})

bpy.ops.wm.read_factory_settings(use_empty=True)
import gc;gc.collect()
