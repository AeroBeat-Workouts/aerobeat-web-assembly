import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector, Matrix
out=Path('/w/out');out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=4;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=8
s.render.resolution_x=512;s.render.resolution_y=704;s.render.resolution_percentage=100
s.world.color=(.25,.25,.25);s.render.image_settings.file_format='PNG';s.view_settings.view_transform='Standard'
s.render.film_transparent=False
mat=bpy.data.materials.new('temporary guide preview');mat.diffuse_color=(.54,.62,.67,1);mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.54,.62,.67,1);bs.inputs['Roughness'].default_value=.55
s.view_layers[0].material_override=mat
camdata=bpy.data.cameras.new('orthographic');cam=bpy.data.objects.new('orthographic',camdata);s.collection.objects.link(cam);s.camera=cam;camdata.type='ORTHO'
for pos,power,size in [((3,-4,5),500,5),((-3,-1,2),250,4),((0,3,4),400,4)]:
 d=bpy.data.lights.new('guide area','AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new('guide area',d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
results=[]
for name,path in [('saber','/w/saber.glb'),('glove','/w/glove.glb')]:
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=path);objs=list(set(bpy.data.objects)-before)
 root=bpy.data.objects.new(name+' temporary whole asset',None);s.collection.objects.link(root)
 for o in objs:
  if o.parent is None:o.parent=root
 if name=='saber':root.rotation_euler.x=math.pi/2;root.scale=(2,2,2)
 else:root.rotation_euler.x=math.pi/2
 bpy.context.view_layer.update()
 def bounds():
  pts=[o.matrix_world@Vector(c) for o in objs if o.type=='MESH' for c in o.bound_box]
  return Vector([min(p[i] for p in pts) for i in range(3)]),Vector([max(p[i] for p in pts) for i in range(3)])
 lo,hi=bounds()
 if name=='glove':
  dims=hi-lo
  root.matrix_world=Matrix.Diagonal(Vector((.28/dims.x,.19/dims.y,.32/dims.z,1.0))) @ root.matrix_world
 bpy.context.view_layer.update();lo,hi=bounds();root.location=-(lo+hi)/2;bpy.context.view_layer.update();lo,hi=bounds()
 scale=1.76 if name=='saber' else 704/1500
 camdata.ortho_scale=scale
 yaw=math.radians(35);el=math.radians(20)
 dirs=[('FRONT',(0,-1,0)),('SIDE',(1,0,0)),('BACK',(0,1,0)),('TOP',(0,0,1)),('3q',(math.sin(yaw)*math.cos(el),-math.cos(yaw)*math.cos(el),math.sin(el)))]
 record={'asset':name,'sha256':hashlib.sha256(Path(path).read_bytes()).hexdigest(),'rootMatrix':[list(r) for r in root.matrix_world],'bounds':[list(lo),list(hi)],'dimensions':list(hi-lo),'orthoScale':scale,'pixelsPerWU':704/scale,'views':[]}
 for label,direction in dirs:
  cam.location=Vector(direction)*5
  cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
  if label=='TOP':cam.rotation_euler=(0,0,0)
  # Exact TOP uses +Y screen-up, looking down long +Z axis.
  s.render.filepath=str(out/(name+'-'+label+'.png'));bpy.ops.render.render(write_still=True)
  from bpy_extras.object_utils import world_to_camera_view
  basis={}
  for key,point in [('origin',(0,0,0)),('X',(1,0,0)),('Y',(0,1,0)),('Z',(0,0,1))]:
   uv=world_to_camera_view(s,cam,Vector(point));basis[key]=[uv.x*512,(1-uv.y)*704]
  record['views'].append({'label':label,'camera':list(cam.location),'rotationEuler':list(cam.rotation_euler),'matrix':[list(r) for r in cam.matrix_world],'pixelProjectionBasis':basis,'viewFrameCameraLocal':[list(v) for v in camdata.view_frame(scene=s)]})
 results.append(record)
 for o in objs+[root]:bpy.data.objects.remove(o,do_unlink=True)
(out/'cameras.json').write_text(json.dumps(results,indent=2)+'\n')
