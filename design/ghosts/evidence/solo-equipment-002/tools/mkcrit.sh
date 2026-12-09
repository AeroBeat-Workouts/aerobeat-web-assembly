#!/usr/bin/env bash
# mkcrit.sh TAG OUTPREFIX : builds zoomed comparison sheets (reference crops vs model close-ups)
T=$1;O=$2;RC=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-reference-equipment-001/flow/reference-crops;V=v/$T
python3 cmp.py ${O}-full-pairs.png $RC/front-blue.png $V/full_front.png $RC/side-blue.png $V/full_side.png $RC/back-blue.png $V/full_back.png $RC/three-quarter-blue-context.png $V/full_threeq.png
python3 - "$RC" "$V" "$O" <<'PY'
import sys;from PIL import Image
RC,V,O=sys.argv[1:]
def row(refs,mods,out):
    ims=[Image.open(f).convert('RGB') for f in refs+mods];H=420
    ims=[i.resize((int(i.width*H/i.height),H)) for i in ims]
    W=Image.new('RGB',(sum(i.width for i in ims)+30*len(ims),H),(255,255,255));x=0
    for k,i in enumerate(ims): W.paste(i,(x,0));x+=i.width+(40 if k==len(refs)-1 else 6)
    W.save(out)
row([RC+'/detail-emitter.png',RC+'/detail-shell.png'],[V+'/zH_front.png',V+'/zH_side.png',V+'/zH_threeq.png'],O+'-head-zoom.png')
row([RC+'/detail-grip.png'],[V+'/zG_front.png',V+'/zG_side.png',V+'/zG_back.png',V+'/zG_sideL.png'],O+'-grip-zoom.png')
row([RC+'/detail-strap.png'],[V+'/zP_front.png',V+'/zP_side.png',V+'/zP_back.png',V+'/zP_threeq.png'],O+'-pommel-zoom.png')
PY
ls ${O}-*
