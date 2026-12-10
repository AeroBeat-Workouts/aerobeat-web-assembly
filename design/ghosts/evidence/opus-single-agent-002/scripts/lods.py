hi=make_lod('GhostHigh',3,M); game=make_lod('GhostGame',1,M,blur=1.6)
for o,it in ((hi,14),(game,4)):
    it_scale=1 if o is hi else 0.1
    for reg in (globals().get('SMOOTH') or []): smooth_region(o,*reg[:3],iters=it if len(reg)<4 else max(2,int(reg[3]*it_scale)))
if 'SCULPT' in globals() and SCULPT: sculpt(hi,SCULPT)
cage=bpy.data.objects['GhostCage']; cage.hide_render=True; game.hide_render=True
import bmesh as _b
for o in (hi,game):
    bm=_b.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm,faces=bm.faces); print(o.name,'tris',len(bm.faces)); bm.free()
