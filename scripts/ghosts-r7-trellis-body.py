"""Direct high/low decimation of an already-canonical reconstructed CPU surface."""
import importlib.util
import json
from pathlib import Path
import sys
import bpy
import bmesh


def module(path, name):
    spec = importlib.util.spec_from_file_location(name,path)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


def require_closed(facts):
    if facts['connectedComponents'] != 1 or any(facts[k] for k in
            ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges')):
        raise ValueError('Invalid derived body surface; stop without fallback')


def main():
    source, output, r5, r6 = map(Path,sys.argv[sys.argv.index('--')+1:])
    output.mkdir(parents=True,exist_ok=False)
    review = module(Path(__file__).with_name('ghosts-r7-trellis-review.py'),'raw_review')
    lib = module(r6,'r6_mesh_facts')
    ply = module(r5.with_name('ghosts-r5-trellis-geometry.py'),'raw_ply_writer')
    old, scene, surface, input_bounds, _ = review.load_raw(source,r5,canonical=True)
    scene.view_settings.exposure = -.7
    report = dict(source=str(source),input_bounds=input_bounds,input_already_canonical=True,
                  registration_applied=False,uniform_scale_applied_here=1.0,
                  canonical_up='+Y',canonical_front='-Z',canonical_floor=0,
                  canonical_height=3.42,raw_master_changed=False,
                  rigged=False,existing_hands_qualified=False,stages={})
    def save_surface(path, obj):
        obj.data.calc_loop_triangles()
        return ply.write_ply(path,[tuple(v.co) for v in obj.data.vertices],
            [tuple(t.vertices) for t in obj.data.loop_triangles])
    def record(stage, obj, budget=None):
        facts = lib.mesh_summary(obj)
        facts['bounds'] = old.bounds(obj)
        facts['eulerCharacteristic'] = len(obj.data.vertices)-len(obj.data.edges)+len(obj.data.polygons)
        bm = bmesh.new(); bm.from_mesh(obj.data)
        facts['wireEdges'] = sum(e.is_wire for e in bm.edges)
        facts['overfullEdges'] = sum(len(e.link_faces)>2 for e in bm.edges)
        bm.free()
        closed = facts['connectedComponents'] == 1 and not any(facts[k] for k in
            ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges'))
        facts['genus'] = (2-facts['eulerCharacteristic'])/2 if closed else None
        if not closed or (budget is not None and facts['triangles']>budget):
            facts['rejected_surface'] = stage+'-rejected.ply'
            save_surface(output/facts['rejected_surface'],obj)
        report['stages'][stage] = facts
        (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')
        print(stage+' '+json.dumps(facts),flush=True)
        return facts
    require_closed(record('canonical_input_before_operations',surface))
    high = surface.copy(); high.data = surface.data.copy()
    scene.collection.objects.link(high); high.name = 'R7 TRELLIS high body — no rig'
    surface.hide_render = True; surface.hide_set(True)
    report['high_decimation'] = old.decimate(high,120000)
    report['high_cleanup'] = old.cleanup(high)
    facts = record('high_after_decimate_cleanup',high,120000)
    require_closed(facts)
    if facts['triangles'] > 120000:
        raise ValueError('High body budget not reached; no fallback')
    low = high.copy(); low.data = high.data.copy()
    scene.collection.objects.link(low); low.name = 'R7 TRELLIS low body — hand budget reserved'
    report['low_decimation'] = old.decimate(low,5000)
    report['low_cleanup'] = old.cleanup(low)
    facts = record('low_after_decimate_cleanup',low,5000)
    require_closed(facts)
    if facts['triangles'] > 5000:
        raise ValueError('Low body budget not reached; no fallback')
    report['body_files'] = {}
    for label, obj in [('high',high),('low',low)]:
        path = output/(label+'-body.ply')
        report['body_files'][path.name] = save_surface(path,obj)
    (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')
    for label, obj, other in [('high',high,low),('low',low,high)]:
        obj.hide_render = False; other.hide_render = True
        directory = output/label; directory.mkdir()
        review.render_four(scene,directory)
    high.hide_render = False; low.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'body.blend'))
    (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    main()
