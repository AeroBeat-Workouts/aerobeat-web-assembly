import numpy as np, math
def look_at_c2w(eye, target=(0,0,0), up=(0,1,0)):
  eye=np.array(eye,float); f=np.array(target,float)-eye; f/=np.linalg.norm(f)
  r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f)
  m=np.eye(4); m[:3,0]=r; m[:3,1]=u; m[:3,2]=-f; m[:3,3]=eye  # OpenGL camera (looks down -Z)
  return m
def orbit(az_deg, el_deg, dist, target=(0,0,0)):
  az,el=math.radians(az_deg),math.radians(el_deg)
  eye=np.array([dist*math.cos(el)*math.sin(az), dist*math.sin(el), dist*math.cos(el)*math.cos(az)])+np.array(target)
  return look_at_c2w(eye,target)
