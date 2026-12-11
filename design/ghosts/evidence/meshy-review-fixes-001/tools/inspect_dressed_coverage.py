"""Read-only diagnosis of apparent arm gaps; preserve native masks in final views."""
from collections import Counter
for data in DRESSED.values():data['garments']=[o for o in data['garments'] if len(o.data.polygons)>0]
data=DRESSED['male'];body=data['body'];saved=[p.material_index for p in body.data.polygons];counts=Counter()
for face in body.data.polygons:
    if face.material_index!=len(body.data.materials)-1:continue
    weights=Counter()
    for i in face.vertices:
        for group in body.data.vertices[i].groups:weights[body.vertex_groups[group.group].name]+=group.weight
    counts[weights.most_common(1)[0][0]]+=1
print('NATIVE_COVERAGE_DOMINANT_BONES',dict(counts))
try:
    for face in body.data.polygons:face.material_index=0
    active,facing,_=apply_dressed_frame(data,'flow',120);lo,hi=dressed_bounds(active)
    render_prod(active,(lo+hi)/2,max(hi-lo)*1.15,'v46kl/dressed-coverage-diagnostic',res=1024,up=(0,0,1),views={'unmasked-front':facing*3+Vector((0,0,.12))})
finally:
    for face,index in zip(body.data.polygons,saved):face.material_index=index
