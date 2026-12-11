"""Read-only test: do UV-duplicate rest points diverge in current morphs?"""
from mathutils.kdtree import KDTree
report={}
for sex,d in BODIES.items():
    points=BASE_WORLD[sex];m=d['mesh'];tree=KDTree(len(points))
    for i,p in enumerate(points): tree.insert(p,i)
    tree.balance();pairs=[]
    for i,p in enumerate(points):
        for other,j,distance in tree.find_range(p,1e-5):
            if j>i: pairs.append((i,j,distance))
    report[sex]={'nearCoincidentRestPairs':len(pairs)}
    for kind in ('grip','fist'):
        target=[m.matrix_world@v.co for v in m.data.shape_keys.key_blocks[kind].data]
        divergences=sorted([{'ids':[i,j],'restDistance':distance,'posedDistance':(target[i]-target[j]).length,'rest':[list(points[i]),list(points[j])],'posed':[list(target[i]),list(target[j])]} for i,j,distance in pairs],key=lambda item:item['posedDistance'],reverse=True)
        report[sex][kind]={'pairsSeparatingOver1mm':sum(v['posedDistance']>.001 for v in divergences),'maxPairs':divergences[:6]}
(R/'out'/'v46kl'/'hand-seam-diagnosis.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
