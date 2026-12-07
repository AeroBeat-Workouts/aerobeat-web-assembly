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


def _finger(co,center,length,angles,ring):
    # A continuous centerline replaces the three long straight hinge runs.
    # Re-spacing existing rings samples the round turn instead of a square loop.
    sweep,shorten,return_depth=angles;t=CURLED_RINGS[ring]
    sweep=math.radians(sweep);radius=length*shorten/sweep;angle=sweep*t
    px=radius*math.sin(angle);py=radius*(math.cos(angle)-1)-return_depth*t
    # Use the actual curve tangent for each entire ring, not per-corner hinges.
    tangent=math.atan2(radius*sweep*math.sin(angle)+return_depth,
                       radius*sweep*math.cos(angle))
    x=co[0]-center[0]-length*OPEN_RINGS[ring];y=(co[1]-center[1])*.85
    return (center[0]+px+x*math.cos(tangent)+y*math.sin(tangent),
            center[1]+py-x*math.sin(tangent)+y*math.cos(tangent),co[2])


def _cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def _dot(a,b):return sum(x*y for x,y in zip(a,b))


def _thumb(co,center,name,ring):
    if ring==0:return co  # Retain the entire original thumb-root ring exactly.
    # Start at the exact old root, clear its -Z side, then oppose on the
    # EXTERNAL (-Y) face of the curls. Old negative pitches went toward +Y
    # and most of the old path stayed +X: the visible straight thumb bar.
    original=(.105,-.006,-.062);length=math.sqrt(_dot(original,original))
    axis=tuple(x/length for x in original);delta=tuple(a-b for a,b in zip(co,center))
    offset=tuple(x-original[k]*OPEN_RINGS[ring] for k,x in enumerate(delta))
    # The fixed oblique root has a wide axial overhang: the first moving
    # ring must clear it on -Z BEFORE turning under/across the index finger.
    # An early Bezier turn crossed both this root and the index on actual003.
    p0=tuple(c+.12*v for c,v in zip(center,original))
    p1=tuple(c+v for c,v in zip(center,(.075,-.020,-.070)))
    p2=tuple(c+v for c,v in zip(center,(.085,-.125,-.025)))
    end=(.055,-.120,.050) if name=='grip' else (.025,-.120,.078)
    p3=tuple(c+v for c,v in zip(center,end))
    point=(p0,p1,p2,p3)[ring]
    before,after=((p0,p2),(p1,p3),(p2,p3))[ring-1]
    direction=tuple(b-a for a,b in zip(before,after))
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


def update_existing(obj,generator,parameters):
    """Replace saved003 curls from its neutral Basis, NEVER from mixed keys.

    Caller owns pose/export. Base vertices, palm attachment rows, thumb-root
    rings, weights and all non-digit coordinates are read-only here.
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
    # Reject unexpected old non-hand edits rather than laundering them into a
    # newly authored key. Fixed thumb roots are identified by zero new delta.
    fixed={i for i in digits if all(values[i]==positions[i] for values in targets.values())}
    for name,values in targets.items():
        key=keys.key_blocks[name]
        if key.relative_key!=basis:raise ValueError('Hand target must be relative to Basis')
        if any(tuple(v.co)!=positions[i] for i,v in enumerate(key.data) if i not in digits or i in fixed):
            raise ValueError('Existing key changed non-digits or fixed thumb roots')
    for name,values in targets.items():
        key=keys.key_blocks[name];key.value=0.
        for i in digits: key.data[i].co=values[i]
        if any(tuple(v.co)!=positions[i] for i,v in enumerate(key.data) if i not in digits or i in fixed):
            raise ValueError('Updated key escaped digits or fixed thumb roots')
    if [tuple(v.co) for v in basis.data]!=positions or [tuple(v.co) for v in obj.data.vertices]!=positions:
        raise ValueError('Neutral Basis/base changed')
    return {'targets':['grip','fist'],'digitVertices':len(digits),
            'editedRowsPerTarget':len(digits)-len(fixed),'fixedThumbRootVertices':len(fixed),
            'outsideDigitVerticesUnchanged':len(positions)-len(digits),
            'anchors':anchors,'modeWeights':MODE_WEIGHTS,'newBones':0,'source':'neutral Basis'}


def select_mode(meshes,name):
    for obj in meshes.values():
        for target,value in zip(('grip','fist'),MODE_WEIGHTS[name]):obj.data.shape_keys.key_blocks[target].value=value
