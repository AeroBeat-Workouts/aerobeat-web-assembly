# Reproject 4 FLUX perspective views (N,E,S,W) onto a 4096x2048 equirect canvas over a layout backdrop.
# Outputs <out>_comp.png (composite) and <out>_mask.png (white = regenerate: seams, sky/ground caps, gaps).
# Usage: compose.py spec.json ; spec: {"out":..,"hfov":104,"backdrop":..,"views":{"N":{"file":..,"horizon":0.6},..}}
import sys, json, numpy as np, cv2
import os
spec=json.loads(os.path.expanduser(open(sys.argv[1]).read())); W,H=4096,2048; hfov=spec.get("hfov",104)
lon=(np.arange(W)+0.5)/W*2*np.pi-np.pi; lat=np.pi/2-(np.arange(H)+0.5)/H*np.pi
LON,LAT=np.meshgrid(lon,lat)
D=np.stack([np.cos(LAT)*np.sin(LON), np.sin(LAT), np.cos(LAT)*np.cos(LON)],-1).astype(np.float32)
acc=np.zeros((H,W,3),np.float32); wsum=np.zeros((H,W),np.float32); wmax=np.zeros((H,W),np.float32)
yaws={"N":0,"E":90,"S":180,"W":-90}
for k,v in spec["views"].items():
    img=cv2.imread(v["file"]).astype(np.float32); h,w=img.shape[:2]
    f=0.5*w/np.tan(np.radians(hfov)/2)
    p=np.arctan((v["horizon"]-0.5)*h/f)   # tilt up so the view's horizon lands on the equator
    y=np.radians(yaws[k]+v.get("yaw_off",0))
    Ry=np.array([[np.cos(y),0,-np.sin(y)],[0,1,0],[np.sin(y),0,np.cos(y)]],np.float32)
    Rx=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]],np.float32)
    d=D@Ry.T@Rx.T; z=d[...,2]; ok=z>0.05
    u=np.where(ok, f*d[...,0]/np.maximum(z,1e-6)+w/2, -10).astype(np.float32)
    vv=np.where(ok, -f*d[...,1]/np.maximum(z,1e-6)+h/2, -10).astype(np.float32)
    s=cv2.remap(img,u,vv,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    fu=np.clip(np.minimum(u,w-1-u)/(w*0.10),0,1); fv=np.clip(np.minimum(vv,h-1-vv)/(h*0.08),0,1)
    wt=(fu*fv)*ok
    acc+=s*(wt**2)[...,None]; wsum+=wt**2; wmax=np.maximum(wmax,wt)
    print("view",k,"pitch",round(float(np.degrees(p)),1),flush=True)
bd=cv2.resize(cv2.imread(spec["backdrop"]),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
band=acc/np.maximum(wsum,1e-6)[...,None]; a=np.clip(wsum*4,0,1)[...,None]
comp=band*a+bd*(1-a)
keep=np.clip((wmax-0.5)/0.35,0,1)
LATd=np.degrees(LAT); keep*=np.clip((spec.get("lat_hi",60)-LATd)/8,0,1)*np.clip((LATd-spec.get("lat_lo",-60))/8,0,1)
# sky: above sky_lat, regenerate anything sky-like (blue or white cloud) so the sky is one continuous generation;
# keep non-sky objects (cliff, towers, balloons) with a small dilation.
if spec.get("sky_lat") is not None:
    hsv=cv2.cvtColor(np.clip(band,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
    hue,sat,val=hsv[...,0],hsv[...,1]/255,hsv[...,2]/255
    skyish=((hue>85)&(hue<130)&(sat>0.15))|((sat<0.22)&(val>0.62))
    g=cv2.cvtColor(np.clip(band,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
    tex=cv2.GaussianBlur(np.abs(cv2.Laplacian(g,cv2.CV_32F,ksize=3)),(0,0),5)
    obj=((~skyish)|((tex>spec.get("tex_thr",14))&(LATd<16))).astype(np.uint8)
    obj=cv2.morphologyEx(obj,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); obj=cv2.morphologyEx(obj,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
    cs,_=cv2.findContours(obj,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); obj=np.zeros_like(obj); cv2.drawContours(obj,[c for c in cs if cv2.contourArea(c)>150],-1,1,-1)
    obj=cv2.dilate(obj,np.ones((11,11),np.uint8))
    obj=cv2.GaussianBlur(obj.astype(np.float32),(0,0),4)
    hi=np.clip((LATd-spec["sky_lat"])/4,0,1)
    keep*=1-hi*(1-obj)
keep=cv2.GaussianBlur(keep,(0,0),6)
if spec.get("ground_lat") is not None:
    hsv=cv2.cvtColor(np.clip(band,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
    water=((hsv[...,0]>80)&(hsv[...,0]<100)&(hsv[...,1]>60)&(hsv[...,2]>110)).astype(np.uint8)
    water=cv2.morphologyEx(water,cv2.MORPH_OPEN,np.ones((7,7),np.uint8)); water=cv2.morphologyEx(water,cv2.MORPH_CLOSE,np.ones((21,21),np.uint8))
    water=cv2.erode(water,np.ones((9,9),np.uint8))
    wf=cv2.GaussianBlur(water.astype(np.float32),(0,0),5)
    lo=np.clip((spec["ground_lat"]-LATd)/3,0,1)
    keep*=1-lo*(1-wf)
cv2.imwrite(spec["out"]+"_comp.png", np.clip(comp,0,255).astype(np.uint8))
cv2.imwrite(spec["out"]+"_mask.png", ((1-keep)*255).astype(np.uint8))
print("STAGE composed", spec["out"], "regen frac", round(float((1-keep).mean()),3), flush=True)
