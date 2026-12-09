#!/usr/bin/env python3
"""Deterministic 2D paint on immutable existing glove triangles; no mesh output.
Uses the exact native world transform and pixel camera bases. CPU/Pillow only.
"""
import hashlib, json, math, struct
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/turnarounds-001'
GUIDE = OUT / 'layout-003/attempt-003/out'
SOURCE = ROOT / 'assets/gameplay/0.0.13/boxing-glove/boxing-glove-v1.glb'
BG = (239, 244, 246)

def unit(v):
    l = math.sqrt(sum(a*a for a in v)) or 1
    return tuple(a/l for a in v)

def dot(a,b): return sum(x*y for x,y in zip(a,b))

def load_source():
    data = SOURCE.read_bytes()
    n = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+n]); binary = data[28+n:]
    def accessor(i):
        a = doc['accessors'][i]; b = doc['bufferViews'][a['bufferView']]
        count = {'SCALAR':1,'VEC3':3}[a['type']]
        fmt = {5126:'f',5123:'H'}[a['componentType']]
        size = struct.calcsize('<'+fmt*count)
        start = b.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from('<'+fmt*count,binary,start+k*b.get('byteStride',size)) for k in range(a['count'])]
    primitive = doc['meshes'][0]['primitives'][0]
    return accessor(primitive['attributes']['POSITION']), accessor(primitive['attributes']['NORMAL']), [a[0] for a in accessor(primitive['indices'])]

def paint(view, record, positions, normals, indices):
    matrix = record['rootMatrix']
    # Blender's glTF importer maps glTF XYZ to Blender X,-Z,Y.
    p = [(a,-c,b) for a,b,c in positions]
    p = [tuple(sum(matrix[i][j]*v[j] for j in range(3))+matrix[i][3] for i in range(3)) for v in p]
    n = [unit((a/matrix[0][0], -b/abs(matrix[1][2]), -c/matrix[2][1])) for a,b,c in normals]
    basis = view['pixelProjectionBasis']; origin=basis['origin']
    axes = [[basis[k][j]-origin[j] for j in range(2)] for k in ['X','Y','Z']]
    screen = [(origin[0]+sum(v[k]*axes[k][0] for k in range(3)), origin[1]+sum(v[k]*axes[k][1] for k in range(3))) for v in p]
    facing=unit(view['camera']); depths=[dot(v,facing) for v in p]
    w,h=512,704; depth=[-1e9]*(w*h); points=[None]*(w*h); norms=[None]*(w*h)
    for t in range(0,len(indices),3):
        ids=indices[t:t+3]; a,b,c=[screen[i] for i in ids]
        den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-7: continue
        for y in range(max(0,math.floor(min(a[1],b[1],c[1]))),min(h,math.ceil(max(a[1],b[1],c[1])))):
            for x in range(max(0,math.floor(min(a[0],b[0],c[0]))),min(w,math.ceil(max(a[0],b[0],c[0])))):
                u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den
                v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den; q=1-u-v
                if min(u,v,q)<-1e-6: continue
                weights=(u,v,q); d=sum(weights[k]*depths[ids[k]] for k in range(3)); index=y*w+x
                if d<=depth[index]: continue
                depth[index]=d
                points[index]=tuple(sum(weights[k]*p[ids[k]][j] for k in range(3)) for j in range(3))
                norms[index]=unit(tuple(sum(weights[k]*n[ids[k]][j] for k in range(3)) for j in range(3)))
    image=Image.new('RGB',(w,h),BG); pixels=image.load(); mask=Image.new('L',(w,h)); mp=mask.load()
    light=unit((-.45,-.65,.85)); half=unit(tuple(light[i]+facing[i] for i in range(3)))
    colors={'pearl':(232,241,244),'aqua':(93,190,195),'charcoal':(43,59,66)}
    stats={'pearl':0,'aqua':0,'charcoal':0,'medallion':0}
    for index,point in enumerate(points):
        if point is None: continue
        x,y,z=point; normal=norms[index]; material='pearl'; med=False
        # One circumferential cuff stripe, not separate per-view ornaments.
        if -.126 < z < -.115: material='aqua'
        if z<-.153: material='charcoal'
        # Palm-only inset, plus a small thumb-root recess. Nothing on dorsal crown.
        palm=((x+.018)/.073)**2+((z+.015)/.080)**2
        if y>.025 and palm<1 and z>-.092: material='charcoal'
        groove=.105-.018*((z+.010)/.075)**2
        groove_width=.004*max(0,1-((z+.010)/.075)**2)
        if abs(x-groove)<groove_width and -.080<z<.060 and y<.035: material='charcoal'
        radius=math.sqrt((x+.027)**2+(z-.025)**2)
        if radius<.034 and y<-.038 and normal[1]<-.2:
            material='aqua'; med=True
        base=colors[material]
        diffuse=.84+.14*max(0,dot(normal,light))+.02*max(0,normal[2])
        shine=30*max(0,dot(normal,half))**35
        if med:
            # Pearl rim and broad glossy lens, painted on the same surface only.
            if radius>.0315: base=(165,219,221)
            shine+=45*math.exp(-(((x+.038)/.012)**2+((z-.039)/.016)**2))
            if ((x+.038)/.0045)**2+((z-.039)/.009)**2<1:
                base=(231,252,252)
            stats['medallion']+=1
        rgb=tuple(max(0,min(255,round(v*diffuse+shine))) for v in base)
        px=index%w; py=index//w; pixels[px,py]=rgb;mp[px,py]=255; stats[material]+=1
    # Keep the original native raster silhouette exactly (including antialias).
    native=Image.open(GUIDE/f"glove-{view['label']}.png").convert('RGB')
    native_mask=ImageChops.difference(native,Image.new('RGB',native.size,native.getpixel((0,0)))).convert('L').point(lambda a:255 if a>7 else 0)
    # Only connected exterior is background: native noisy shadow pixels may
    # match the background colour inside the object and must NOT punch holes.
    ImageDraw.floodfill(native_mask,(0,0),128)
    native_mask=native_mask.point(lambda a:0 if a==128 else 255)
    # Fill the subpixel native fringe from nearest painted pixel, never rescale.
    from PIL import ImageFilter
    expanded=image.filter(ImageFilter.MinFilter(3))
    image=Image.composite(image,expanded,mask)
    image=Image.composite(image,Image.new('RGB',(w,h),BG),native_mask)
    print(view['label'],stats,'native bbox',native_mask.getbbox())
    return image

def main():
    record=next(a for a in json.loads((GUIDE/'cameras.json').read_text()) if a['asset']=='glove')
    before=hashlib.sha256(SOURCE.read_bytes()).hexdigest(); assert before==record['sha256']
    positions,normals,indices=load_source()
    sheet=Image.new('RGB',(1536,1536),BG); d=ImageDraw.Draw(sheet)
    fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    def font(size): return ImageFont.truetype(fontpath,size)
    d.text((44,26),'GLOVE / PEARL + AQUA',font=font(34),fill=(29,60,73))
    d.text((45,75),'005  /  Deterministic concept finish  /  Existing camera projections',font=font(18),fill=(76,100,110))
    for i,view in enumerate(record['views']):
        image=paint(view,record,positions,normals,indices)
        ox=(i%3)*512; oy=112 if i<3 else 816
        # 512x704 native panels pasted 1:1; all five remain 1500 px/WU.
        sheet.paste(image,(ox,oy))
        d.text((ox+30,oy+24),view['label'].upper() if i!=4 else '3/4',font=font(23),fill=(36,75,88))
        sub={'FRONT':'Dorsal / one medallion','SIDE':'Thumb side','BACK':'Palm / no medallion','TOP':'Closed knuckle / end-on','3q':'Dorsal + thumb / same object'}
        d.text((ox+30,oy+57),sub[view['label']],font=font(16),fill=(92,115,122))
    x=1055; y=866
    lines=['DESIGN ENVELOPE','0.280 W x 0.320 H','x 0.190 D WU','','Frozen hand envelope:','0.219337 x 0.233544','x 0.143041 WU','','Pearl-white padded shell','Aqua cuff + ONE dorsal lens','Charcoal palm / thumb recess','','1500 px / WU in EVERY view','WU are not metres.','Envelope proposal only;','NOT a posed-fit proof.','','Reference approval pending.','No new geometry / no export.']
    for line in lines:
        d.text((x,y),line,font=font(19 if line=='DESIGN ENVELOPE' else 17),fill=(42,77,89));y+=27
    y=1436;d.line((x,y,x+150,y),fill=(42,77,89),width=3)
    for tick in [x,x+75,x+150]: d.line((tick,y-8,tick,y+8),fill=(42,77,89),width=2)
    d.text((x,y+15),'0.1 WU = 150 px',font=font(18),fill=(42,77,89))
    sheet.save(OUT/'glove-turnaround.png')
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()==before
    print('Saved 1536-square sheet; source GLB unchanged:',before)

if __name__=='__main__': main()
