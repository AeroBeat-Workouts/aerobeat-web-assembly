# Compose a review board: ref | overlay(front) | front | side | 3/4 ; plus silhouette IoU vs reference mask
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
d=sys.argv[1]; here=os.path.dirname(os.path.abspath(__file__))
ref=Image.open(os.path.join(here,'..','ref','front.png')).convert('RGB').resize((768,768))
refm=Image.open(os.path.join(here,'..','ref','front_mask.png')).convert('L').resize((768,768)).point(lambda v:255 if v>128 else 0)
m=Image.open(f'{d}/front_mask.png').convert('L').point(lambda v:255 if v>128 else 0)
inter=ImageChops.multiply(refm,m).histogram()[255]; uni=ImageChops.lighter(refm,m).histogram()[255]
iou=inter/max(uni,1)
# overlay: ref in gray, model edge in orange, model-only red, ref-only cyan tint
edge=m.filter(ImageFilter.FIND_EDGES)
ov=ref.copy(); px=ov.load(); rp=refm.load(); mp=m.load(); ep=edge.load()
for y in range(768):
    for x in range(768):
        if ep[x,y]>0: px[x,y]=(255,140,0)
        elif mp[x,y] and not rp[x,y]: px[x,y]=(200,40,40)
        elif rp[x,y] and not mp[x,y]: px[x,y]=(40,90,200)
ims=[ref,ov]+[Image.open(f'{d}/{v}.png').convert('RGB') for v in ('front','side','tq','back')]
W=512; board=Image.new('RGB',(W*3,2*(W+24)),(10,10,12)); dr=ImageDraw.Draw(board)
for i,(im,l) in enumerate(zip(ims,['reference','overlay (red=extra, blue=missing)','front','side','3/4','back'])):
    X=(i%3)*W; Y=(i//3)*(W+24)
    board.paste(im.resize((W,W)),(X,Y+24)); dr.text((X+6,Y+6),l,fill=(230,230,230))
dr.text((W*3-160,6),f'front IoU {iou:.3f}',fill=(255,200,0))
board.save(f'{d}/board.png'); ov.save(f'{d}/overlay.png')
print(f'{d}: IoU={iou:.4f}')

# per-row width table (reference vs model), in ref px at 1536 scale; left-half (image-left = model +x side) extents
def segs(im,y):
    p=im.load(); xs=[x for x in range(768) if p[x,y]]
    out=[];
    if not xs: return out
    s0=pv=xs[0]
    for x in xs[1:]:
        if x>pv+1: out.append((s0*2,pv*2)); s0=x
        pv=x
    out.append((s0*2,pv*2)); return out
rows=[]
for Y in list(range(120,1480,40)):
    y=Y//2; rows.append(f"{Y:5d} R{segs(refm,y)}\n      M{segs(m,y)}")
open(f'{d}/rows.txt','w').write("\n".join(rows))
