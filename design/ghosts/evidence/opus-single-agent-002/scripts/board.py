# Final comparison board: reference vs model (front/side/3-4/back), game LOD, cage wire, progress.
from PIL import Image, ImageDraw
E='design/ghosts/evidence/opus-single-agent-001/'; F=E+'iter/final/'
def L(p): return Image.open(p).convert('RGB')
def crop(im): return im.crop((134,24,634,768))   # 500x744 body crop of 768 renders
ref=L(E+'ref/front.png').resize((768,768))
cells=[
 [(crop(ref),'REFERENCE trial-012 front (concept B, approved)'),(crop(L(F+'overlay.png')),'overlay: red=model extra, blue=model missing'),(crop(L(F+'front.png')),'model front (subd 2)'),(crop(L(F+'game/front.png')),'GAME mesh front (6,608 tris)')],
 [(crop(L(F+'side.png')),'model side (depth inferred)'),(crop(L(F+'tq.png')),'model 3/4'),(crop(L(F+'back.png')),'model back'),(crop(L(F+'game/tq.png')),'GAME mesh 3/4')],
 [(crop(L(F+'wire/front.png')),'cage + edge loops, front'),(crop(L(F+'wire/side.png')),'cage side'),(crop(L(F+'wire/tq.png')),'cage 3/4'),(crop(L(F+'game/side.png')),'GAME mesh side')],
]
W,H,T=500,744,26
b=Image.new('RGB',(W*4,(H+T)*3+40),(12,12,14)); d=ImageDraw.Draw(b)
d.text((10,10),'AeroBeat ghost male base — opus-single-agent-001 (one agent, live Blender). Front silhouette IoU vs reference 0.871. Game GLB 6,608 tris, watertight.',fill=(255,210,90))
for r,row in enumerate(cells):
    for c,(im,lab) in enumerate(row):
        x=c*W; y=40+r*(H+T); b.paste(im,(x,y+T)); d.text((x+6,y+7),lab,fill=(230,230,230))
b.save(E+'comparison-board.png')
# progress strip: built from per-iteration boards (iter/vNN/board.jpg)
its=['v04','v07','v10','v16','v24','final']
P=Image.new('RGB',(len(its)*300,2*372+30),(12,12,14)); d=ImageDraw.Draw(P)
for i,t in enumerate(its):
    b=Image.open(E+f'iter/{t}/board.'+('png' if t=='final' else 'jpg')).convert('RGB'); s=b.width/1536
    f=b.crop((int(1113*s),int(24*s),int(1447*s),int(536*s))).resize((250,372))
    q=b.crop((int(601*s),int(560*s),int(935*s),int(1072*s))).resize((250,372))
    P.paste(f,(i*300+25,30)); P.paste(q,(i*300+25,30+372)); d.text((i*300+30,8),t,fill=(255,210,90))
P.save(E+'progress-strip.png'); print('ok')
