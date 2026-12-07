"""Static additive curls of the existing R7 digits; no bones or base-mesh edits.

The authored open palm lies in XZ, fingers point outward (+/-X), palm faces
-Y, thumb starts at -Z. Use the SAME hand generator as hands002 to identify
only its actual digit vertices, never a broad body-space deformation field.
"""
import math
import struct

MODE_WEIGHTS={'Neutral':(0.,0.),'Flow':(1.,0.),'Boxing':(0.,1.)}
# MCP/PIP/DIP flexion, radians converted below. These are sculpt parameters,
# not extra skeleton joints. Grip leaves handle space; fist closes to the palm.
CURLS={'grip':(50,85,45),'fist':(55,110,90)}
OPEN_RINGS=(.12,.78,.94,1.)
CURLED_RINGS=(.18,.43,.77,1.)


def _f32(co):return struct.pack('<3f',*co)


def _finger(co,center,length,angles,ring):
    # The original rings are uneven (.12/.78/.94/1). Reseat those SAME rings
    # around the anatomical hinges; otherwise one long face bridges both bends.
    distance=length*CURLED_RINGS[ring];cursor=0.;px=py=angle=0.
    for fraction,degrees in zip((.43,.34,.23),angles):
        angle+=math.radians(degrees)
        extent=length*fraction;part=max(0.,min(distance-cursor,extent))
        px+=part*math.cos(angle);py-=part*math.sin(angle);cursor+=extent
        if distance<=cursor+1e-10:break
    # Whole-ring bisector frames avoid sending opposite ring corners through
    # different hinge transforms. Cross-section radius and blunt caps survive.
    a,b,c=(math.radians(v) for v in angles)
    angle=(a,a+b/2,a+b+c/2,a+b+c)[ring]
    x=co[0]-center[0]-length*OPEN_RINGS[ring];y=co[1]-center[1]
    return center[0]+px+x*math.cos(angle)+y*math.sin(angle),center[1]+py-x*math.sin(angle)+y*math.cos(angle),co[2]


def _cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def _dot(a,b):return sum(x*y for x,y in zip(a,b))


def _thumb(co,center,name,ring):
    if ring==0:return co  # Retain the entire original thumb-root ring exactly.
    # Clear the palm along the ORIGINAL outward thumb root before opposing.
    # Turning its fixed side-root straight inward folds its web through palm.
    # Then sweep over the curled index, not through the palm/finger surface.
    original=(.105,-.006,-.062);length=math.sqrt(_dot(original,original))
    axis=tuple(x/length for x in original);delta=tuple(a-b for a,b in zip(co,center))
    along=length*(.12,.66,.88,1.)[ring]
    offset=tuple(x-original[k]*OPEN_RINGS[ring] for k,x in enumerate(delta))
    yaw1,yaw2=(-12,55) if name=='grip' else (-20,75)
    def tangent(yaw,pitch):
        yaw,pitch=math.radians(yaw),math.radians(pitch)
        return (math.cos(pitch)*math.cos(yaw),-math.sin(pitch),math.cos(pitch)*math.sin(yaw))
    segments=((.24,axis),(.42,tangent(yaw1,-12)),(.34,tangent(yaw2,-8)))
    point=list(center);cursor=0.;direction=axis
    for fraction,direction in segments:
        part=max(0.,min(along-cursor,length*fraction))
        point=[p+part*v for p,v in zip(point,direction)];cursor+=length*fraction
        if along<=cursor+1e-10:break
    if ring==1:
        direction=tuple(a+b for a,b in zip(segments[1][1],segments[2][1]))
        norm=math.sqrt(_dot(direction,direction));direction=tuple(v/norm for v in direction)
    if ring:
        # The open thumb was extruded diagonally from an X-wide side panel.
        # Its old ring is oblique, not a perpendicular cylinder cross-section.
        # Keep the root ring exact; remove that axial overhang on bent rings
        # so successive curled sections cannot fold through one another.
        axial=_dot(offset,axis);offset=tuple(a-axial*b for a,b in zip(offset,axis))
    # Minimal rotation taking the old thumb axis to its new segment tangent.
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
        for i,v in enumerate(source[16:],16):
            matches=lookup.get(_f32(v),[])
            if len(matches)!=1:raise ValueError(f'{side} hands002 vertex {i} not uniquely present in actual input')
            index=matches[0];hands.add(index)
            if i<48:continue
            digits.add(index)
            if 176<=i<184:continue  # Keep input float32 root coordinates verbatim.
            if i<176:
                digit=(i-48)//32;panel=2*digit
                root=[source[32+panel],source[32+panel+1],source[40+panel],source[40+panel+1]]
                center=tuple(sum(local(v)[k] for v in root)/4 for k in range(3))
            else:
                root=[source[16],source[32],source[40],source[24]]
                center=tuple(sum(local(v)[k] for v in root)/4 for k in range(3))
            for name,angles in CURLS.items():
                point=_finger(local(v),center,parameters['finger_lengths'][digit],angles,((i-48)%32)//8) if i<176 else _thumb(local(v),center,name,(i-176)//8)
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


def select_mode(meshes,name):
    for obj in meshes.values():
        for target,value in zip(('grip','fist'),MODE_WEIGHTS[name]):obj.data.shape_keys.key_blocks[target].value=value
