# Scripted SCULPT layer on the HIGH mesh (after subd3 + displacement field), mirrored in X.
# Brushes (all positions in |x| space, metres, Blender Z-up, -Y front):
#   ('inflate', c, r, amt)               smooth bump along normals, (1-d/r)^2 falloff
#   ('flatten', c, r, n, s)              pull points in front of plane(c,n) back toward it -> flat plate faces
#   ('crease',  p0, p1, w, depth)        sharp V groove along segment (crisp border lines)
#   ('shelf',   p0, p1, w, h, up)        one-sided step along segment: raise the side toward 'up' by h (crisp shelf edge)
# The game mesh keeps the field-only forms; these crisp forms reach it through the baked normal map.
import bpy, numpy as np
def sculpt(obj, OPS):
    me=obj.data; n=len(me.vertices)
    co=np.empty(n*3); me.vertices.foreach_get('co',co); co=co.reshape(n,3)
    me.calc_normals() if hasattr(me,'calc_normals') else None
    no=np.empty(n*3); me.vertices.foreach_get('normal',no); no=no.reshape(n,3)
    sx=np.sign(co[:,0]); sx[sx==0]=1
    P=co.copy(); P[:,0]=np.abs(P[:,0]); N=no.copy(); N[:,0]*=sx
    D=np.zeros((n,3))
    for op in OPS:
        k=op[0]
        if k=='inflate':
            c,r,a=np.array(op[1]),op[2],op[3]; d=np.linalg.norm(P-c,axis=1); f=np.clip(1-d/r,0,1)**2
            D+=N*(a*f)[:,None]
        elif k=='flatten':
            c,r,nn,s=np.array(op[1]),op[2],np.array(op[3],float),op[4]; nn/=np.linalg.norm(nn)
            d=np.linalg.norm(P-c,axis=1); f=np.clip(1-d/r,0,1)**1.5
            h=(P+D-c)@nn; h=np.where(h>0,h,0)   # height in front of plane
            D-=np.outer(h*f*s,nn)
        elif k in('crease','shelf'):
            p0,p1,w=np.array(op[1]),np.array(op[2]),op[3]; seg=p1-p0; L2=seg@seg
            t=np.clip(((P-p0)@seg)/L2,0,1); q=p0+np.outer(t,seg); dv=P-q; d=np.linalg.norm(dv,axis=1)
            if k=='crease':
                f=np.clip(1-d/w,0,1)**2; D-=N*(op[4]*f)[:,None]
            else:
                up=np.array(op[5],float); side=dv@up; g=np.clip(side/w*0.5+0.5,0,1); g=g*g*(3-2*g)
                dperp=np.linalg.norm(dv-np.outer(dv@up,up),axis=1)   # distance from the line, ignoring the step direction
                tt=((P-p0)@seg)/L2; endf=np.clip(1-np.maximum(0,np.maximum(-tt,tt-1))*np.sqrt(L2)/(2*w),0,1)
                near=np.clip(1-np.abs(dv@up)/(4*w),0,1)               # bounded: only within 4w of the line
                D+=N*(op[4]*g*near*endf*np.clip(1-dperp/(3*w),0,1)**0)[:,None]
    D[:,0]*=sx; co+=D; me.vertices.foreach_set('co',co.ravel()); me.update()
def smooth_region(obj, zmin, zmax, xmax, iters=10, fac=0.5):
    import bmesh
    bm=bmesh.new(); bm.from_mesh(obj.data)
    vs=[v for v in bm.verts if zmin<=v.co.z<=zmax and abs(v.co.x)<=xmax]
    for _ in range(iters): bmesh.ops.smooth_vert(bm,verts=vs,factor=fac,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
