#!/bin/bash
# refm.sh <tag>: reference-matched front render + side-by-side crops (ref | model) at identical framing
E=$(dirname $0)/..; T=$1
$E/scripts/run.sh $E/scripts/refmatch.py >/dev/null && $E/scripts/fetch.sh refm $E/iter/$T/refm && python3 - <<PY
from PIL import Image, ImageDraw
E='$E'; T='$T'
ref=Image.open(E+'/ref/front.png').convert('RGB'); mod=Image.open(E+'/iter/'+T+'/refm/front.png').convert('RGB')
boxes=[((560,60,960,460),'head-neck'),((440,280,1100,720),'shoulders-chest'),((560,560,960,960),'abs-pelvis'),((560,880,980,1300),'thighs-knees'),((560,1180,980,1500),'calves-feet'),((1080,330,1480,560),'forearm-hand')]
out=E+'/iter/'+T+'/refm'
for i,(b,t) in enumerate(boxes):
    a=ref.crop(b); m=mod.crop(b); w,h=a.size; c=Image.new('RGB',(w*2+8,h+22),(15,15,15)); c.paste(a,(0,22)); c.paste(m,(w+8,22))
    d=ImageDraw.Draw(c); d.text((6,5),'REF render '+t,fill=(255,220,120)); d.text((w+14,5),'MODEL '+t+' (matched framing+lighting)',fill=(255,220,120)); c.save(f'{out}/m{i+1}-{t}.png')
print('ok')
PY
