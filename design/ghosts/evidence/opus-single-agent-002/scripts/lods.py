hi=make_lod('GhostHigh',3,M); game=make_lod('GhostGame',1,M,blur=1.6)
cage=bpy.data.objects['GhostCage']; cage.hide_render=True; game.hide_render=True
import bmesh as _b
for o in (hi,game):
    bm=_b.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm,faces=bm.faces); print(o.name,'tris',len(bm.faces)); bm.free()
