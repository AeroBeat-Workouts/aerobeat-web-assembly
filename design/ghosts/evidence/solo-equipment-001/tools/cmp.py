import sys;from PIL import Image
# cmp.py out.png ref1 mine1 ref2 mine2 ...  (scale all to height 520, crop mine to content bbox)
out=sys.argv[1];fs=sys.argv[2:];H=520;ims=[]
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB')
    if i%2==1:
        bg=im.getpixel((2,2));from PIL import ImageChops
        d=ImageChops.difference(im,Image.new('RGB',im.size,bg)).convert('L').point(lambda p:255 if p>12 else 0);b=d.getbbox()
        if b: im=im.crop((max(0,b[0]-8),max(0,b[1]-8),min(im.width,b[2]+8),min(im.height,b[3]+8)))
    if i%2==1 and 'MIRROR' in __import__('os').environ: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    im=im.resize((max(1,int(im.width*H/im.height)),H));ims.append(im)
W=Image.new('RGB',(sum(i.width for i in ims)+10*len(ims),H),(255,255,255));x=0
for i,im in enumerate(ims): W.paste(im,(x,0));x+=im.width+(20 if i%2 else 2)
W.save(out)
