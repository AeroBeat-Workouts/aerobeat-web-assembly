# Build critic panels (reference left, current model right) from an iteration folder.
import sys, os
from PIL import Image, ImageDraw
d=sys.argv[1]; E=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); out=f'{d}/critic'; os.makedirs(out,exist_ok=True)
def L(p): return Image.open(p).convert('RGB')
def lab(im,t):
    im=im.copy(); dr=ImageDraw.Draw(im); dr.rectangle((0,0,im.width,22),fill=(0,0,0)); dr.text((6,5),t,fill=(255,220,120)); return im
def row(items,h=700):
    ims=[lab(im.resize((int(im.width*h/im.height),h)),t) for im,t in items]
    W=sum(i.width for i in ims)+8*(len(ims)-1); b=Image.new('RGB',(W,h),(20,20,20)); x=0
    for i in ims: b.paste(i,(x,0)); x+=i.width+8
    return b
ref=L(f'{E}/ref/front.png'); flow=L('design/ghosts/concepts/round3/b-contour-flow.png'); box=L('design/ghosts/concepts/round3/b-contour-boxing.png')
c=lambda im: im.crop((134,24,634,768))
# 1 whole body
row([(ref.crop((268,48,1268,1536)),'REFERENCE T-pose front (concept B, approved)'),(c(L(f'{d}/front.png')),'MODEL front'),(c(L(f'{d}/overlay.png')),'overlay red=model extra blue=missing')]).save(f'{out}/1-front-vs-ref.png')
row([(flow,'REF concept B Flow (posed, for volume/depth)'),(box,'REF concept B Boxing (posed)'),(c(L(f'{d}/side.png')),'MODEL side'),(c(L(f'{d}/tq.png')),'MODEL 3/4'),(c(L(f'{d}/back.png')),'MODEL back')],h=620).save(f'{out}/2-views-vs-conceptB.png')
# 2 game LOD
row([(c(L(f'{d}/game/{v}.png')),f'GAME mesh {v} (8.9k tris + baked normal map)') for v in ('front','side','tq','back')],h=620).save(f'{out}/3-game-lod.png')
# 3 close-ups vs reference crops
cl=lambda n: L(f'{d}/close/{n}.png')
row([(ref.crop((540,300,1000,820)),'REF torso'),(cl('torsoFront'),'MODEL torso front'),(cl('torso3q'),'MODEL torso 3/4'),(cl('torsoBack'),'MODEL torso back')]).save(f'{out}/4-torso.png')
row([(ref.crop((560,820,960,1480)),'REF legs'),(cl('legsFront'),'MODEL legs front'),(cl('legs3q'),'MODEL legs 3/4')]).save(f'{out}/5-legs.png')
row([(ref.crop((1200,360,1450,520)),'REF hand (front)'),(cl('handFront'),'MODEL hand front'),(cl('handTop'),'MODEL hand top'),(ref.crop((560,1330,1000,1480)),'REF feet'),(cl('feet3q'),'MODEL feet 3/4')],h=420).save(f'{out}/6-hands-feet.png')
row([(ref.crop((620,80,900,360)),'REF head/neck front'),(flow.crop((400,30,620,250)),'REF B head (posed Flow)'),(cl('headSide'),'MODEL head side')],h=420).save(f'{out}/7-head.png')
row([(ref.crop((860,300,1080,520)),'REF shoulder (front, same side as model)'),(cl('shoulderFront'),'MODEL shoulder front'),(cl('shoulder3q'),'MODEL shoulder 3/4')],h=480).save(f'{out}/8-shoulders.png')
row([(ref.crop((1080,360,1300,520)),'REF elbow/forearm (front, same side)'),(cl('elbowFront'),'MODEL elbow front'),(cl('elbowTop'),'MODEL elbow top')],h=380).save(f'{out}/9-elbows.png')
row([(ref.crop((790,1010,970,1190)),'REF knee (front, same side)'),(cl('kneeFront'),'MODEL knee front'),(cl('knee3q'),'MODEL knee 3/4')],h=480).save(f'{out}/10-knees.png')
row([(ref.crop((660,90,860,330)),'REF face (front)'),(cl('faceFront'),'MODEL face front'),(cl('handPalm'),'MODEL hand palm (bottom)')],h=480).save(f'{out}/11-face-palm.png')
# 12: matched-framing crops. Model front ortho camera is registered to the reference (model px*2 = ref px).
mf=L(f'{d}/front.png').resize((1536,1536))
boxes=[((560,60,960,460),'head/neck'),((440,280,1100,720),'shoulders/chest'),((560,560,960,960),'abs/pelvis'),((560,880,980,1300),'thighs/knees'),((560,1180,980,1500),'calves/feet'),((1080,330,1480,560),'forearm/hand')]
for i,(b,t) in enumerate(boxes):
    row([(ref.crop(b),f'REF render {t} (same framing)'),(mf.crop(b),f'MODEL {t} (same framing)')],h=440).save(f'{out}/12-matched-{i+1}-{t.replace("/","-")}.png')
print('panels ->',out)
