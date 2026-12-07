"""Temporary stage instrumentation of the actual R7 builder, not a new mesh path.

Use the builder's normal CLI with --neutral-only and fresh diagnostic output.
Use --params pointing at actual neutral003/body-parameters.json for native work.
Ordinary Python --self-check compiles anchors and runs the real CPU self-check;
it does not import bpy. A native call needs separate parent GO and normal caps.
"""
import json
import math
from pathlib import Path

BUILDER=Path(__file__).resolve().with_name('ghosts-r7-reference-blender.py')
INSTRUMENTED=None
STAGES=[]


def coordinates(mesh, matrix=None):
    points=[tuple(matrix@v.co) if matrix is not None else tuple(v.co) for v in mesh.vertices]
    finite=all(all(math.isfinite(x) for x in point) for point in points)
    return points,{'vertices':len(points),'finite':finite,
                   'bounds':[[min(p[i] for p in points),max(p[i] for p in points)] for i in range(3)] if points and finite else None}


def checkpoint(stage,obj,lib,rig,out,bpy):
    # Early in-process observer avoids missing this short run between tool turns.
    import os
    group=next(s.split('::',1)[1] for s in Path('/proc/self/cgroup').read_text().splitlines() if s.startswith('0::'))
    cgroup=Path('/sys/fs/cgroup'+group);threads={}
    for path in cgroup.rglob('cgroup.threads'):
        for tid in map(int,path.read_text().split()):
            try:threads[str(tid)]=sorted(os.sched_getaffinity(tid))
            except ProcessLookupError:pass
    assert threads and all(set(mask)<=set(range(8)) for mask in threads.values())
    live={'stage':stage,'cgroup':group,'threads':threads,'allWithin0to7':True,
          'memoryMax':(cgroup/'memory.max').read_text().strip(),
          'memorySwapMax':(cgroup/'memory.swap.max').read_text().strip(),
          'effectiveCPUs':(cgroup/'cpuset.cpus.effective').read_text().strip()}
    with (out/'live-thread-observer.jsonl').open('a') as stream:stream.write(json.dumps(live)+'\n')
    # Diagnostic-only observations; no geometry, weight, pose or modifier edits.
    bpy.context.view_layer.update()
    raw,raw_stats=coordinates(obj.data)
    _,world_stats=coordinates(obj.data,obj.matrix_world)
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=evaluated.to_mesh()
    try:
        deformed,evaluated_stats=coordinates(mesh)
        _,evaluated_world=coordinates(mesh,evaluated.matrix_world)
        displacement=max((math.dist(a,b) for a,b in zip(raw,deformed)),default=0) if len(raw)==len(deformed) and raw_stats['finite'] and evaluated_stats['finite'] else None
    finally:
        evaluated.to_mesh_clear()
    facts={'stage':stage,'object':obj.name,'summary':lib.mesh_summary(obj),
           'rawLocal':raw_stats,'rawWorld':world_stats,
           'evaluatedLocal':evaluated_stats,'evaluatedWorld':evaluated_world,
           'maxRawToEvaluatedDisplacement':displacement,
           'objectMatrixWorld':[list(row) for row in obj.matrix_world],
           'matrixParentInverse':[list(row) for row in obj.matrix_parent_inverse],
           'parent':obj.parent.name if obj.parent else None,
           'modifiers':[{'name':m.name,'type':m.type} for m in obj.modifiers],
           'maxRigBasisError':max(abs(pb.matrix_basis[r][c]-int(r==c)) for pb in rig.pose.bones for r in range(4) for c in range(4))}
    with (out/'stage-facts.jsonl').open('a') as stream:stream.write(json.dumps(facts,allow_nan=False)+'\n')
    print('R7_TOPOLOGY_STAGE '+json.dumps(facts,allow_nan=False),flush=True)
    if stage=='after_join':
        (out/'instrumented-source.py').write_text(INSTRUMENTED)
        (out/'diagnostic-driver.py').write_text(Path(__file__).read_text())
    # These are stage evidence, not product exports. They retain the state on
    # both sides of a later bad stage without guessing which stage is at fault.
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(stage+'.blend')))


def instrument(source):
    boundaries=[
        ("    bpy.ops.object.join(); high=bpy.context.object;high.name='R7 high'",'after_join','high',4),
        ("    bpy.ops.object.modifier_apply(modifier=mod.name)\n    bm=bmesh.new();bm.from_mesh(high.data)",'after_native_remesh','high',4),
        ("    mod=high.modifiers.new('R7 gentle union smoothing','SMOOTH');mod.factor=.45;mod.iterations=2\n    bpy.ops.object.modifier_apply(modifier=mod.name)",'after_smooth','high',4),
        ("    decimate(high,p['high_triangles'])",'after_high_decimate','high',4),
        ("    low.name='R7 low';decimate(low,p['low_triangles'])",'after_low_decimate','low',4),
        ("        weights[label].update(lib.mesh_summary(obj))",'after_skin_','obj',8),
    ]
    for anchor,stage,obj,indent in boundaries:
        assert source.count(anchor)==1, 'Diagnostic boundary missing/ambiguous: '+stage
        call=' '*indent+f"_r7_checkpoint({stage!r}"+("+label" if stage=='after_skin_' else '')+f",{obj},lib,rig,out,bpy)"
        if stage=='after_native_remesh':
            # Observe immediately after modifier application, before winding pass.
            before,after=anchor.split('\n',1)
            source=source.replace(anchor,before+'\n'+call+'\n'+after)
        else:
            source=source.replace(anchor,anchor+'\n'+call)
        STAGES.append(stage)
    stop="    if not args.neutral_only:\n        pose_ns="
    assert source.count(stop)==1
    source=source.replace(stop,"    print('R7_TOPOLOGY_DIAGNOSTIC_COMPLETE no render/export',flush=True)\n    raise SystemExit(0)\n"+stop)
    compile(source,str(BUILDER),'exec')
    return source


if __name__=='__main__':
    INSTRUMENTED=instrument(BUILDER.read_text())
    print('R7_DIAGNOSTIC_SOURCE_READY '+json.dumps({'boundaries':STAGES,'stopBeforePoseRenderExport':True}),flush=True)
    scope={'__name__':'__main__','__file__':str(BUILDER),'_r7_checkpoint':checkpoint}
    exec(compile(INSTRUMENTED,str(BUILDER),'exec'),scope)
