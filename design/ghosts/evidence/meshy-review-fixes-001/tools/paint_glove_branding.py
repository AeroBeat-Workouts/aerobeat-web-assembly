"""Replace observed wrong cuff/disc marks and mirrored right lettering, not glove geometry.
Only the base-colour brand regions change. Preserve all other PBR/UV/material zones.
"""
import numpy as np
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
source=PROPS['glove-current'][0];mesh=source.data;mesh.calc_loop_triangles();uv=mesh.uv_layers.active.data
bs=source.data.materials[0].node_tree.nodes.get('Principled BSDF');tex=bs.inputs['Base Color'].links[0].from_node;assert tex.type=='TEX_IMAGE'
base=tex.image;W,H=base.size
original=np.empty(W*H*4,dtype=np.float32);base.pixels.foreach_get(original);original=original.reshape(H,W,4)
# Existing UV triangles provide exact source-world locations for the affected texels.
world=np.full((H,W,3),np.nan,dtype=np.float32)
triangles=list(mesh.loop_triangles);positions=[source.matrix_world@v.co for v in mesh.vertices]
for tri in triangles:
    p=np.array([tuple(positions[i]) for i in tri.vertices]);n=np.cross(p[1]-p[0],p[2]-p[0]);ln=np.linalg.norm(n)
    if ln<1e-12 or n[1]/ln>-.35: continue
    u=np.array([tuple(uv[i].uv) for i in tri.loops])*np.array([W,H]);a,b,c=u
    x0=max(0,int(np.floor(u[:,0].min())));x1=min(W,int(np.ceil(u[:,0].max()))+1);y0=max(0,int(np.floor(u[:,1].min())));y1=min(H,int(np.ceil(u[:,1].max()))+1)
    den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-8 or x1<=x0 or y1<=y0: continue
    xx,yy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
    w0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den;w1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;w2=1-w0-w1
    xyz=w0[...,None]*p[0]+w1[...,None]*p[1]+w2[...,None]*p[2];mask=(w0>=0)&(w1>=0)&(w2>=0)
    world[y0:y1,x0:x1][mask]=xyz[mask]
# Pass1's mask included the opposite inner cuff (Y+.429) and diagonal bezel corners.
# Those are not branding. Restrict to the actual outer back and circular disc interior.
valid=np.isfinite(world[:,:,0])&(world[:,:,1]<-.15);x=world[:,:,0];z=world[:,:,2]
def ink_threshold(values):
    hist,_=np.histogram(values,bins=256,range=(0,1));hist=hist.astype(np.float64);count=np.cumsum(hist);sums=np.cumsum(hist*np.arange(256));total=count[-1]
    score=(sums[-1]*count-sums*total)**2/np.maximum(count*(total-count),1)
    return (int(np.argmax(score))+.5)/256
clean=original.copy();regions={};report={}
# The old cuff tail reached the pass2 ROI's left boundary; encompass the complete old mark.
for name,cx,cz,width,height,bright in [('disc',0.,.20,.30,.30,True),('cuff',-.08,-.67,.40,.16,False),('word',-.04,-.815,.58,.13,False)]:
    region=valid&(abs(x-cx)<width*.5)&(abs(z-cz)<height*.5)
    if name=='disc': region&=((x-cx)**2+(z-cz)**2<.145**2)
    assert np.count_nonzero(region)>20
    threshold=ink_threshold(original[:,:,0][region]);mask=region&((original[:,:,0]>threshold) if bright else (original[:,:,0]<threshold))
    coords=world[mask];assert len(coords)>5
    lo=coords.min(axis=0);hi=coords.max(axis=0);center=(lo+hi)*.5
    assert .025<hi[0]-lo[0]<(.60 if name=='word' else .31)
    color=np.median(original[mask][:,:3],axis=0)
    # One-texel dilation removes antialias fringes; diffusion heals from nearby existing leather/blue.
    mask=(mask|np.roll(mask,1,0)|np.roll(mask,-1,0)|np.roll(mask,1,1)|np.roll(mask,-1,1))&region
    if name=='word': word_mask=mask.copy()
    pending=mask.copy();known=~mask
    while np.any(pending):
        sums=np.zeros_like(clean[:,:,:3]);counts=np.zeros((H,W),dtype=np.int16)
        for axis,offset in ((0,1),(0,-1),(1,1),(1,-1)):
            ok=np.roll(known,offset,axis);sums+=np.roll(clean[:,:,:3],offset,axis)*ok[:,:,None];counts+=ok
        fill=pending&(counts>0);assert np.any(fill)
        clean[:,:,:3][fill]=sums[fill]/counts[fill,None];known[fill]=True;pending[fill]=False
    regions[name]=dict(cx=float(center[0]),cz=float(center[2]),canvas=.28 if bright else .22,color=color)
    report[name]=dict(oldInkTexels=int(np.count_nonzero(mask)),threshold=threshold,bounds=[lo.tolist(),hi.tolist()],center=center.tolist())
logo=bpy.data.images.load(str(R/'01-wrist-trace.png'),check_existing=True);lw,lh=logo.size
ink=np.empty(lw*lh*4,dtype=np.float32);logo.pixels.foreach_get(ink);ink=ink.reshape(lh,lw,4)
def stamp(pixels,part,sign):
    item=regions[part];lu=.5+sign*(x-item['cx'])/item['canvas'];lv=.5+(z-item['cz'])/item['canvas']
    area=valid&(lu>=0)&(lu<=1)&(lv>=0)&(lv<=1)
    # Nonfinite UVs are outside these material faces; substitute zero before integer conversion.
    ix=np.clip((np.nan_to_num(lu)*(lw-1)).astype(int),0,lw-1);iy=np.clip((np.nan_to_num(lv)*(lh-1)).astype(int),0,lh-1)
    alpha=ink[iy,ix,3]*area;pixels[:,:,:3]=pixels[:,:,:3]*(1-alpha[:,:,None])+item['color']*alpha[:,:,None]
left=clean.copy();left[word_mask]=original[word_mask];stamp(left,'disc',1);stamp(left,'cuff',1)
right=clean.copy();stamp(right,'disc',-1);stamp(right,'cuff',-1)
# Reflect only the word's ink delta about its own center, never leather, seams or coloured trim.
# The two canonical symbols are independently centered and reversed by stamp above.
word_delta=np.where(word_mask[:,:,None],original[:,:,:3]-clean[:,:,:3],0.)
bvh=BVHTree.FromPolygons(positions,[list(t.vertices) for t in triangles],all_triangles=True)
cx=regions['word']['cx'];band=valid&(abs(x-cx)<.33)&(z>-.89)&(z<-.74);mapped=0
for yy,xx in np.argwhere(band):
    p=world[yy,xx];hit,normal,fi,distance=bvh.ray_cast(Vector((2*cx-float(p[0]),-2.,float(p[2]))),Vector((0,1,0)),4.)
    if hit is None: continue
    tri=triangles[fi];a,b,c=[positions[i] for i in tri.vertices];ab=b-a;ac=c-a;ap=hit-a;den=ab.dot(ab)*ac.dot(ac)-ab.dot(ac)**2
    if abs(den)<1e-18: continue
    u=(ac.dot(ac)*ap.dot(ab)-ab.dot(ac)*ap.dot(ac))/den;v=(ab.dot(ab)*ap.dot(ac)-ab.dot(ac)*ap.dot(ab))/den
    sample=(1-u-v)*uv[tri.loops[0]].uv+u*uv[tri.loops[1]].uv+v*uv[tri.loops[2]].uv
    sx=min(W-1,max(0,int(sample.x*(W-1))));sy=min(H-1,max(0,int(sample.y*(H-1))))
    right[yy,xx,:3]=np.clip(right[yy,xx,:3]+word_delta[sy,sx],0.,1.);mapped+=1
report['rightWordMappedTexels']=mapped;GLOVE_BRAND_IMAGES={}
for side,pixels in [('Left',left),('Right',right)]:
    image=base.copy();image.name='GloveCanonical'+side;image.pixels.foreach_set(pixels.ravel());image.update();image.filepath_raw=str(R/'out'/'v46kl'/('glove-canonical-'+side.lower()+'.png'));image.file_format='PNG';image.save();image.pack();GLOVE_BRAND_IMAGES[side]=image
# fit_hand_props.py consumes these two corrected images; no mirrored-brand fallback.
# Exposed source-sized comparison shows the complete artwork, without the known bad hand hiding it.
for side in ('Left','Right'):
    preview=source.copy();preview.data=source.data.copy();bpy.context.collection.objects.link(preview);preview.name='glove-brand-'+side
    material=preview.data.materials[0].copy();preview.data.materials[0]=material
    material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].links[0].from_node.image=GLOVE_BRAND_IMAGES[side]
    if side=='Right': preview.matrix_world=Matrix.Diagonal(Vector((-1.,1.,1.,1.)))@preview.matrix_world
    ps=[preview.matrix_world@v.co for v in preview.data.vertices];lo=Vector([min(p[i] for p in ps) for i in range(3)]);hi=Vector([max(p[i] for p in ps) for i in range(3)])
    render_prod([preview],(lo+hi)*.5,max(hi-lo)*1.15,'v46kl/glove-branding-pass3',res=1024,tag=side.lower()+'-',up=(0,0,1),views={'back':(0,-3,.15),'threeq':(2,-3,1),'side':(3,0,.15)})
    preview.hide_render=True
(R/'out'/'v46kl'/'glove-branding-pass3-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
