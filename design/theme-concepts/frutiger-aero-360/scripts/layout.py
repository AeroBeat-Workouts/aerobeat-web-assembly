# Paint a rough equirectangular colour layout for img2img guidance. Usage: layout.py out.png variant
import numpy as np, cv2, sys
W,H=2048,1024; v=int(sys.argv[2]) if len(sys.argv)>2 else 0
rng=np.random.default_rng(v)
def X(b): return int((b+180)/360*W)
def Y(e): return int((90-e)/180*H)
img=np.zeros((H,W,3),np.float32)
# sky gradient (BGR)
for y in range(H//2+4):
    t=y/(H/2); img[y]= (1-t)*np.array([215,120,30])+t*np.array([250,215,170])
# sun upper-left of north view
cv2.circle(img,(X(-40),Y(58)),40,(255,255,255),-1)
# clouds
for i in range(22):
    b=rng.uniform(-180,180); e=rng.uniform(16,42); r=rng.uniform(25,60)
    if -50<b<60 and e<30: e+=14
    for k in range(6):
        cv2.circle(img,(X(b)+int(rng.uniform(-2,2)*r),Y(e)+int(rng.uniform(-0.6,0.4)*r)),int(r*rng.uniform(.5,1)),(250,250,250),-1)
# far blue mountains around north/east
pts=[(X(-60),Y(0))]
for b in np.linspace(-60,140,60): pts.append((X(b),Y(rng.uniform(2.5,8)*(1 if abs(b)<80 else .6))))
pts.append((X(140),Y(0))); cv2.fillPoly(img,[np.array(pts,np.int32)],(200,160,120))
# lagoon water: from bearing -95 to +125, horizon down to -28 at centre
water=np.array([(X(-95),Y(0)),(X(125),Y(0)),(X(125),Y(-6)),(X(80),Y(-18)),(X(20),Y(-30)),(X(-30),Y(-26)),(X(-95),Y(-8))],np.int32)
cv2.fillPoly(img,[water],(200,190,40))
# meadow everywhere else below horizon
mask=np.zeros((H,W),np.uint8); cv2.fillPoly(mask,[water],1)
for y in range(H//2,H):
    t=(y-H//2)/(H/2); g=(1-t)*np.array([60,200,110])+t*np.array([40,170,70])
    img[y][mask[y]==0]=g
# far shore green strip and towers north
cv2.rectangle(img,(X(-35),Y(1.2)),(X(45),Y(-0.5)),(70,160,90),-1)
for b,h in [(-22,16),(-14,12),(-6,20),(4,14),(12,18),(22,11)]:
    x=X(b); w=int(W*2.2/360)
    cv2.rectangle(img,(x-w,Y(h)),(x+w,Y(0)),(190,150,90),-1)
    for k in range(1,4): cv2.ellipse(img,(x,Y(h*k/4)),(int(w*1.7),5),0,0,360,(245,245,245),-1)
for b,r in [(30,4.5),(37,3)]: cv2.ellipse(img,(X(b),Y(0)),(int(W*r/360),int(H*r/180)),0,180,360,(235,230,215),-1)
# west mossy cliff with waterfall
cliff=np.array([(X(-115),Y(-10)),(X(-100),Y(25)),(X(-88),Y(32)),(X(-76),Y(28)),(X(-62),Y(8)),(X(-55),Y(-12))],np.int32)
cv2.fillPoly(img,[cliff],(60,120,80)); cv2.rectangle(img,(X(-84),Y(28)),(X(-80),Y(-12)),(250,250,245),-1)
# east monorail bridge: white thin band at ~+2 deg across water
for x in range(X(35),X(125)):
    e=1.5+3*np.sin((x-X(35))/(X(125)-X(35))*np.pi)
    cv2.line(img,(x,Y(e)),(x,Y(e-0.8)),(245,245,245),1)
for b in range(45,125,12): cv2.line(img,(X(b),Y(1.5+3*np.sin((b-35)/90*np.pi))),(X(b),Y(-1)),(235,235,235),2)
# south: trees on rolling meadow
for i in range(14):
    b=rng.uniform(130,230); b=((b+180)%360)-180; e=rng.uniform(4,10)
    cv2.circle(img,(X(b),Y(e)),int(rng.uniform(14,28)),(40,120,50),-1); cv2.line(img,(X(b),Y(e)),(X(b),Y(-1)),(40,60,80),4)
# daisies
for i in range(900):
    x=int(rng.uniform(0,W)); y=int(H/2+abs(rng.normal(0,1))*H*0.18+40)
    if y<H and mask[y,x]==0: cv2.circle(img,(x,y),2,(255,255,255),-1)
# balloons
for b,e,c in [(-10,30,(40,60,230)),(50,24,(30,200,250)),(150,34,(200,90,40)),(-130,22,(60,200,60))]:
    cv2.ellipse(img,(X(b),Y(e)),(10,13),0,0,360,c,-1)
img=cv2.GaussianBlur(img,(0,0),2.5)
img+=rng.normal(0,6,img.shape)
cv2.imwrite(sys.argv[1],np.clip(img,0,255).astype(np.uint8))
