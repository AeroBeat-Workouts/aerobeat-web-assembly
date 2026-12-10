import sys
from PIL import Image, ImageDraw
d=sys.argv[1]; T='design/ghosts/evidence/turnarounds-002-body/body-turnaround.png'
t=Image.open(T).convert('RGB'); side=t.crop((1260,120,1740,910)); back=t.crop((80,1000,880,1790))
ms=Image.open(d+'/side.png').convert('RGB').crop((134,24,634,768)); mb=Image.open(d+'/back.png').convert('RGB').crop((134,24,634,768))
items=[(side,'PROPOSED turnaround SIDE (secondary, not approved)'),(ms,'MODEL side'),(back,'PROPOSED turnaround BACK (secondary)'),(mb,'MODEL back')]
h=640; ims=[i.resize((int(i.width*h/i.height),h)) for i,_ in items]; W=sum(i.width for i in ims)+8*len(ims); c=Image.new('RGB',(W,h+22),(15,15,15)); x=0; dr=ImageDraw.Draw(c)
for im,(_,l) in zip(ims,items): c.paste(im,(x,22)); dr.text((x+4,5),l,fill=(255,220,120)); x+=im.width+8
c.save(d+'/critic/0-SECONDARY-turnaround-side-back.png')
