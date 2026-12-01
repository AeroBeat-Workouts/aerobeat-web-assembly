import sys
from PIL import Image, ImageDraw
x0,y0,w,h,s,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
im=Image.open('../../pano/V4-nobridge.jpg').convert('RGB').crop((x0,y0,x0+w,y0+h)).resize((w*s,h*s),Image.NEAREST)
d=ImageDraw.Draw(im)
for x in range(x0 - x0%10 +10, x0+w, 10):
  X=(x-x0)*s; d.line([(X,0),(X,h*s)],fill=(255,0,0) if x%50==0 else (255,160,160),width=1)
  if x%50==0: d.text((X+2,2),str(x),fill=(255,0,0))
for y in range(y0 - y0%10 +10, y0+h, 10):
  Y=(y-y0)*s; d.line([(0,Y),(w*s,Y)],fill=(0,0,255) if y%50==0 else (160,160,255),width=1)
  d.text((2,Y+1),str(y),fill=(0,0,200))
im.save(out)
