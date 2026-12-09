#!/bin/bash
E=$(dirname $0)/..; T=$1
$E/scripts/run.sh $E/scripts/cu.py >/dev/null && $E/scripts/fetch.sh cu $E/iter/$T/cu && python3 -c "
from PIL import Image
ims=[Image.open('$E/iter/$T/cu/'+n+'.png').resize((480,480)) for n in ('torsoFront','torso3q','legsFront','torsoBack')]
b=Image.new('RGB',(1920,480)); [b.paste(im,(i*480,0)) for i,im in enumerate(ims)]; b.save('$E/iter/$T/cu.png')"
