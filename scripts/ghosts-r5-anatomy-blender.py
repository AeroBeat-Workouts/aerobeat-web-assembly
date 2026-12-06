"""One coherent010 sculpt from retained009; no pose/profile fitting or remesh."""
import bpy
import importlib.util
import json
import math
import numpy as np
from pathlib import Path
import sys
from mathutils import Vector,Matrix,Quaternion

helper,source,template_path,pose_path,output=map(Path,sys.argv[sys.argv.index('--')+1:])
output.mkdir(parents=True,exist_ok=False)
(output/'run-script.py').write_text(Path(__file__).read_text())
spec=importlib.util.spec_from_file_location('rig',helper);rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
fit=json.loads(pose_path.read_text());template=json.loads(template_path.read_text())
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene;scene.cycles.samples=24;scene.view_settings.exposure=-.7
meshes={label:next(o for o in scene.objects if o.type=='MESH' and o.name.startswith('R5 '+label+' derived')) for label in ['high','low']}
#009 contains an inspectable hidden007 comparison; keep all non-current bodies hidden.
for obj in scene.objects:
    if obj.type=='MESH':obj.hide_render=True

def smooth(a,b,t):
    t=max(0.,min(1.,(t-a)/(b-a)));return t*t*(3-2*t)

def rows_of(obj):
    mapping={g.index:int(g.name.rsplit('-',1)[1]) for g in obj.vertex_groups}
    return [{mapping[g.group]:g.weight for g in v.groups if g.weight>0} for v in obj.data.vertices]

def sculpt(obj):
    skin=rows_of(obj);original=[v.co.copy() for v in obj.data.vertices]
    counts={'forefoot':0,'calf_belly':0,'adductor_belly':0,'closed_grip':0}
    neighbors=[set() for _ in obj.data.vertices]
    for e in obj.data.edges:
        a,b=e.vertices;neighbors[a].add(b);neighbors[b].add(a)
    branches={}
    for sign,hand,cut in [(-1,12,1.32),(1,15,1.30)]:
        remaining={v.index for v,row in zip(obj.data.vertices,skin) if v.co.x*sign>0 and v.co.y<cut and row.get(hand,0.)>.95}
        while remaining:
            seed=remaining.pop();component={seed};stack=[seed]
            while stack:
                linked=neighbors[stack.pop()]&remaining;remaining.difference_update(linked);component.update(linked);stack.extend(linked)
            kind='thumb' if sum(abs(original[i].x) for i in component)/len(component)<.70 else 'finger'
            branches.update({i:kind for i in component})
    for v,row in zip(obj.data.vertices,skin):
        x,y,z=v.co;sign=-1 if x<0 else 1
        is_arm=any(j>=10 for j in row)
        if not is_arm:
            if z<-.10 and y<.08:
                # Shorten distal forefoot from ball. Heel/ankle and floor Y stay fixed.
                amount=.20*(1-smooth(.02,.08,y));v.co.z=-.10+(z+.10)*(1-amount)
                counts['forefoot']+=1
            radius=Vector((x-sign*.20,0,z))
            if radius.length>1e-8:
                normal=radius.normalized();direction=Vector((-sign*.3,0,.954)).normalized()
                window=smooth(.18,.35,y)*(1-smooth(.49,.69,y))
                amount=.040*window*max(0.,normal.dot(direction))**2
                if amount>1e-8:v.co+=normal*amount;counts['calf_belly']+=1
                # Posteromedial adductor mass, not a new anterior pelvis/genital bulge.
                direction=Vector((-sign*.6,0,.8));window=smooth(.78,.95,y)*(1-smooth(1.08,1.20,y))
                core=y>=1.12 and abs(x)<.12 and z<.05
                amount=0. if core else .035*window*max(0.,normal.dot(direction))**2
                if amount>1e-8:v.co+=normal*amount;counts['adductor_belly']+=1
        else:
            before=v.co.copy();v.co=closed_hand(v.co,row,branches.get(v.index))
            if (v.co-before).length>1e-8:counts['closed_grip']+=1
    # Local, bounded surface/weight relaxation at the visibly creased arm joins.
    masks={}
    for v,row in zip(obj.data.vertices,skin):
        x,y,z=v.co;arm=10 if x<0 else 13
        if sum(row.get(j,0.) for j in range(arm,arm+3))<.6:continue
        elbow=((abs(x)-.60)/.16)**2+((y-1.92)/.16)**2
        shoulder=((abs(x)-.39)/.16)**2+((y-2.35)/.18)**2
        value=max(0.,1-min(elbow,shoulder))**2
        if value>0:masks[v.index]=value
    for _ in range(2):
        coords=[v.co.copy() for v in obj.data.vertices];new_skin=[dict(row) for row in skin]
        for i,mask in masks.items():
            linked=neighbors[i]
            if not linked:continue
            mean=sum((coords[j] for j in linked),Vector())/len(linked)
            delta=(mean-coords[i])*(.35*mask)
            if delta.length>.012:delta.normalize();delta*=.012
            obj.data.vertices[i].co=coords[i]+delta
            arm=10 if coords[i].x<0 else 13;allowed={arm,arm+1,arm+2}
            if coords[i].y>2.25:allowed.add(2)
            blend=.25*mask
            row={j:(1-blend)*skin[i].get(j,0.)+blend*sum(skin[k].get(j,0.) for k in linked)/len(linked) for j in allowed}
            total=sum(row.values());new_skin[i]={j:w/total for j,w in row.items() if w>0}
        skin=new_skin
    rows=[]
    for row in skin:
        pairs=sorted(row.items(),key=lambda pair:-pair[1])
        if not 1<=len(pairs)<=4:raise RuntimeError('Unexpected joint influence count')
        while len(pairs)<4:pairs.append((pairs[0][0],0.))
        rows.append(pairs)
    rig.set_groups(obj,rows);obj.data.update()
    return rows,{'operations':counts,'relaxed_arm_join_vertices':len(masks),'maximum_displacement_wu':max((v.co-p).length for v,p in zip(obj.data.vertices,original)),'changed_vertices':sum((v.co-p).length>1e-8 for v,p in zip(obj.data.vertices,original))}

def closed_hand(point,row,branch):
    p=point.copy();x,y,z=p;sign=-1 if x<0 else 1;hand=12 if sign<0 else 15
    # Rotate the palm coherently; distribute pronation along the distal forearm,
    # never abruptly select geometry at a rigid-skin-weight boundary.
    if y>=1.80:return p
    root=1.33 if sign<0 else 1.31;radius=.055 if sign<0 else .050
    if branch=='finger':
        curve=[(1.18,.693),(1.22,.714),(1.25,.744),(1.28,.760),(1.33,.759)] if sign<0 else [(1.16,.693),(1.19,.700),(1.22,.737),(1.25,.757),(1.28,.760),(1.31,.759)]
        old=float(np.interp(y,[a for a,b in curve],[b for a,b in curve]))
        u=max(0.,root-y);angle=min(u/radius,3.);e=x-sign*old
        q=Vector((sign*(.759-radius*(1-math.cos(angle)))+e*math.cos(angle),root-radius*math.sin(angle)-sign*e*math.sin(angle),z))
        p=p.lerp(q,smooth(0.,.025,u))
    elif branch=='thumb' or (abs(x)<.72 and z<-.05):
        base=Vector((sign*.675,1.385 if sign<0 else 1.36,-.115 if sign<0 else -.105))
        amount=(1-smooth(base.y-.07,base.y,y))*(1-smooth(.69,.72,abs(x)))
        p=base+Quaternion(Vector((-1,0,0)),math.radians(55)*amount)@(p-base)
    # Source palms face inward and finger rows run Z, whereas the unchanged
    # native hilt follows hand local X. Reorient physical palm/fingers, not pose.
    p.y+=(.05 if sign<0 else .07)*(1-smooth(root,1.46,y))
    center=Vector((sign*.72,1.39,0));distal=Vector((sign*.220826,-.975313,0)).normalized()
    p=center+Quaternion(distal,math.pi/2*(1-smooth(1.48,1.80,y)))@(p-center)
    return p

report={'source_blend':str(source),'native_palette_source':str(pose_path),'method':'one physical sculpt: closed grip, shorter forefoot, localized muscle bellies, bounded arm-join relaxation'}
rows={}
for label,obj in meshes.items():
    rows[label],report[label+'_sculpt']=sculpt(obj)
    report[label]=rig.write_glb(obj,rows[label],template,output/(label+'.glb'))
    for other in meshes.values():other.hide_render=True
    obj.hide_render=False;scene.render.resolution_x=512;scene.render.resolution_y=640
    report[label+'_rest_previews']=rig.previews(obj,output,up_axis=1,prefix=label)

# Same native camera/palettes as009. These are actual posed clay, not GPU acceptance.
scene.render.resolution_x=1024;scene.render.resolution_y=1024;scene.render.resolution_percentage=100
for item in list(scene.objects):
    if item.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(item,do_unlink=True)
for name,location,energy in [('key',(5,6,-4),1100),('fill',(-4,3,-2),700),('rim',(0,5,4),800)]:
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=5
    light=bpy.data.objects.new(name,data);scene.collection.objects.link(light);light.location=location
    light.rotation_euler=(Vector((0,1.65,0))-light.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Unchanged native30deg clay camera');camera=bpy.data.objects.new('Unchanged native30deg clay camera',data);scene.collection.objects.link(camera);scene.camera=camera
camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=36;camera.data.lens=36/(2*math.tan(math.radians(15)))

def aim(position,target):
    camera.location=position;forward=(Vector(target)-camera.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward).normalized()
    camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()

report['posed_camera']={'front':[0,1.65,-7],'side':[7,1.65,0],'target':[0,1.65,0],'vertical_fov_degrees':30,'resolution':[1024,1024]}
report['posed_previews']=[]
for label,obj in meshes.items():
    xyz=np.array([v.co[:] for v in obj.data.vertices]);hom=np.column_stack((xyz,np.ones(len(xyz))))
    for mode in ['flow','boxing']:
        palette=np.array(fit['skins'][mode]['palette']).reshape(16,4,4).transpose(0,2,1);posed=np.zeros((len(xyz),3))
        for slot in range(4):
            joints=np.array([r[slot][0] for r in rows[label]]);values=np.array([r[slot][1] for r in rows[label]])
            posed+=np.einsum('nij,nj->ni',palette[joints],hom)[:,:3]*values[:,None]
        trial=obj.copy();trial.data=obj.data.copy();scene.collection.objects.link(trial);trial.name=label+' '+mode+' actual native palette'
        for v,p in zip(trial.data.vertices,posed):v.co=p
        trial.data.update()
        for other in meshes.values():other.hide_render=True
        trial.hide_render=False
        for view,position in [('front',(0,1.65,-7)),('side',(7,1.65,0))]:
            aim(position,(0,1.65,0));path=output/(label+'-'+mode+'-'+view+'.png');scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);report['posed_previews'].append(path.name)
        bpy.data.objects.remove(trial,do_unlink=True)
# Explicit actual3D grip closeups, solely geometry inspection, not score/camera changes.
scene.render.resolution_x=512;scene.render.resolution_y=512
for other in meshes.values():other.hide_render=True
meshes['low'].hide_render=False
for sign,label in [(-1,'left'),(1,'right')]:
    target=(sign*.72,1.32,0)
    for view,position in [('front',(sign*.72,1.32,-.9)),('side',(sign*1.62,1.32,0))]:
        aim(position,target);scene.render.filepath=str(output/('low-grip-'+label+'-'+view+'.png'));bpy.ops.render.render(write_still=True)
meshes['high'].hide_render=False;meshes['low'].hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(output/'rig.blend'))
(output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
print('R5_ANATOMY_SCULPT '+json.dumps(report),flush=True)
