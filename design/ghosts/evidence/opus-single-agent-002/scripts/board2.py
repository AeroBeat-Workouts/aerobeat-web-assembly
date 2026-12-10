from PIL import Image, ImageDraw
E='design/ghosts/evidence/opus-single-agent-002/'; F=E+'iter/b110/'
def L(p): return Image.open(p).convert('RGB')
c=lambda im: im.crop((134,24,634,768))
ref=L(E+'ref/front.png').resize((768,768))
rows=[[(c(ref),'REFERENCE concept-B T-pose front'),(c(L(F+'front.png')),'model front (high)'),(c(L(F+'side.png')),'model side'),(c(L(F+'tq.png')),'model 3/4'),(c(L(F+'back.png')),'model back')],
      [(c(L(F+'game/front.png')),'GAME 9.1k tris + normal map'),(c(L(F+'game/side.png')),'GAME side'),(c(L(F+'game/tq.png')),'GAME 3/4'),(c(L(F+'game/back.png')),'GAME back'),(c(L(F+'pose/tq.png')),'31-joint rig bend test')]]
W,H,T=500,744,26; b=Image.new('RGB',(W*5,(H+T)*2+40),(12,12,14)); d=ImageDraw.Draw(b)
d.text((10,10),'AeroBeat ghost male base - opus-single-agent-002 (b110). One modeller, 32 fresh adversarial critics. Game GLB 9,140 tris, 31-joint skin, baked normal map.',fill=(255,210,90))
for r,row in enumerate(rows):
    for i,(im,l) in enumerate(row):
        x=i*W; y=40+r*(H+T); b.paste(im,(x,y+T)); d.text((x+6,y+7),l,fill=(230,230,230))
b.save(E+'comparison-board.png')
m=[L(F+'refm/'+n) for n in ('m1-head-neck.png','m2-shoulders-chest.png','m3-abs-pelvis.png','m4-thighs-knees.png','m5-calves-feet.png','m6-forearm-hand.png')]
m=[i.resize((int(i.width*420/i.height),420)) for i in m]; Wm=max(i.width for i in m)
cb=Image.new('RGB',(Wm*2,420*3),(12,12,14))
for k,i in enumerate(m): cb.paste(i,((k%2)*Wm,(k//2)*420))
cb.save(E+'closeup-board.png'); print('ok')
