# Build a clean reference silhouette mask: per-row background estimate + flood-fill background from the border.
from PIL import Image, ImageDraw, ImageFilter
im=Image.open('design/ghosts/evidence/opus-single-agent-001/ref/front.png').convert('L').filter(ImageFilter.GaussianBlur(1.2))
W,H=im.size; px=im.load()
m=Image.new('L',(W,H),0); mp=m.load()
for y in range(H):
    bg=sorted([px[x,y] for x in list(range(0,60))+list(range(W-60,W))])[60]
    for x in range(W):
        mp[x,y]=255 if px[x,y]>bg+9 else 0
# remove background-connected zeros = flood fill from corners on inverted; holes inside body get filled
inv=m.point(lambda v:0 if v else 255)
ImageDraw.floodfill(inv,(0,0),128); ImageDraw.floodfill(inv,(W-1,0),128)
ip=inv.load()
for y in range(H):
    for x in range(W):
        mp[x,y]=0 if ip[x,y]==128 else 255
m=m.filter(ImageFilter.MedianFilter(5))
# floor shadow/ground below soles removed
for y in range(1475,H):
    for x in range(W): mp[x,y]=0
m.save('design/ghosts/evidence/opus-single-agent-001/ref/front_mask.png'); print('ok')
