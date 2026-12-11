"""First controlled hand-shape pass on the actual nude bases; persistent scene."""
from math import sin, cos, radians
from mathutils import Vector
BASE_WORLD = globals().get('BASE_WORLD', {sex: [d['mesh'].matrix_world @ v.co for v in d['mesh'].data.vertices] for sex,d in BODIES.items()})
def smooth(a,b,x):
    t=max(0.,min(1.,(x-a)/(b-a)))
    return t*t*(3.-2.*t)
HAND_FITS = {}
for sex,d in BODIES.items():
    m,rig=d['mesh'],d['rig']
    if m.data.shape_keys: m.shape_key_clear()
    m.shape_key_add(name='Basis')
    shapes={name:m.shape_key_add(name=name) for name in ('grip','fist')}
    inv=m.matrix_world.inverted()
    HAND_FITS[sex]={}
    for side in ('Right','Left'):
        w=rig.matrix_world @ rig.data.bones[side+'Hand'].head_local
        sign=1 if w.x>0 else -1
        hand=[p for p in BASE_WORLD[sex] if sign*(p.x-w.x)>0 and abs(p.z-w.z)<.2]
        length=max(sign*(p.x-w.x) for p in hand)
        hinge=sign*w.x+length*.50
        band=[p for p in hand if abs(sign*p.x-hinge)<.035 and p.y<w.y+.08]
        z0=sum(p.z for p in band)/len(band)
        radius=.057 if sex=='male' else .052
        HAND_FITS[sex][side]={'joint':list(w),'hinge':hinge,'z':z0,'radius':radius,'length':length}
        for kind,key in shapes.items():
            r=radius if kind=='grip' else radius*.88
            for i,p in enumerate(BASE_WORLD[sex]):
                x=sign*p.x
                if x<sign*w.x+.025 or abs(p.z-w.z)>.23: continue
                fp=p.copy()
                u=x-hinge
                if u>0:
                    angle=u/r
                    dz=p.z-z0
                    fp.x=sign*(hinge+r*sin(angle)+dz*sin(angle))
                    fp.z=z0-r*(1.-cos(angle))+dz*cos(angle)
                # Do not blend a separate thumb warp across the index/thumb web.
                # The isolated control proved that blend caused the stretched flap.
                key.data[i].co=inv@fp
    m.data.update()
    w=Vector(HAND_FITS[sex]['Right']['joint'])
    for kind in ('grip','fist'):
        for name,key in shapes.items(): key.value=1. if name==kind else 0.
        bpy.context.view_layer.update()
        render_prod([m],w+Vector((.15,0,-.03)),.65,'v46kl/hand-pass2-'+sex,
                    res=768,tag=kind+'-',up=(0,0,1),views={'top':(0,.001,3),'palm':(0,.001,-3),'front':(0,3,.1),'threeq':(1,2,2)})
    for key in shapes.values(): key.value=0.
(R/'out'/'v46kl'/'hand-fit-pass2.json').write_text(json.dumps(HAND_FITS,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-hand-pass2.blend'))
print('Hand pass2: continuous positional curl, no topology or naked-base edits; preview before export.')
