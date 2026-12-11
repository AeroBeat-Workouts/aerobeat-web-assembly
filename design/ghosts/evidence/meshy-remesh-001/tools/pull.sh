#!/usr/bin/env bash
# pull.sh dir sheetname files...
d=$1;s=$2;shift 2;mkdir -p /tmp/solo/v/$d;scp -q "spark-c:aerobeat-solo-equipment-001/out/$d/*.png" /tmp/solo/v/$d/
cd /tmp/solo/v/$d && python3 - "$s" "$@" <<'PY'
import sys;from PIL import Image
s=sys.argv[1];fs=sys.argv[2:];ims=[Image.open(f+'.png').convert('RGB') for f in fs];h=max(i.height for i in ims)
W=Image.new('RGB',(sum(i.width for i in ims),h),(255,255,255));x=0
for i in ims: W.paste(i,(x,0));x+=i.width
W.save(s+'.png')
PY
