"""Read-only CPU plane intersections of actual canonical .9 PLYs; no Blender.
No mesh is exported or edited. Polygon clipping below measures retained topology
only, NOT native cut/attachment/art acceptance.
"""
import argparse,json,struct
from pathlib import Path
from collections import Counter,defaultdict

def load(path):
    data=path.read_bytes();header,body=data.split(b'end_header\n',1);lines=header.decode().splitlines()
    assert 'format binary_little_endian 1.0' in lines
    nv=int(next(x.split()[-1] for x in lines if x.startswith('element vertex ')))
    nf=int(next(x.split()[-1] for x in lines if x.startswith('element face ')))
    vertices=list(struct.iter_unpack('<3f',body[:nv*12]));faces=[]
    for n,a,b,c in struct.iter_unpack('<B3i',body[nv*12:]):
        assert n==3;faces.append((a,b,c))
    assert len(faces)==nf
    return vertices,faces

def section(vertices,faces,cut):
    points={};adj=defaultdict(list)
    for face in faces:
        crossing=[]
        for a,b in zip(face,face[1:]+face[:1]):
            va,vb=vertices[a],vertices[b]
            if (va[0]<cut)!=(vb[0]<cut):
                edge=tuple(sorted((a,b)));t=(cut-va[0])/(vb[0]-va[0])
                points[edge]=(cut,va[1]+t*(vb[1]-va[1]),va[2]+t*(vb[2]-va[2]));crossing.append(edge)
        if crossing:
            assert len(crossing)==2
            a,b=crossing;adj[a].append(b);adj[b].append(a)
    assert all(len(v)==2 for v in adj.values())
    remaining=set(adj);loops=[]
    while remaining:
        start=next(iter(remaining));previous=None;current=start;ordered=[]
        while True:
            ordered.append(points[current]);remaining.remove(current)
            choices=adj[current];following=choices[0] if choices[0]!=previous else choices[1]
            previous,current=current,following
            if current==start:break
        signed=sum(a[1]*b[2]-b[1]*a[2] for a,b in zip(ordered,ordered[1:]+ordered[:1]))/2
        loops.append({'vertices':len(ordered),'areaYZ':abs(signed),
            'vertexMean':[sum(p[i] for p in ordered)/len(ordered) for i in range(3)],
            'bounds':[[min(p[i] for p in ordered) for i in range(3)],[max(p[i] for p in ordered) for i in range(3)]]})
    return {'cutX':cut,'loops':len(loops),'sections':loops}

def retained(vertices,faces,left,right):
    edges=Counter();used=set();count=0
    for face in faces:
        xs=[vertices[i][0] for i in face]
        if min(xs)>left or max(xs)<right:continue
        poly=[('v',i) for i in face]
        if max(xs)>left or min(xs)<right:
            assert not (max(xs)>left and min(xs)<right)
            cut=left if max(xs)>left else right;sign=1 if cut==left else -1;poly=[]
            for a,b in zip(face,face[1:]+face[:1]):
                ina=sign*(vertices[a][0]-cut)<=0;inb=sign*(vertices[b][0]-cut)<=0
                if ina:poly.append(('v',a))
                if ina!=inb:poly.append(('edge',min(a,b),max(a,b),sign))
        if len(poly)<3:continue
        count+=1;used.update(poly)
        for a,b in zip(poly,poly[1:]+poly[:1]):edges[tuple(sorted((a,b)))]+=1
    adj=defaultdict(list)
    for a,b in edges:adj[a].append(b);adj[b].append(a)
    remaining=set(used);components=0
    while remaining:
        components+=1;stack=[remaining.pop()]
        while stack:
            for v in adj[stack.pop()]:
                if v in remaining:remaining.remove(v);stack.append(v)
    chi=len(used)-len(edges)+count
    return {'measurementOnly':True,'vertices':len(used),'edges':len(edges),'polygons':count,
            'connectedComponents':components,'boundaryEdges':sum(n==1 for n in edges.values()),
            'overfullEdges':sum(n>2 for n in edges.values()),'eulerCharacteristic':chi,
            'retainedGenusWithTwoBoundaryLoops':(2-2-chi)/2}

def main():
    p=argparse.ArgumentParser();p.add_argument('body',type=Path);p.add_argument('--left',type=float);p.add_argument('--right',type=float);p.add_argument('--output',type=Path)
    args=p.parse_args();result={'bodyDirectory':str(args.body),'sourceFilesUnchanged':True,'nativeAttachment':'NOT RUN','lods':{}}
    for label in ('high','low'):
        vertices,faces=load(args.body/(label+'-body.ply'))
        if args.left is None:
            arm=[f for f in faces if any(abs(vertices[i][0])>1.05 for i in f)]
            rows={}
            for sign in (1,-1):
                rows[str(sign)]=[section(vertices,arm,sign*(1.15+i*.01+.000137)) for i in range(46)]
            result['lods'][label]={'vertices':len(vertices),'triangles':len(faces),'profiles':rows}
        else:
            result['lods'][label]={'vertices':len(vertices),'triangles':len(faces),
                'Left':section(vertices,faces,args.left),'Right':section(vertices,faces,args.right),
                'retainedBody':retained(vertices,faces,args.left,args.right)}
    text=json.dumps(result,indent=2)+'\n'
    if args.output:
        assert not args.output.exists(),'Keep previous measurement output'
        args.output.write_text(text)
    print(text)
if __name__=='__main__':main()
