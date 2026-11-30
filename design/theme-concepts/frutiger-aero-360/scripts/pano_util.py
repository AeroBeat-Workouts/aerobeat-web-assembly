# Equirectangular helpers: perspective crop, seam metric. Convention: x=0 is bearing -180 (south),
# x=W/2 is north (0), x=3W/4 east (+90), x=W/4 west (-90). y=0 zenith, y=H nadir.
import numpy as np, cv2
def e2p(eq, yaw_deg, pitch_deg, fov_deg=90, size=1024):
    H, W = eq.shape[:2]
    f = 0.5*size/np.tan(np.radians(fov_deg)/2)
    xs, ys = np.meshgrid(np.arange(size)-size/2+0.5, np.arange(size)-size/2+0.5)
    # camera dirs: x right, y up, z forward
    d = np.stack([xs, -ys, np.full_like(xs, f)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    p, y = np.radians(pitch_deg), np.radians(yaw_deg)
    Rx = np.array([[1,0,0],[0,np.cos(p),np.sin(p)],[0,-np.sin(p),np.cos(p)]])  # tilt up
    Ry = np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]])   # turn right (east)
    d = d @ Rx.T @ Ry.T
    lon = np.arctan2(d[...,0], d[...,2]); lat = np.arcsin(np.clip(d[...,1],-1,1))
    mx = ((lon/np.pi+1)/2*W - 0.5).astype(np.float32) % W
    my = ((0.5-lat/np.pi)*H - 0.5).astype(np.float32)
    big = np.concatenate([eq, eq[:, :8]], 1)
    return cv2.remap(big, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def seam_score(eq):
    a = eq.astype(np.float32)
    edge = np.abs(a[:,0]-a[:,-1]).mean()
    inner = np.abs(a[:,1:]-a[:,:-1]).mean()
    return round(float(edge),2), round(float(inner),2)
VIEWS = {"N":(0,0),"E":(90,0),"S":(180,0),"W":(-90,0),"UP":(0,90)}
