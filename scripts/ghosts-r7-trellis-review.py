"""CPU-only four neutral views of unchanged raw TRELLIS geometry; no model build."""
import importlib.util
import json
from pathlib import Path
import sys
import bpy
from mathutils import Vector, Matrix


def load_raw(source, reuse, canonical=False):
    if not source.is_file() or not reuse.is_file():
        raise FileNotFoundError('Existing raw PLY and R5 review helper required')
    spec = importlib.util.spec_from_file_location('r5_review', reuse)
    old = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(old)
    scene = old.setup_scene()  # Existing CPU Cycles, no denoising or model runtime.
    scene.render.resolution_x = scene.render.resolution_y = 768
    scene.render.threads = 4
    bpy.ops.wm.ply_import(filepath=str(source))
    obj = bpy.context.object
    obj.name = 'Canonical reconstructed TRELLIS' if canonical else 'Raw R7 TRELLIS — viewing transform only'
    raw = old.bounds(obj)
    center_x = (raw[0][0]+raw[1][0])/2
    center_depth = (raw[0][1]+raw[1][1])/2
    scale = 1.0 if canonical else 3.42/(raw[1][2]-raw[0][2])
    # Raw-only registration. Canonical volume output must pass through unchanged.
    if not canonical:
        for v in obj.data.vertices:
            x, y, z = v.co
            v.co = (-(x-center_x)*scale, (z-raw[0][2])*scale, (y-center_depth)*scale)
        obj.data.update()
    old.clay(obj)
    mat = obj.data.materials[0]
    mat.name = 'Neutral gray clay — no maps'
    mat.diffuse_color = (.45,.45,.45,1)
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.45,.45,.45,1)
    return old, scene, obj, raw, scale


def render_four(scene, output):
    # Existing R6 canonical four cameras and area lighting, not inferred from this mesh.
    target = Vector((0,1.70,0))
    up = Vector((0,1,0))
    created = []
    for name, loc, energy in [('key',(-4,6,-5),1250),('fill',(5,4,-2),750),('rim',(1,5,5),1000)]:
        data = bpy.data.lights.new(name,'AREA')
        data.energy, data.shape, data.size = energy, 'DISK', 5
        light = bpy.data.objects.new(name,data)
        scene.collection.objects.link(light)
        created.append(light)
        light.location = loc
        light.rotation_euler = (target-light.location).to_track_quat('-Z','Y').to_euler()
    data = bpy.data.cameras.new('Canonical neutral raw review')
    camera = bpy.data.objects.new('Canonical neutral raw review',data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    data.type, data.ortho_scale = 'ORTHO', 4.15
    views = [('front',(0,1.70,-8)),('side',(8,1.70,0)),('back',(0,1.70,8)),('threequarter',(5.7,1.90,-5.7))]
    for name, position in views:
        camera.location = position
        forward = (target-camera.location).normalized()
        right = forward.cross(up).normalized()
        image_up = right.cross(forward).normalized()
        camera.rotation_euler = Matrix((right,image_up,-forward)).transposed().to_euler()
        scene.render.filepath = str(output/(name+'.png'))
        bpy.ops.render.render(write_still=True)
    for item in [camera, *created]:
        bpy.data.objects.remove(item, do_unlink=True)
    return views


def main():
    source, output, reuse = map(Path, sys.argv[sys.argv.index('--')+1:])
    output.mkdir(parents=True, exist_ok=False)
    old, scene, obj, raw, scale = load_raw(source, reuse)
    views = render_four(scene, output)
    report = dict(source=str(source), raw_bounds=raw, canonical_bounds=old.bounds(obj),
                  vertices=len(obj.data.vertices), faces=len(obj.data.polygons),
                  raw_up='+Z', raw_front='-Y', canonical_up='+Y', canonical_front='-Z',
                  rotation='(-x,z,y)', uniform_scale=scale, canonical_floor=0.0,
                  cameras=views, ortho_scale=4.15, samples=scene.cycles.samples,
                  raw_master_changed=False, anatomy_edited=False, rigged=False, textured=False)
    (output/'inspection.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report),flush=True)


if __name__ == '__main__':
    main()
