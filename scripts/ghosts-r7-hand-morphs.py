"""Static additive curls of the existing R7 digits; no bones or base-mesh edits.

The authored open palm lies in XZ, fingers point outward (+/-X), palm faces
-Y, thumb starts at -Z. Use the SAME hand generator as hands002 to identify
only its actual digit vertices, never a broad body-space deformation field.
"""
import math
import struct

MODE_WEIGHTS={'Neutral':(0.,0.),'Flow':(1.,0.),'Boxing':(0.,1.)}
# Continuous arc sweep (degrees), neutral-length fraction and palmward return.
# Same four existing rings; no geometry, skeleton or neutral-position changes.
CURLS={'grip':(225,.80,.008),'fist':(260,.76,.016)}
OPEN_RINGS=(.12,.78,.94,1.)
CURLED_RINGS=(.12,.40,.72,1.)


def _f32(co):return struct.pack('<3f',*co)


def _palm_y(x,z,palm):
    # Actual003 negative-Y palm triangles, in local hand coordinates. Both
    # LODs and sides use this same diagonal; winding does not affect height.
    for a,b,c in palm:
        det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
        u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det
        v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det
        if min(u,v,1-u-v)>=-1e-8:
            return u*a[1]+v*b[1]+(1-u-v)*c[1]
    raise ValueError('Finger pad outside fixed palm profile')


def _fist_path(center,length,palm):
    # A single elliptical centerline starts folded, then returns toward the
    # nearby palm. Section directions are derivatives of THIS curve, not
    # unrelated nominal joint angles. Length differences remain modest.
    scale=(length/.22)**.15;rx=.037*scale;ry=.046*scale
    start=math.radians(20);end=math.radians(285)
    for _ in range(4):
        x=center[0]+rx*(math.sin(end)-math.sin(start))
        tangent=math.atan2(ry*math.sin(end),rx*math.cos(end))
        # The cap spans several palm planes. Fit its whole rounded envelope,
        # not just its center: actual distal half-width is 9.96mm in Z,
        # <=1mm axial skew and 10.2mm section radius after the existing taper.
        surface=min(_palm_y(x+dx,center[2]+dz,palm)
                    for dx in (-.013,.013) for dz in (-.010,.010))
        cap_y=.001*abs(math.sin(tangent))+.0102*abs(math.cos(tangent))
        pad_y=surface-cap_y-.002
        cosine=math.cos(start)+(pad_y-center[1])/ry
        end=2*math.pi-math.acos(cosine)
    result=[]
    for angle in (math.radians(110),math.radians(165),math.radians(225),end):
        px=rx*(math.sin(angle)-math.sin(start))
        py=ry*(math.cos(angle)-math.cos(start))
        tangent=math.atan2(ry*math.sin(angle),rx*math.cos(angle))
        result.append((px,py,tangent))
    return result


def _finger(co,center,length,angles,ring,palm,digit):
    if angles==CURLS['fist']:
        px,py,tangent=_fist_path(center,length,palm)[ring]
    else:
        # Retain Flow's open handle channel and front stack; stagger the turn
        # slightly instead of making four identical long parallel bars.
        sweep,shorten,return_depth=angles;t=CURLED_RINGS[ring]
        sweep=math.radians(sweep+(-3,0,3,6)[digit])
        radius=length*shorten/sweep;angle=sweep*t
        px=radius*math.sin(angle);py=radius*(math.cos(angle)-1)-return_depth*t
        dy=-radius*sweep*math.sin(angle)-return_depth
        tangent=math.atan2(-dy,radius*sweep*math.cos(angle))
    x=co[0]-center[0]-length*OPEN_RINGS[ring];y=(co[1]-center[1])*.85
    return (center[0]+px+x*math.cos(tangent)+y*math.sin(tangent),
            center[1]+py-x*math.sin(tangent)+y*math.cos(tangent),co[2])


def _cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def _dot(a,b):return sum(x*y for x,y in zip(a,b))


def _thumb(co,center,name,ring):
    # Oppose at the existing thumb base, including its first DIGIT ring.
    # The palm opening stays neutral. Locking this oblique ring previously
    # forced a giant bypass; then sampling control corners made a square rail.
    original=(.105,-.006,-.062);length=math.sqrt(_dot(original,original))
    axis=tuple(x/length for x in original);delta=tuple(a-b for a,b in zip(co,center))
    offset=tuple(x-original[k]*OPEN_RINGS[ring] for k,x in enumerate(delta))
    # Begin at the actual oblique side attachment, not twelve percent along
    # a bypass. The first section follows the panel normal (-Z), preserving
    # its broad X/Y footprint; subsequent sections turn into an opposed pad.
    controls=(((0.,-.002,-.010),(0.,-.002,-.033),
               (.030,-.085,-.024),(.035,-.092,-.016)) if name=='grip' else
              ((0.,-.002,-.012),(0.,-.002,-.055),
               (.040,-.150,-.060),(.045,-.119,.050)))
    p0,p1,p2,p3=[tuple(c+v for c,v in zip(center,p)) for p in controls]
    # Evaluate the SHORT actual cubic, not its control polygon; orient every
    # cross-section from its analytic derivative, including the movable root.
    t=((0.,.55,.80,1.) if name=='grip' else (0.,.36,.72,1.))[ring];u=1-t
    point=tuple(u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d for a,b,c,d in zip(p0,p1,p2,p3))
    direction=tuple(3*u*u*(b-a)+6*u*t*(c-b)+3*t*t*(d-c) for a,b,c,d in zip(p0,p1,p2,p3))
    norm=math.sqrt(_dot(direction,direction));direction=tuple(v/norm for v in direction)
    # Match the actual attachment panel rather than the donor extrusion axis.
    # Flow's donor panel rectangle becomes a rounded, compact octagonal pad.
    # Keep natural section thickness; no needle or collapsed tip sections.
    if name=='grip':
        angle=math.atan2(offset[1]/.025,offset[0]/.0325)
        radius=(.024,.019,.0155,.011)[ring]
        offset=(radius*math.cos(angle),radius*math.sin(angle),0.)
    else:
        taper=(1.,.85,.65,.60)[ring]
        offset=(offset[0]*taper,offset[1]*taper,0.)
    axis=(0.,0.,-1.)
    cross=_cross(axis,direction);cosine=_dot(axis,direction)
    first=_cross(cross,offset);second=_cross(cross,first)
    return tuple(p+v+a+b/(1+cosine) for p,v,a,b in zip(point,offset,first,second))


def target_positions(positions,anchors,generator,parameters):
    """Pure function used by actual native authoring AND offline actual-GLB checks.

    anchors are per-LOD saved wrist metadata, not the high-only skeleton anchor.
    Float32 matching tolerates no missing/replaced digit: hands002 is the input.
    """
    lookup={}
    for i,co in enumerate(positions):lookup.setdefault(_f32(co),[]).append(i)
    targets={name:list(positions) for name in CURLS};hands=set();digits=set()
    for side,sign in (('Left',1),('Right',-1)):
        cut,cy,cz=anchors[side]
        source,_,_=generator(sign,cut,(cy,cz),(.04,.08),parameters)
        # Palm rows1/2 and all digits do not depend on the cuff radii above.
        # Row0/cuff are deliberately not selected or touched.
        def local(v):return (sign*(v[0]-cut),v[1]-cy,v[2]-cz)
        palm=[]
        for j in range(7):
            a,b,c,d=[local(positions[lookup[_f32(source[k])][0]])
                     for k in (16+j,32+j,33+j,17+j)]
            palm.extend(((a,b,c),(a,c,d)))
        for i,v in enumerate(source[16:],16):
            matches=lookup.get(_f32(v),[])
            if len(matches)!=1:raise ValueError(f'{side} hands002 vertex {i} not uniquely present in actual input')
            index=matches[0];hands.add(index)
            if i<48:continue
            digits.add(index)
            if i<176:
                digit=(i-48)//32;panel=2*digit
                root=[source[32+panel],source[32+panel+1],source[40+panel],source[40+panel+1]]
                center=tuple(sum(local(v)[k] for v in root)/4 for k in range(3))
            else:
                root=[source[16],source[32],source[40],source[24]]
                center=tuple(sum(local(v)[k] for v in root)/4 for k in range(3))
            for name,angles in CURLS.items():
                point=_finger(local(v),center,parameters['finger_lengths'][digit],angles,((i-48)%32)//8,palm,digit) if i<176 else _thumb(local(v),center,name,(i-176)//8)
                targets[name][index]=(cut+sign*point[0],cy+point[1],cz+point[2])
    if len(digits)!=320:raise ValueError('Expected exactly160 authored digit vertices on each hand')
    for values in targets.values():
        if any(not math.isfinite(x) for v in values for x in v):raise ValueError('Nonfinite hand morph')
        if any(a!=b for i,(a,b) in enumerate(zip(positions,values)) if i not in digits):raise ValueError('Morph escaped actual digits')
    return targets,hands,digits


def author(obj,generator,parameters):
    if obj.data.shape_keys:raise ValueError('Expected open hands002 input without existing shape keys')
    positions=[tuple(v.co) for v in obj.data.vertices]
    anchors={side:tuple(obj['wrist_'+side]) for side in ('Left','Right')}
    targets,hands,digits=target_positions(positions,anchors,generator,parameters)
    obj.shape_key_add(name='Basis',from_mix=False)
    for name,values in targets.items():
        key=obj.shape_key_add(name=name,from_mix=False);key.value=0.
        for i in digits:key.data[i].co=values[i]
    return {'targets':['grip','fist'],'digitVertices':len(digits),'outsideDigitVerticesUnchanged':len(positions)-len(digits),
            'anchors':anchors,'modeWeights':MODE_WEIGHTS,'newBones':0}


def update_existing(obj,generator,parameters):
    """Replace saved003 curls from its neutral Basis, NEVER from mixed keys.

    Caller owns pose/export. Base vertices, palm attachment rows, weights and
    all coordinates outside the existing 320 digit rows are read-only here.
    The 16 thumb first-ring rows are posed digits, NOT frozen neutral roots.
    """
    keys=obj.data.shape_keys
    if keys is None or [k.name for k in keys.key_blocks]!=['Basis','grip','fist']:
        raise ValueError('Expected exactly Basis/grip/fist on saved003 input')
    basis=keys.key_blocks['Basis'];positions=[tuple(v.co) for v in basis.data]
    if positions!=[tuple(v.co) for v in obj.data.vertices]:
        raise ValueError('Mesh vertices differ from neutral Basis')
    if keys.animation_data is not None:raise ValueError('Expected static hand keys')
    anchors={side:tuple(obj['wrist_'+side]) for side in ('Left','Right')}
    targets,hands,digits=target_positions(positions,anchors,generator,parameters)
    # Accept original003's fixed thumb-ring keys, but allow these same digit
    # rows to move in the replacement. Reject any old outside-mask edits.
    for name,values in targets.items():
        key=keys.key_blocks[name]
        if key.relative_key!=basis:raise ValueError('Hand target must be relative to Basis')
        if any(tuple(v.co)!=positions[i] for i,v in enumerate(key.data) if i not in digits):
            raise ValueError('Existing key changed coordinates outside the 320 digit rows')
    for name,values in targets.items():
        key=keys.key_blocks[name];key.value=0.
        for i in digits: key.data[i].co=values[i]
        if any(tuple(v.co)!=positions[i] for i,v in enumerate(key.data) if i not in digits):
            raise ValueError('Updated key changed coordinates outside the 320 digit rows')
    if [tuple(v.co) for v in basis.data]!=positions or [tuple(v.co) for v in obj.data.vertices]!=positions:
        raise ValueError('Neutral Basis/base changed')
    return {'targets':['grip','fist'],'digitVertices':len(digits),
            'editedRowsPerTarget':{name:sum(values[i]!=positions[i] for i in digits) for name,values in targets.items()},
            'movedThumbRootVertices':16,'fixedThumbRootVertices':0,
            'outsideDigitVerticesUnchanged':len(positions)-len(digits),
            'anchors':anchors,'modeWeights':MODE_WEIGHTS,'newBones':0,'source':'neutral Basis'}


def select_mode(meshes,name):
    for obj in meshes.values():
        for target,value in zip(('grip','fist'),MODE_WEIGHTS[name]):obj.data.shape_keys.key_blocks[target].value=value
