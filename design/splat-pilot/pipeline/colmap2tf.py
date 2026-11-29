# COLMAP sparse/0 (txt) -> transforms.json (OpenGL c2w) normalised so object centre is origin, orbit radius ~ 2.0, up = +Y. Prints orbit analysis.
import sys, json, os, numpy as np
D=sys.argv[1]; model=sys.argv[2] if len(sys.argv)>2 else "sparse/0"; img_dir=sys.argv[3] if len(sys.argv)>3 else "rgba"
os.system(f"LD_LIBRARY_PATH=~/aerobeat-splat-pilot/mamba/colmap/lib ~/aerobeat-splat-pilot/mamba/colmap/bin/colmap model_converter --input_path {D}/{model} --output_path {D}/{model} --output_type TXT >/dev/null 2>&1")
cams={}
for l in open(f"{D}/{model}/cameras.txt"):
  if l[0]=="#": continue
  p=l.split(); cams[int(p[0])]=(p[1],int(p[2]),int(p[3]),[float(x) for x in p[4:]])
def qmat(q):
  w,x,y,z=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
L=[l for l in open(f"{D}/{model}/images.txt") if l[0]!="#"]
fr=[]
for l in L[0::2]:
  p=l.split(); q=[float(x) for x in p[1:5]]; t=np.array([float(x) for x in p[5:8]]); R=qmat(q)
  c2w=np.eye(4); c2w[:3,:3]=R.T; c2w[:3,3]=-R.T@t; fr.append((p[9],int(p[8]),c2w))
fr.sort()
pts=np.array([[float(x) for x in l.split()[1:4]] for l in open(f"{D}/{model}/points3D.txt") if l[0]!="#"])
C=np.array([f[2][:3,3] for f in fr])
# orbit plane: fit plane to camera centres; normal = up
cc=C.mean(0); u,s,vt=np.linalg.svd(C-cc); n=vt[2]
# up should align with average camera "up" (-Y in OpenCV)
camup=np.mean([-f[2][:3,1] for f in fr],0)
if n@camup<0: n=-n
# object centre: median of points, projected onto axis through cc
A=np.zeros((3,3)); bb=np.zeros(3)
for f_ in fr:
  d=f_[2][:3,2]; P=np.eye(3)-np.outer(d,d); A+=P; bb+=P@f_[2][:3,3]   # OpenCV camera looks down +Z
ctr=np.linalg.solve(A,bb)  # point closest to all optical axes = what the video keeps centred
# radius
r=np.linalg.norm((C-ctr)-np.outer((C-ctr)@n,n),axis=1)
e1=(C[0]-ctr)-n*((C[0]-ctr)@n); e1/=np.linalg.norm(e1); e2=np.cross(n,e1)
az=np.degrees(np.unwrap(np.arctan2((C-ctr)@e2,(C-ctr)@e1)))
el=np.degrees(np.arctan2((C-ctr)@n, r))
print("STAGE orbit frames",len(fr),"az span %.1f deg"%(az[-1]-az[0]),"elev mean %.1f std %.2f"%(el.mean(),el.std()),"radius cv %.3f"%(r.std()/r.mean()), "plane sv",np.round(s,3))
print("az per frame:",np.round(np.diff(az),1).tolist())
# normalise: world with Y up, origin at ctr, scale so mean dist = 2
S=2.0/np.linalg.norm(C-ctr,axis=1).mean()
Rw=np.stack([e1,n,np.cross(e1,n)],0)  # rows: new x,y,z
frames=[]
for name,cid,c2w in fr:
  m=np.eye(4); m[:3,:3]=Rw@c2w[:3,:3]; m[:3,3]=S*(Rw@(c2w[:3,3]-ctr))
  m[:3,1:3]*=-1  # OpenCV->OpenGL
  model_,W,H,pr=cams[cid]; f=pr[0]; cx,cy=(pr[1],pr[2])
  frames.append({"file_path":f"{img_dir}/{name}","transform_matrix":m.tolist(),"fl_x":f,"fl_y":f,"cx":cx,"cy":cy})
json.dump({"frames":frames,"orbit":{"az":az.tolist(),"el":el.tolist()},"scale":S},open(f"{D}/transforms.json","w"),indent=1)
P=(S*(Rw@(pts-ctr).T)).T
print("STAGE points",len(P),"bbox",np.round(np.percentile(P,2,0),2),np.round(np.percentile(P,98,0),2), "fov deg %.1f"%np.degrees(2*np.arctan(W/2/f)))
np.save(f"{D}/points.npy",P)
