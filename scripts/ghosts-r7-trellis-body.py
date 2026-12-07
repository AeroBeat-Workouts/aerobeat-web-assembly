"""Derive unrigged high/low body copies with the existing R5 geometry recipe."""
import importlib.util
import json
from pathlib import Path
import sys
import bpy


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
    old, scene, raw, raw_bounds, scale = review.load_raw(source,r5)
    scene.view_settings.exposure = -.7
    report = dict(raw_bounds=raw_bounds, uniform_scale=scale, canonical_floor=0,
                  canonical_height=3.42, canonical_up='+Y', canonical_front='-Z',
                  rotation='(-x,z,y)', raw_master_changed=False, rigged=False,
                  existing_hands_qualified=False, stages={})
    def record(stage, obj):
        facts = lib.mesh_summary(obj)
        facts['bounds'] = old.bounds(obj)
        facts['eulerCharacteristic'] = len(obj.data.vertices)-len(obj.data.edges)+len(obj.data.polygons)
        closed = facts['connectedComponents'] == 1 and not any(facts[k] for k in
            ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges'))
        facts['genus'] = (2-facts['eulerCharacteristic'])/2 if closed else None
        report['stages'][stage] = facts
        (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')
        print(stage+' '+json.dumps(facts),flush=True)
        return facts
    record('raw_before_operations',raw)
    high = raw.copy(); high.data = raw.data.copy()
    scene.collection.objects.link(high); high.name = 'R7 TRELLIS high body — no rig'
    raw.hide_render = True; raw.hide_set(True)
    # Observed 001 raw holes/nonmanifold edges require reconstruction BEFORE collapse.
    report['reconstruction_pre_cleanup'] = old.cleanup(high)
    old.activate(high)
    repair = high.modifiers.new('R5 native closed-surface reconstruction','REMESH')
    repair.mode = 'SMOOTH'; repair.octree_depth = 9; repair.scale = .9
    repair.use_remove_disconnected = True; repair.threshold = .01
    repair.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=repair.name)
    report['reconstruction_cleanup'] = old.cleanup(high)
    require_closed(record('after_native_reconstruction_cleanup',high))
    report['high_decimation'] = old.decimate(high,120000)
    report['high_cleanup'] = old.cleanup(high)
    facts = record('high_after_decimate_cleanup',high)
    require_closed(facts)
    if facts['triangles'] > 120000:
        raise ValueError('High body budget not reached; no fallback')
    low = high.copy(); low.data = high.data.copy()
    scene.collection.objects.link(low); low.name = 'R7 TRELLIS low body — hand budget reserved'
    old.activate(low)
    # Existing R5 planned low-surface recipe, NOT a failure-triggered alternative.
    remesh = low.modifiers.new('R5 low manifold surface','REMESH')
    remesh.mode = 'SMOOTH'; remesh.octree_depth = 8; remesh.scale = .9
    remesh.use_remove_disconnected = True; remesh.threshold = .01
    remesh.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    report['low_remesh_cleanup'] = old.cleanup(low)
    require_closed(record('low_after_planned_remesh_cleanup',low))
    report['low_decimation'] = old.decimate(low,5000)
    report['low_cleanup'] = old.cleanup(low)
    facts = record('low_after_decimate_cleanup',low)
    require_closed(facts)
    if facts['triangles'] > 5000:
        raise ValueError('Low body budget not reached; no fallback')
    # Handoff to the separate hand/R6 integration lane: canonical unrigged geometry.
    report['body_files'] = {}
    for label, obj in [('high',high),('low',low)]:
        obj.data.calc_loop_triangles()
        path = output/(label+'-body.ply')
        report['body_files'][path.name] = ply.write_ply(path,
            [tuple(v.co) for v in obj.data.vertices],
            [tuple(t.vertices) for t in obj.data.loop_triangles])
    (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')
    for label, obj, other in [('high',high,low),('low',low,high)]:
        obj.hide_render = False; other.hide_render = True
        directory = output/label; directory.mkdir()
        review.render_four(scene,directory)
    high.hide_render = False; low.hide_render = True
    # Working geometry only; no armature, weights, animation, textures or model exporter.
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'body.blend'))
    (output/'geometry.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    main()
