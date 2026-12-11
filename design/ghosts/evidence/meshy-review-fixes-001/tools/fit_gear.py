"""Fit unchanged source headgear/pads to measured actual nude rigs, then inspect on/off.
First candidates, not an art pass. Measure body clearance instead of declaring a socket fit.
"""
from mathutils.bvhtree import BVHTree
from mathutils import Matrix,Vector
folder=R/'fitted'/'gear';folder.mkdir(exist_ok=True)
manifest={'reference':'Existing Meshy gear source multiviews; front is source -Y, body +Y. Preserve their design; actual body rest surface/joints win fit.','parts':[]}
for sex,d in BODIES.items():
    pts=BASE_WORLD[sex];top=max(p.z for p in pts);head=[p for p in pts if p.z>top-.55]
    center=Vector(((min(p.x for p in head)+max(p.x for p in head))*.5,(min(p.y for p in head)+max(p.y for p in head))*.5,top-(.256 if sex=='male' else .30)))
    manifest['parts'].append(dict(name=sex+'-headgear',body='ghost-'+sex+'-meshy-001',joint='Head',source='headgear',position=list(center),scale=[.32 if sex=='male' else .35,.34 if sex=='male' else .46,.29 if sex=='male' else .34],rotation=[0,0,180],method='Rest-world fit, original mesh/UV/PBR; actual body clearance and four views before correction',material='Original Meshy PBR',reference='gear-source-headgear/back.png'))
    for side in ('Left','Right'):
        bone=d['rig'].data.bones[side+'Leg'];mat=d['rig'].matrix_world
        up=(mat.to_3x3()@(bone.head_local-bone.tail_local)).normalized();forward=(Vector((0,1,0))-up*up.y).normalized();right=forward.cross(up).normalized()
        frame=Matrix((right,forward,up)).transposed();center=mat@bone.head_local-up*.035
        manifest['parts'].append(dict(name=sex+'-'+side.lower()+'-pad',body='ghost-'+sex+'-meshy-001',joint=side+'Leg',source='pad',position=list(center),scale=[.22,.17,.20],rotation=[0,0,180],frame=[list(row) for row in frame],method='Actual shin frame; front cap unchanged; rear strap radial scale from original inner-wall and actual skin rays, clearance0.025 to cover the observed chord/skin incursion with side fade; preserve UV/PBR',material='Original Meshy PBR',reference='gear-source-pad/back.png'))
# Manifest is written BEFORE geometry fitting; no reconstruction from an improvised blockout.
(R/'out'/'v46kl'/'PARTS-gear.json').write_text(json.dumps(manifest,indent=2))
FITTED_GEAR={sex:{} for sex in BODIES};report={}
for part in manifest['parts']:
    sex=part['name'].split('-')[0];source=GEAR[part['source']][0];assert len(GEAR[part['source']])==1
    ps=[source.matrix_world@v.co for v in source.data.vertices]
    source_center=Vector([(min(p[i] for p in ps)+max(p[i] for p in ps))*.5 for i in range(3)])
    frame=Matrix(part['frame']).to_4x4() if 'frame' in part else Matrix.Identity(4)
    scale=Matrix.Diagonal(Vector(part['scale']+[1.]));transform=Matrix.Translation(Vector(part['position']))@frame@scale@Matrix.Rotation(pi,4,'Z')@Matrix.Translation(-source_center)@source.matrix_world
    obj=transformed_copy(source,part['name'],transform)
    body=BODIES[sex]['mesh'];bvh=BVHTree.FromPolygons(BASE_WORLD[sex],[list(p.vertices) for p in body.data.polygons],all_triangles=False)
    strap_scales=[];crown_offsets=[]
    if part['source']=='headgear':
        # Both static reviews locate a hair tip crossing only the opaque rear crown flap.
        # Bow that local flap rearward; retain front/brow/chin and both walls of its padding.
        for vertex,p in zip(obj.data.vertices,ps):
            q=p-source_center
            weight=max(0.,min(1.,(.35-abs(q.x))/.15))*max(0.,min(1.,(q.y-.25)/.25))*max(0.,min(1.,q.z/.20))
            weight=weight*weight*(3-2*weight)
            if weight:
                vertex.co.y-=.015*weight;crown_offsets.append(.015*weight)
        obj.data.update()
    if part['source']=='pad':
        # Keep the front cap unchanged; fit rear wrap arcs to actual rest skin.
        # Raycast the original inner wall so its thickness scales, rather than collapsing both walls onto skin.
        positions=[obj.matrix_world@v.co for v in obj.data.vertices]
        pad_bvh=BVHTree.FromPolygons(positions,[list(p.vertices) for p in obj.data.polygons],all_triangles=False)
        axes=frame.to_3x3();up=axes@Vector((0,0,1));center=Vector(part['position']);inverse=obj.matrix_world.inverted()
        for vertex,p in zip(obj.data.vertices,positions):
            local=axes.transposed()@(p-center)
            if local.y>=0.: continue
            fade=min(1.,-local.y/.04);fade=fade*fade*(3-2*fade)
            axis=center+up*local.z;radial=p-axis;radius=radial.length
            if radius<1e-5: continue
            direction=radial/radius;factor=None
            for dz in (0.,.002,-.002,.006,-.006):
                origin=axis+up*dz;skin=bvh.ray_cast(origin,direction,.6)[0];wall=pad_bvh.ray_cast(origin,direction,.6)[0]
                if skin is not None and wall is not None and (wall-origin).length>.01:
                    factor=max(1.,((skin-origin).length+.025)/(wall-origin).length);break
            if factor is not None:
                amount=1+fade*(factor-1);vertex.co=inverse@(axis+radial*amount);strap_scales.append(amount)
        obj.data.update()
    key='headgear' if part['source']=='headgear' else part['joint'];FITTED_GEAR[sex][key]=obj
    assert tris([obj])<=(1200 if key=='headgear' else 400)
    export_prop(obj,folder/('ghost-'+part['name']+'.glb'),part['body'],part['joint'],'body',['boxing'] if key=='headgear' else ['flow','boxing'])
    body=BODIES[sex]['mesh'];bvh=BVHTree.FromPolygons(BASE_WORLD[sex],[list(p.vertices) for p in body.data.polygons],all_triangles=False)
    distances=[]
    for vertex in obj.data.vertices:
        p=obj.matrix_world@vertex.co;nearest,normal,index,distance=bvh.find_nearest(p)
        distances.append((p-nearest).dot(normal))
    report[part['name']]=dict(rearCrownVerticesAdjusted=len(crown_offsets),maxRearCrownOffset=max(crown_offsets,default=0.),strapVerticesAdjusted=len(strap_scales),maxStrapRadialScale=max(strap_scales,default=1.),triangles=tris([obj]),minSignedBodyClearance=min(distances),verticesInsideBody=sum(d<-.002 for d in distances),note='Signed nearest-surface diagnostic, not a contact/art pass; open hair/face surfaces can complicate interpretation')
for sex,d in BODIES.items():
    m=d['mesh'];pts=BASE_WORLD[sex];top=max(p.z for p in pts)
    if m.data.shape_keys:
        for key in m.data.shape_keys.key_blocks: key.value=0.
    headcenter=Vector(next(p['position'] for p in manifest['parts'] if p['name']==sex+'-headgear'))
    knees=[Vector(p['position']) for p in manifest['parts'] if p['name'].startswith(sex+'-') and p['source']=='pad'];kneecenter=sum(knees,Vector())/len(knees)
    views={'front':(0,3,.15),'back':(0,-3,.15),'side':(3,0,.15),'threeq':(2,3,1.1)}
    for state in ('off','on'):
        render_prod([m]+([FITTED_GEAR[sex]['headgear']] if state=='on' else []),headcenter,1.,'v46kl/gear-fit-pass5-'+sex,res=768,tag='headgear-'+state+'-',up=(0,0,1),views=views)
        render_prod([m]+([o for k,o in FITTED_GEAR[sex].items() if k!='headgear'] if state=='on' else []),kneecenter,1.15,'v46kl/gear-fit-pass5-'+sex,res=768,tag='pads-'+state+'-',up=(0,0,1),views=views)
(R/'out'/'v46kl'/'gear-fit-pass5-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-gear-fit-pass5.blend'))
