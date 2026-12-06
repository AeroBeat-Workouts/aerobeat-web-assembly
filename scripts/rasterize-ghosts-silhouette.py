#!/usr/bin/env python3
"""Orthographic CPU triangle raster of ACTUAL production LBS vertices; no image warp/model stand-in."""
import argparse
import json
import math
from pathlib import Path
from itertools import product
from PIL import Image, ImageDraw


def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def ray(origin,direction,triangle):
    a,b,c=triangle; e1,e2=sub(b,a),sub(c,a); p=cross(direction,e2); d=dot(e1,p)
    if abs(d)<1e-9: return None
    t=sub(origin,a); u=dot(t,p)/d
    if u<0 or u>1: return None
    q=cross(t,e1); v=dot(direction,q)/d
    if v<0 or u+v>1: return None
    distance=dot(e2,q)/d
    return distance if distance>1e-7 else None


def contact_cells(box):
    # Pad both indexed/query bounds conservatively. The original1e-6 AABB
    # predicate below remains authoritative; floor also handles negative cells.
    return product(*(range(math.floor((lo-1e-6)/.1),
                           math.floor((hi+1e-6)/.1)+1) for lo,hi in box))


def contact_grid(triangles):
    grid={}
    for index,(_,_,box) in enumerate(triangles):
        for cell in contact_cells(box): grid.setdefault(cell,[]).append(index)
    return grid


def contact_candidates(box,grid):
    # One pair only, in its original trunk order, even across multiple cells.
    return sorted({index for cell in contact_cells(box) for index in grid.get(cell,())})


def contacts(vertices,indices,labels):
    """Actual nonadjacent triangle crossings + torso-part ray containment diagnostics."""
    groups={i:[] for i in range(16)}
    for n in range(0,len(indices),3):
        ids=indices[n:n+3]; group=max(set(labels[i] for i in ids),key=lambda g:sum(labels[i]==g for i in ids))
        tri=[vertices[i] for i in ids]; box=[(min(p[k] for p in tri),max(p[k] for p in tri)) for k in range(3)]
        groups[group].append((ids,tri,box))
    grids={trunk:contact_grid(groups[trunk]) for trunk in [2,3]}
    findings=[]
    for limb in [11,12,14,15]:
        for trunk in [2,3]:
            crossing=0
            for ids,a,boxa in groups[limb]:
                for index in contact_candidates(boxa,grids[trunk]):
                    other,b,boxb=groups[trunk][index]
                    if set(ids)&set(other) or any(x[1]<y[0]-1e-6 or y[1]<x[0]-1e-6 for x,y in zip(boxa,boxb)): continue
                    found=False
                    for source,target in [(a,b),(b,a)]:
                        for k in range(3):
                            delta=sub(source[(k+1)%3],source[k]); hit=ray(source[k],delta,target)
                            if hit is not None and hit<1-1e-7: found=True;break
                        if found:break
                    crossing+=int(found)
            ids=set(i for face,_,_ in groups[limb] for i in face)
            center=[sum(vertices[i][k] for i in ids)/len(ids) for k in range(3)] if ids else None
            containing=False
            if center and groups[trunk]:
                bounds=[(min(p[k] for _,tri,_ in groups[trunk] for p in tri),max(p[k] for _,tri,_ in groups[trunk] for p in tri)) for k in range(3)]
                if all(lo+1e-5<center[k]<hi-1e-5 for k,(lo,hi) in enumerate(bounds)):
                    hits={round(t,6) for _,tri,_ in groups[trunk] if (t:=ray(center,(1,.000031,.000047),tri)) is not None}
                    containing=len(hits)%2==1
            if crossing or containing: findings.append({'limb_joint':limb,'torso_joint':trunk,'nonadjacent_triangle_crossings':crossing,'centroid_ray_containment_candidate':containing})
    return {'tested_pairs':'forearm/hand joints11,12,14,15 versus torso/hips2,3; adjacent faces excluded','findings':findings,'no_detected_unintended_contacts':not findings,'limitations':'Torso partition ray containment is diagnostic; seam/open-part ambiguity requires visual review. Shoulder attachments/leg-pelvis joins are intentionally not forbidden pairs.'}


def render(mesh,out):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    camera=mesh['camera']; assert camera['width']==camera['height']==1024
    assert camera['position'][0:2]==camera['target'][0:2], 'Locked front orthographic camera only'
    vertices=[mesh['positions'][i:i+3] for i in range(0,len(mesh['positions']),3)]
    assert all(math.isfinite(v) for p in vertices for v in p)
    scale=1024/(2*camera['orthoHeight']);cx,cy=camera['target'][:2]
    projected=[(512+(x-cx)*scale,512-(y-cy)*scale) for x,y,z in vertices]
    body=Image.new('L',(1024,1024));draw=ImageDraw.Draw(body)
    for i in range(0,len(mesh['indices']),3):draw.polygon([projected[k] for k in mesh['indices'][i:i+3]],fill=255)
    equipment=Image.new('L',(1024,1024));draw=ImageDraw.Draw(equipment)
    for part in mesh.get('equipment',[]):
        points=[(512+(part['positions'][i]-cx)*scale,512-(part['positions'][i+1]-cy)*scale) for i in range(0,len(part['positions']),3)]
        for i in range(0,len(part['indices']),3):draw.polygon([points[k] for k in part['indices'][i:i+3]],fill=255)
    from PIL import ImageChops
    person=ImageChops.lighter(body,equipment)
    body.save(out/'body-mask.png');equipment.save(out/'equipment-mask.png');person.save(out/'render-mask.png')
    actual=Image.new('RGB',(1024,1024));actual.paste((160,240,255),(0,0),person);actual.save(out/'render.png')
    diagnostic=contacts(vertices,mesh['indices'],mesh['labels'])
    diagnostic.update({'mode':mesh['mode'],'renderer':'CPU raster of actual production skinned triangles; not particle coverage','camera':camera,'profile':mesh['profile'],'production_skin_source':mesh['source'],'equipment':'Flow excluded. Boxing actual production sphere-gloves/cylinder-cuffs included; body/equipment masks retained separately.','pixel_processing':'No resize, dilation, erosion, inflation, blur or image warp. Pillow triangle scan conversion only.'})
    (out/'render.json').write_text(json.dumps(diagnostic,indent=2)+'\n')
    return diagnostic


def main():
    p=argparse.ArgumentParser(description=__doc__);source=p.add_mutually_exclusive_group(required=True);source.add_argument('--mesh');source.add_argument('--capture-image');p.add_argument('--contacts-only',action='store_true');p.add_argument('--out',required=True);a=p.parse_args()
    if a.contacts_only:
        mesh=json.loads(Path(a.mesh).read_text());values=mesh['diagnosticSkinnedPositions'];vertices=[values[i:i+3] for i in range(0,len(values),3)]
        result=contacts(vertices,mesh['indices'],mesh['labels']);result['scope']='CPU3D diagnostic of actual uploaded production mesh/palette, not binding image acceptance';out=Path(a.out);out.mkdir(parents=True,exist_ok=True);(out/'contacts.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
    elif a.capture_image:
        image=Image.open(a.capture_image).convert('RGB');assert image.size==(1024,1024)
        colors=set(image.getdata());assert colors<={(0,0,0),(255,255,255)}, 'Solid GPU diagnostic must be exact unlit white/black; no adaptive threshold'
        out=Path(a.out);out.mkdir(parents=True,exist_ok=True);image.convert('L').save(out/'render-mask.png')
        print(json.dumps({'gpu_binary_colors':sorted(colors),'mask':'render-mask.png','processing':'Direct white/black channel extraction; no threshold/morphology'}))
    else: print(json.dumps(render(json.loads(Path(a.mesh).read_text()),a.out)))
if __name__=='__main__':main()
