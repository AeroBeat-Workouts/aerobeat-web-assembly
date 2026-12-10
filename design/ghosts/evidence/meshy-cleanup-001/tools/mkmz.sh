T=$1;O=$2;V=v/$T;TT=/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261209/aerobeat-lightsaber-turnaround.png
mkdir -p $V; scp -q "spark-c:aerobeat-solo-equipment-001/out/$T/*.png" $V/
python3 - "$TT" "$V" "$O" <<'PY'
import sys;from PIL import Image
TT,V,O=sys.argv[1:];im=Image.open(TT).convert('RGB')
xs=[320,484,648,800,957,1110,1268,1437];names=['front','frontleft','left','backleft','back','backright','right','frontright']
H=420;row1=[im.crop((x-75,330,x+75,600)).resize((233,H)) for x in xs]
row2=[];from PIL import ImageChops
for n in names:
    m=Image.open(f'{V}/t_{n}.png').convert('RGB');bg=m.getpixel((2,2));d=ImageChops.difference(m,Image.new('RGB',m.size,bg)).convert('L').point(lambda p:255 if p>12 else 0);b=d.getbbox()
    if b: m=m.crop((max(0,b[0]-6),max(0,b[1]-6),min(m.width,b[2]+6),min(m.height,b[3]+6)))
    m=m.resize((int(m.width*H/m.height),H));c=Image.new('RGB',(233,H),bg);c.paste(m,((233-m.width)//2,0));row2.append(c)
W=Image.new('RGB',(233*8,2*H+10),(255,255,255))
for i,(a,b) in enumerate(zip(row1,row2)): W.paste(a,(i*233,0));W.paste(b,(i*233,H+10))
W.save(O+'-turntable-8.png')
dets=[(0,675,267,965),(267,675,498,965),(498,675,785,965)]
crops=[im.crop(d).resize((int((d[2]-d[0])*400/(d[3]-d[1])),400)) for d in dets]
mods=[Image.open(f'{V}/{n}.png').convert('RGB').resize((400,400)) for n in ('zH_threeq','zG_front','zP_back')]
W=Image.new('RGB',(sum(c.width for c in crops)+1200+40,400),(255,255,255));x=0
for c,m in zip(crops,mods): W.paste(c,(x,0));x+=c.width;W.paste(m,(x,0));x+=410
W.save(O+'-details.png')
PY
ls $O-*
