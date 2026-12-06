"""Bounded rest lower-leg/foot alignment to actual native DEFAULT axes.
Read retained007 blend and topology-based section measurements. New trial only.
"""
import bpy
import importlib.util
import json
import math
import numpy as np
from pathlib import Path
import sys
from mathutils import Vector,Matrix

helper,source,template_path,fit_path,output=map(Path,sys.argv[sys.argv.index('--')+1:])
output.mkdir(parents=True,exist_ok=False)
(output/'run-script.py').write_text(Path(__file__).read_text())
spec=importlib.util.spec_from_file_location('rig',helper);rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
fit=json.loads(fit_path.read_text());template=json.loads(template_path.read_text())
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
scene.cycles.samples=24
scene.view_settings.exposure=-.7
meshes={label:next(o for o in scene.objects if o.type=='MESH' and o.name.startswith('R5 '+label+' derived')) for label in ['high','low']}
before=meshes['low'].copy();before.data=meshes['low'].data.copy();scene.collection.objects.link(before);before.name='007 retained before-low rest';before.hide_render=True

def smooth(a,b,t):
    t=max(0.,min(1.,(t-a)/(b-a)));return t*t*(3-2*t)

def align(obj):
    n=0;maximum=0.
    arm_groups={g.index for g in obj.vertex_groups if int(g.name.rsplit('-',1)[1])>=10}
    for v in obj.data.vertices:
        x,y,z=v.co
        # Some rigid hanging fingertips are below the leg-region height.008
        # moved them up to.00130WU; retain it, but exclude all arm chains here.
        if y>=1.20 or any(g.group in arm_groups and g.weight>0 for g in v.groups):continue
        side=fit['sides']['left' if x<0 else 'right'];sign=side['sign']
        ankle=side['ankle']['centerXZ'];knee=side['knee']['centerXZ']
        t=max(0.,min(1.,(y-.08)/(.72-.08)))
        cx=ankle[0]*(1-t)+knee[0]*t;cz=ankle[1]*(1-t)+knee[1]*t
        taper=1-smooth(.72,1.20,y)
        nx=x+(sign*.2-cx)*taper;nz=z-cz*taper
        angle=-side['sole']['yawRadians']*(1-smooth(.02,.30,y))
        dx=nx-sign*.2
        nx=sign*.2+math.cos(angle)*dx+math.sin(angle)*nz
        nz=-math.sin(angle)*dx+math.cos(angle)*nz
        distance=math.hypot(nx-x,nz-z)
        if distance>1e-8:n+=1;maximum=max(maximum,distance)
        v.co=(nx,y,nz)
    obj.data.update()
    return {'changed_vertices':n,'maximum_displacement_wu':maximum,'y_unchanged':True,'all_vertices_y_at_least_1_20_unchanged':True}

def skin_rows(obj):
    groups={g.index:int(g.name.rsplit('-',1)[1]) for g in obj.vertex_groups}
    rows=[]
    for v in obj.data.vertices:
        row=sorted([(groups[g.group],g.weight) for g in v.groups if g.weight>0],key=lambda p:-p[1])
        if not 1<=len(row)<=4:raise RuntimeError('Invalid existing weights')
        while len(row)<4:row.append((row[0][0],0.))
        rows.append(row)
    return rows

report={'source_blend':str(source),'measurements':str(fit_path),'method':'section-axis XZ shift; measured neutral foot yaw unwound; unchanged skin and native palette'}
rows={}
for label,obj in meshes.items():
    report[label+'_alignment']=align(obj);rows[label]=skin_rows(obj)
    report[label]=rig.write_glb(obj,rows[label],template,output/(label+'.glb'))
    for other in [*meshes.values(),before]:other.hide_render=True
    obj.hide_render=False
    scene.render.resolution_x=512;scene.render.resolution_y=640
    report[label+'_rest_previews']=rig.previews(obj,output,up_axis=1,prefix=label)

# Actual fixed native-palette poses; clay only, not a substitute GPU acceptance.
scene.render.resolution_x=1024;scene.render.resolution_y=1024
scene.render.resolution_percentage=100
for item in list(scene.objects):
    if item.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(item,do_unlink=True)
for name,location,energy in [('key',(5,6,-4),1100),('fill',(-4,3,-2),700),('rim',(0,5,4),800)]:
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=5
    light=bpy.data.objects.new(name,data);scene.collection.objects.link(light);light.location=location
    light.rotation_euler=(Vector((0,1.65,0))-light.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Fixed native30deg clay camera');camera=bpy.data.objects.new('Fixed native30deg clay camera',data);scene.collection.objects.link(camera);scene.camera=camera
camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=36;camera.data.lens=36/(2*math.tan(math.radians(15)))
report['posed_camera']={'front':[0,1.65,-7],'side':[7,1.65,0],'target':[0,1.65,0],'vertical_fov_degrees':30,'resolution':[1024,1024]}
report['posed_previews']=[]
for label,obj,weights in [('before007-low',before,skin_rows(before)),('low',meshes['low'],rows['low']),('high',meshes['high'],rows['high'])]:
    source_xyz=np.array([v.co[:] for v in obj.data.vertices]);hom=np.column_stack((source_xyz,np.ones(len(source_xyz))))
    for mode in ['flow','boxing']:
        palette=np.array(fit['skins'][mode]['palette']).reshape(16,4,4).transpose(0,2,1)
        posed=np.zeros((len(source_xyz),3))
        for slot in range(4):
            joints=np.array([r[slot][0] for r in weights]);values=np.array([r[slot][1] for r in weights])
            transformed=np.einsum('nij,nj->ni',palette[joints],hom)[:,:3]
            posed+=transformed*values[:,None]
        trial=obj.copy();trial.data=obj.data.copy();scene.collection.objects.link(trial);trial.name=label+' '+mode+' actual palette posed'
        for v,p in zip(trial.data.vertices,posed):v.co=p
        trial.data.update()
        for other in [*meshes.values(),before]:other.hide_render=True
        trial.hide_render=False
        for view,position in [('front',(0,1.65,-7)),('side',(7,1.65,0))]:
            camera.location=position;forward=(Vector((0,1.65,0))-camera.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward).normalized()
            camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
            path=output/(label+'-'+mode+'-'+view+'.png');scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
            report['posed_previews'].append(path.name)
        bpy.data.objects.remove(trial,do_unlink=True)
meshes['high'].hide_render=False;meshes['low'].hide_render=True;before.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(output/'rig.blend'))
(output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
print('R5_FOOT_ALIGNMENT '+json.dumps(report),flush=True)
