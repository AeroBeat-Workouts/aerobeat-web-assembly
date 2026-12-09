"""2D concept finish of immutable existing GLB projections; no mesh creation/export."""
import json,struct,math,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
P=Path('design/ghosts/evidence/turnarounds-001')
S=P/'layout-003/attempt-003'
assert json.loads((S/'out/physical-return.json').read_text())['physicalReturn']
assert 'LOCAL_DRIVER_COLLECTED; run_exit=0' in (S/'local-return.txt').read_text()
r=next(x for x in json.loads((S/'out/cameras.json').read_text()) if x['asset']=='saber')
b=Path('assets/gameplay/0.0.13/flow-saber/flow-saber-v1.glb').read_bytes()
assert hashlib.sha256(b).hexdigest()==r['sha256']
n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);binary=b[28+n:]
def accessor(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt={5126:'f',5123:'H'}[a['componentType']]
 k=3 if a['type']=='VEC3' else 1;fmt='<'+dt*k;offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',struct.calcsize(fmt))
 return [struct.unpack_from(fmt,binary,offset+j*stride) for j in range(a['count'])]
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def unit(a):
 length=max(math.sqrt(dot(a,a)),1e-8);return [x/length for x in a]
primitives=[]
for mesh in g['meshes']:
 p=mesh['primitives'][0];w=[(2*x,-2*y,-2*z-.75) for x,y,z in accessor(p['attributes']['POSITION'])]
 norm=[(x,-y,-z) for x,y,z in accessor(p['attributes']['NORMAL'])];ids=[x[0] for x in accessor(p['indices'])]
 primitives.append((w,norm,[ids[j:j+3] for j in range(0,len(ids),3)],p['material']))
BG=(237,242,243);sheet=Image.new('RGB',(1536,1536),BG)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
f=ImageFont.truetype(fontpath,23);sm=ImageFont.truetype(fontpath,18)
pen=ImageDraw.Draw(sheet);pen.text((24,16),'SABER | ORTHOGRAPHIC CONCEPT / EXISTING-ASSET PROPORTIONS',font=f,fill='#243b43')
def rounded(x0,x1,z0,z1,rad):
 out=[]
 for cx,cz,start in [(x0+rad,z0+rad,180),(x1-rad,z0+rad,270),(x1-rad,z1-rad,0),(x0+rad,z1-rad,90)]:
  for k in range(25):
   a=math.radians(start+90*k/24);out.append((cx+rad*math.cos(a),cz+rad*math.sin(a)))
 return out
def clip_left(points,limit):
 out=[]
 for p,q in zip(points[-1:]+points[:-1],points):
  a,b=p[0]>=limit,q[0]>=limit
  if a!=b:
   t=(limit-p[0])/(q[0]-p[0]);out.append((limit,p[1]+t*(q[1]-p[1])))
  if b:out.append(q)
 return out
L=unit([-.65,-1,.25])
for i,v in enumerate(r['views']):
 basis=v['pixelProjectionBasis'];o=basis['origin'];M=[[basis[k][j]-o[j] for j in (0,1)] for k in ['X','Y','Z']]
 cam=unit(v['camera']);H=unit([a+b for a,b in zip(L,cam)])
 panel=Image.new('RGBA',(512,704),BG);pixels=panel.load();zbuffer=[-1e9]*(512*704)
 def project(x,y,z):return tuple(o[j]+sum(p*M[k][j] for k,p in enumerate((x,y,z))) for j in (0,1))
 for w,norm,tri,mat in primitives:
  xy=[project(*p) for p in w];depth=[dot(p,cam) for p in w]
  for ids in tri:
   a,c,d=[xy[k] for k in ids];lo=[max(0,math.floor(min(xy[k][j] for k in ids))) for j in (0,1)];hi=[min(limit,math.ceil(max(xy[k][j] for k in ids))) for j,limit in enumerate((511,703))]
   den=(c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1])
   if abs(den)<1e-8:continue
   for py in range(lo[1],hi[1]+1):
    for px in range(lo[0],hi[0]+1):
     xx,yy=px+.5,py+.5
     u=((c[1]-d[1])*(xx-d[0])+(d[0]-c[0])*(yy-d[1]))/den
     vv=((d[1]-a[1])*(xx-d[0])+(a[0]-d[0])*(yy-d[1]))/den;bc=(u,vv,1-u-vv)
     if min(bc)<-1e-6:continue
     zz=sum(bc[j]*depth[k] for j,k in enumerate(ids));index=py*512+px
     if zz<=zbuffer[index]:continue
     N=unit([sum(bc[j]*norm[k][axis] for j,k in enumerate(ids)) for axis in range(3)])
     world=[sum(bc[j]*w[k][axis] for j,k in enumerate(ids)) for axis in range(3)]
     # Smooth 2D illustration highlights only; immutable source silhouette/mesh stays unchanged.
     if mat or abs(N[2])<.1:N=unit([world[0],world[1],0])
     diff=max(dot(N,L),0);spec=max(dot(N,H),0)**40;base=[.50,.90,.92] if mat else [.88,.91,.91]
     if not mat:
      if world[1]<-.02 and (world[0]/.035)**8+((world[2]+.573)/.132)**8<1:base=[.15,.20,.22]
      if -.417<world[2]<-.397:base=[.31,.77,.79]
     illumination=(.95+.05*diff) if mat else (.76+.23*diff)
     pixels[px,py]=tuple(int(255*min(1,max(0,c*illumination+.45*spec))) for c in base)+(255,);zbuffer[index]=zz
 # Disclosed 2D strap drawing, same projection as the existing source, not a new mesh.
 radius=.06;z0=-.72;outer=clip_left(rounded(.045,.265,z0,z0+.30,.055),radius);inner=rounded(.075,.235,z0+.03,z0+.27,.025)
 art=Image.new('RGBA',panel.size);ap=ImageDraw.Draw(art);label=v['label']
 if label in ('SIDE','TOP'):
  pts=([( .265,-.004,z0),(.265,.004,z0),(.265,.004,z0+.30),(.265,-.004,z0+.30)] if label=='SIDE' else [(.06,-.004,z0+.30),(.265,-.004,z0+.30),(.265,.004,z0+.30),(.06,.004,z0+.30)])
  ap.polygon([project(*p) for p in pts],fill='#334e55')
 else:
  y=.004 if label=='BACK' else -.004
  edge=[project(x,y,z) for x,z in outer];hole=[project(x,y,z) for x,z in inner]
  ap.polygon(edge,fill='#334e55');ap.polygon(hole,fill=(0,0,0,0));ap.line(edge+[edge[0]],fill='#6a999f',width=1);ap.line(hole+[hole[0]],fill='#22373d',width=1)
 panel=Image.alpha_composite(panel,art);x,y=i%3*512,64+i//3*736;sheet.paste(panel.convert('RGB'),(x,y))
 pen.text((x+18,y+6),'3/4' if label=='3q' else label,font=f,fill='#243b43')
notes=['1.500 WU configured total','0.360 hilt / 1.140 blade + tip','Source 0.750 asset units x2','400 pixels/WU, every view','','Strap clear 0.24 along hilt','x 0.16 outward WU; band0.03','2D concept; thickness0.008WU','Hand envelope .219x.234x.143','','WU are not automatically metres','Proposed fit, NOT fit approval','No new model / runtime changes']
for j,line in enumerate(notes):pen.text((1040,842+j*31),line,font=sm,fill='#243b43')
pen.line((1040,1320,1240,1320),fill='#243b43',width=3);pen.text((1040,1332),'0.5 WU | common scale',font=sm,fill='#243b43')
pen.text((1040,1400),'Finish: pearl / aqua / charcoal',font=sm,fill='#243b43');pen.text((1040,1430),'REFERENCE ART — FOR REVIEW',font=sm,fill='#243b43')
sheet.save(P/'saber-turnaround.png');print('SABER_2D_CONCEPT_READY',P/'saber-turnaround.png')
