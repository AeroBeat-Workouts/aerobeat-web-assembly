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
CURLED_RINGS=(.12,.44,.82,.97)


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


def _fist_path(center,length,palm,digit):
    # First actual section is beside the MCP, not 63mm down a sparse ellipse.
    # Individual crowns and adduction gather the four digits into one mass.
    xy=(((.013,-.028),(-.008,-.055),(-.040,-.051),(-.054,-.035)),
        ((.016,-.030),(-.005,-.060),(-.041,-.055),(-.056,-.038)),
        ((.015,-.029),(-.008,-.057),(-.043,-.052),(-.056,-.038)),
        ((.0125,-.026),(-.012,-.050),(-.039,-.047),(-.050,-.035)))[digit]
    gather=(.0015,.0005,-.0005,-.0015)[digit]
    points=[(x,y,gather*s) for (x,y),s in zip(xy,(1.,5.,6.6666666667,6.6666666667))]
    x=center[0]+points[-1][0];z=center[2]+points[-1][2]
    surface=min(_palm_y(x+dx,z+dz,palm)
                for dx in (-.013,.013) for dz in (-.010,.010))
    for _ in range(6):
        dx=points[-1][0]-points[-2][0];dy=points[-1][1]-points[-2][1]
        norm=math.hypot(dx,dy)
        cap_y=.001*abs(dy/norm)+.0102*abs(dx/norm)
        points[-1]=(points[-1][0],surface-cap_y-.002-center[1],points[-1][2])
    # These are the shared tangents of a piecewise Hermite interpolation
    # through the actual sections: adjacent center chords determine frames.
    result=[]
    for i,point in enumerate(points):
        before=points[i-1] if i else (0.,0.,0.)
        after=points[i+1] if i<3 else point
        tangent=tuple(b-a for a,b in zip(before,after))
        norm=math.sqrt(sum(v*v for v in tangent))
        result.append((point,tuple(v/norm for v in tangent)))
    return result


def _section(offset,direction):
    # Rotate an outward +X section onto its actual 3D center-path tangent.
    axis=(1.,0.,0.);v=_cross(axis,direction);c=_dot(axis,direction)
    first=_cross(v,offset);second=_cross(v,first)
    return tuple(offset[k]+first[k]+second[k]/(1+c) for k in range(3))


def _finger(co,center,length,angles,ring,palm,digit):
    if angles==CURLS['fist']:
        point,direction=_fist_path(center,length,palm,digit)[ring]
        widths=(1.06,1.08,1.04,.90)[digit]*(1.,.95,.92,.90)[ring]
        offset=(co[0]-center[0]-length*OPEN_RINGS[ring],
                (co[1]-center[1])*(.45,.85,.85,.85)[ring],
                (co[2]-center[2])*widths)
        offset=_section(offset,direction)
        return tuple(center[k]+point[k]+offset[k] for k in range(3))
    else:
        # Retain Flow's open handle channel and front stack; stagger the turn
        # slightly instead of making four identical long parallel bars.
        sweep,shorten,return_depth=angles;t=CURLED_RINGS[ring]
        sweep=math.radians(sweep+(-3,0,3,6)[digit])
        radius=length*shorten/sweep;angle=sweep*t
        px=radius*math.sin(angle);py=radius*(math.cos(angle)-1)-return_depth*t
        dy=-radius*sweep*math.sin(angle)-return_depth
        tangent=math.atan2(-dy,radius*sweep*math.cos(angle))
    x=co[0]-center[0]-length*OPEN_RINGS[ring]
    y=(co[1]-center[1])*.85*(1.,1.,.96,.92)[ring];z=co[2]
    if ring==3:
        # Move the silhouette vertices too: the old fillet vanished at both
        # Z extremes, leaving the visible transverse rail exactly unrounded.
        cap_z=(co[2]-center[2])/(.02075*.48)
        x+=.006*(1-.55*cap_z*cap_z)
        z=center[2]+(co[2]-center[2])*.97
    return (center[0]+px+x*math.cos(tangent)+y*math.sin(tangent),
            center[1]+py-x*math.sin(tangent)+y*math.cos(tangent),z)


def _cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def _dot(a,b):return sum(x*y for x,y in zip(a,b))


def _thumb(co,center,name,ring):
    # Oppose at the existing thumb base, including its first DIGIT ring.
    # The palm opening stays neutral. Locking this oblique ring previously
    # forced a giant bypass; then sampling control corners made a square rail.
    original=(.105,-.006,-.062);length=math.sqrt(_dot(original,original))
    axis=tuple(x/length for x in original);delta=tuple(a-b for a,b in zip(co,center))
    offset=tuple(x-original[k]*OPEN_RINGS[ring] for k,x in enumerate(delta))
    # Place actual sections on either side of the bend, rather than a single
    # 0->55% chord through it. The final short, tapered span rounds the cap.
    # Boxing keeps the proximal fold; its distal course settles back along X
    # and across +Z over the folded index/middle, not up into a pinch.
    # Flow hides the proximal bridge behind the upper curl, then presents
    # a short upright distal pad. Boxing tucks its bar toward the fist.
    points=(((0.,-.016,-.012),(-.024,-.063,.004),
             (-.004,-.110,-.001),(.004,-.111,.027)) if name=='grip' else
            ((0.,-.022,-.016),(-.005,-.048,-.018),
             (-.011,-.061,-.006),(-.018,-.070,.005)))
    point=tuple(c+v for c,v in zip(center,points[ring]))
    if ring==0:
        # Begin each fold in its FREE root section; Flow's lowered course
        # needs this turn rather than folding back over the old root plane.
        # The frozen palm panel is separate.
        direction=(0.,-.6,-.8) if name=='fist' else (0.,-.8,-.6)
    else:
        before=points[ring-1];after=points[ring+1] if ring<3 else points[ring]
        direction=tuple(b-a for a,b in zip(before,after))
        norm=math.sqrt(_dot(direction,direction));direction=tuple(v/norm for v in direction)
    # Rounded sections retain a substantial pad; the terminal ring is a small
    # clipped end of the pad, not a broad flat disk or a zero-width apex.
    angle=math.atan2(offset[1]/.025,offset[0]/.0325)
    radius=((.016,.010,.014,.008) if name=='grip' else (.020,.012,.010,.006))[ring]
    offset=(radius*math.cos(angle),radius*math.sin(angle),0.)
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
