import bmesh
_bm=bmesh.new(); _bm.from_mesh(bpy.data.objects['GhostCage'].data)
for e in _bm.edges:
    if not e.is_manifold and not (abs(e.verts[0].co.x)<1e-6 and abs(e.verts[1].co.x)<1e-6):
        print('NM', [tuple(round(c,3) for c in v.co) for v in e.verts], len(e.link_faces))
