"""Paint only the canonical mark onto the actual hilt UV image, preserving gray.
No decal plane, geometry displacement, rectangular background or silhouette edit.
"""
import numpy as np
h=next(o for o in PROPS['saber'] if 'hilt' in o.name.lower())
mat=h.data.materials[0].copy();h.data.materials[0]=mat
bs=mat.node_tree.nodes.get('Principled BSDF')
tex=bs.inputs['Base Color'].links[0].from_node
assert tex.type=='TEX_IMAGE'
im=tex.image.copy();im.name='SaberCanonicalLogo';tex.image=im
W,H=im.size
pixels=np.empty(W*H*4,dtype=np.float32);im.pixels.foreach_get(pixels);pixels=pixels.reshape(H,W,4)
logo=bpy.data.images.load(str(R/'01-wrist-trace.png'),check_existing=True)
lw,lh=logo.size
ink=np.empty(lw*lh*4,dtype=np.float32);logo.pixels.foreach_get(ink);ink=ink.reshape(lh,lw,4)
h.data.calc_loop_triangles();uv=h.data.uv_layers.active.data
painted=0
for tri in h.data.loop_triangles:
    p=np.array([tuple(h.matrix_world@h.data.vertices[i].co) for i in tri.vertices])
    n=np.cross(p[1]-p[0],p[2]-p[0]);ln=np.linalg.norm(n)
    if ln<1e-12 or abs(n[2]/ln)<.5: continue
    if p[:,0].min()>.005 or p[:,0].max()<-.005 or p[:,1].min()>.113 or p[:,1].max()<.103: continue
    side=1 if n[2]>0 else -1
    u=np.array([tuple(uv[i].uv) for i in tri.loops])*np.array([W,H])
    x0=max(0,int(np.floor(u[:,0].min())));x1=min(W,int(np.ceil(u[:,0].max()))+1)
    y0=max(0,int(np.floor(u[:,1].min())));y1=min(H,int(np.ceil(u[:,1].max()))+1)
    if x1<=x0 or y1<=y0: continue
    a,b,c=u;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-8: continue
    xx,yy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
    w0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
    w1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;w2=1-w0-w1
    xyz=w0[...,None]*p[0]+w1[...,None]*p[1]+w2[...,None]*p[2]
    lu=.5+side*xyz[...,0]/.010;lv=.5+(xyz[...,1]-.108)/.010
    mask=(w0>=0)&(w1>=0)&(w2>=0)&(lu>=0)&(lu<=1)&(lv>=0)&(lv<=1)
    ix=np.clip((lu*(lw-1)).astype(int),0,lw-1);iy=np.clip((lv*(lh-1)).astype(int),0,lh-1)
    sample=ink[iy,ix];alpha=sample[...,3:4]*mask[...,None]
    tile=pixels[y0:y1,x0:x1]
    tile[...,:3]=tile[...,:3]*(1-alpha)+sample[...,:3]*alpha
    painted+=int(np.count_nonzero(alpha>.01))
im.pixels.foreach_set(pixels.ravel());im.update()
im.filepath_raw=str(R/'out'/'v46kl'/'saber-canonical-logo.png');im.file_format='PNG';im.save();im.pack()
render_prod([h],(.0014,.057,0),.205,'v46kl/saber-logo-pass1',res=1024,up=(0,1,0),views={'front':(0,0,-3),'back':(0,0,3),'threeq':(2,.5,-2),'side':(3,0,0)})
print('Canonical wrist-trace01 painted texels',painted,'retained all other base pixels and original geometry')
