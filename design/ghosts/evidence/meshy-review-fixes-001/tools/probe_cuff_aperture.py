"""Read-only actual cuff-aperture rays at the observed wrist-entry section."""
from mathutils.bvhtree import BVHTree
sections=json.loads((R/'out/v46kl/glove-cuff-check.json').read_text())
for sex,sides in FIT_PROPS.items():
    for side,props in sides.items():
        data=sections[sex+'-'+side];obj=props['glove'];w=Vector(HAND_FITS[sex][side]['joint']);sign=1 if side=='Right' else -1
        box=data['cuffOuterYZ'];center=Vector((w.x+sign*data['cuffStationOutX'],(box[0]+box[1])/2,(box[2]+box[3])/2))
        tree=BVHTree.FromPolygons([obj.matrix_world@v.co for v in obj.data.vertices],[list(p.vertices) for p in obj.data.polygons],all_triangles=True)
        distances=[tree.ray_cast(center,Vector((0,0,direction)),1.)[3] for direction in (-1,1)]
        assert all(d is not None and d>0 for d in distances),(sex,side,distances)
        height=sum(distances);body_height=data['forearmYZ'][3]-data['forearmYZ'][2]
        print('CUFF_APERTURE',json.dumps(dict(sex=sex,side=side,innerDepth=height,bodyDepth=body_height,depthScaleFor005Clearance=(body_height+.010)/height,rayDistances=distances)))
