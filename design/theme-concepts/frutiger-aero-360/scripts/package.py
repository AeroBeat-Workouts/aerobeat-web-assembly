# Package final candidates: pole cleanup, JPEG export (<=4MB), 5 crops, roll check, contact sheet.
# Usage: package.py outdir name1=src1.png name2=src2.png ...
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from pano_util import e2p, VIEWS, seam_score
out=sys.argv[1]; os.makedirs(out+"/crops",exist_ok=True)
def pole_clean(eq, deg=10):
    # Near the poles one equirect row spans a tiny circle; blur each row horizontally (wrap-around)
    # with a width that grows like 1/cos(lat) so pinched swirls at zenith/nadir become a smooth cap.
    H,W=eq.shape[:2]; o=eq.astype(np.float32).copy(); band=int(H*deg/180)
    for y in list(range(band))+list(range(H-band,H)):
        lat=np.radians(90-(y+0.5)/H*180); k=int(min(W/2, 1.5/max(np.cos(lat),1e-3)))|1
        if k<3: continue
        row=o[y:y+1]; pad=np.concatenate([row[:,-k:],row,row[:,:k]],1)
        bl=cv2.blur(pad,(k,1))[:,k:-k]
        a=1-min(1, abs(abs(90-(y+0.5)/H*180)-90)/deg)  # 1 at pole, 0 at band edge
        a=np.clip((90-abs(90-(y+0.5)/H*180)) ,0,None); a=1-np.clip(a/deg,0,1)
        o[y:y+1]=row*(1-a)+bl*a
    return np.clip(o,0,255).astype(np.uint8)
sheet=[]
for arg in sys.argv[2:]:
    name,src=arg.split("=",1); eq=cv2.imread(src); eq=pole_clean(eq)
    q=92
    while True:
        ok,buf=cv2.imencode(".jpg",eq,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_OPTIMIZE,1])
        if len(buf)<=4_000_000 or q<=70: break
        q-=3
    open(f"{out}/{name}.jpg","wb").write(buf.tobytes())
    row=[cv2.resize(eq,(1024,512))]
    crops=[]
    for k,(y,p) in VIEWS.items():
        c=e2p(eq,y,p,90,1024); cv2.imwrite(f"{out}/crops/{name}_{k}.jpg",c,[cv2.IMWRITE_JPEG_QUALITY,88])
        t=cv2.resize(c,(256,256)); cv2.putText(t,k,(8,30),cv2.FONT_HERSHEY_SIMPLEX,1,(255,255,255),3); cv2.putText(t,k,(8,30),cv2.FONT_HERSHEY_SIMPLEX,1,(0,0,0),1); crops.append(t)
    top=np.concatenate([crops[0],crops[1]],1); bot=np.concatenate([crops[2],crops[3]],1)
    side=np.concatenate([np.concatenate([top,bot],0), np.zeros((0,512,3),np.uint8)],0)
    r=np.concatenate([row[0], side, cv2.resize(crops[4],(512,512))],1)
    lab=np.full((40,r.shape[1],3),255,np.uint8); cv2.putText(lab,f"{name}   (pano | N E / S W | UP)",(10,28),cv2.FONT_HERSHEY_SIMPLEX,0.9,(40,40,40),2)
    sheet.append(np.concatenate([lab,r],0))
    print("STAGE pkg",name,eq.shape,"q",q,len(buf),"seam",seam_score(eq),flush=True)
cv2.imwrite(f"{out}/contact-sheet.jpg",np.concatenate(sheet,0),[cv2.IMWRITE_JPEG_QUALITY,85])
print("STAGE sheet done",flush=True)
