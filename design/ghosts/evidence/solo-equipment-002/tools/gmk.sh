#!/usr/bin/env bash
T=$1;O=$2;GR=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-reference-equipment-001/boxing/reference;V=v/$T
python3 cmp.py ${O}-full-pairs.png $GR/front.png $V/f_front.png $GR/side.png $V/f_side.png $GR/back.png $V/f_back.png $GR/three-quarter.png $V/f_threeq.png
python3 - "$GR" "$V" "$O" <<'PY'
import sys;from PIL import Image
GR,V,O=sys.argv[1:]
def row(refs,mods,out):
    ims=[Image.open(f).convert('RGB') for f in refs+mods];H=420
    ims=[i.resize((int(i.width*H/i.height),H)) for i in ims]
    W=Image.new('RGB',(sum(i.width for i in ims)+40,H),(255,255,255));x=0
    for k,i in enumerate(ims): W.paste(i,(x,0));x+=i.width+(40 if k==len(refs)-1 else 0)
    W.save(out)
row([GR+'/detail-dorsal-ring.png',GR+'/detail-shell-palm.png'],[V+'/zU_front.png',V+'/zU_side.png',V+'/zU_back.png',V+'/zU_threeq.png'],O+'-upper-zoom.png')
row([GR+'/detail-cuff.png'],[V+'/zC_front.png',V+'/zC_side.png',V+'/zC_back.png',V+'/zC_threeq.png'],O+'-cuff-zoom.png')
PY
