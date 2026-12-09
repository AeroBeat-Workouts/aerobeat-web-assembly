#!/usr/bin/env python3
"""Reference saber preparation. No model or Blender loads during `crops`.

Shape generation deliberately delegates to the existing guarded shape-only runner;
never use the pilot's textured run_trellis.py. Built with DINOv3.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys

SOURCE = Path('/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/aerobeat-render-flow-sword.png')
DEFAULT_OUT = Path(__file__).resolve().parents[1] / 'design/ghosts/evidence/round7-reference-equipment-001/flow'
# Literal source pixels; no layout headings, captions, lifestyle panel, or redrawing.
BOXES = {
    'front-blue': (261, 0, 369, 550),
    'side-blue': (534, 0, 640, 550),
    'back-blue': (789, 0, 910, 550),
    'three-quarter-blue-context': (1063, 0, 1228, 555),
    'detail-emitter': (0, 631, 242, 954),
    'detail-grip': (246, 631, 446, 954),
    'detail-strap': (450, 631, 636, 954),
    'detail-shell': (641, 631, 859, 954),
}
# Source-image coordinates, excluding the neighbouring green saber. The dark
# strap at left is retained; surrounding background is discarded, never filled.
THREE_QUARTER = [(1198, 9), (1216, 9), (1225, 23), (1188, 257),
                 (1197, 280), (1193, 311), (1171, 344), (1145, 450),
                 (1142, 495), (1126, 534), (1104, 542), (1074, 534),
                 (1064, 510), (1069, 468), (1090, 415), (1111, 380),
                 (1126, 329), (1119, 303), (1123, 279), (1143, 253),
                 (1186, 44)]


def crops(source, output):
    from PIL import Image, ImageDraw
    literal = output / 'reference-crops'
    prep = output / 'generation-input'
    literal.mkdir(parents=True, exist_ok=True)
    prep.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        if image.size != (1448, 1086):
            raise ValueError('Crop coordinates require the original 1448x1086 sheet')
        for name, box in BOXES.items():
            image.crop(box).save(literal / (name + '.png'))
        mask = Image.new('L', image.size, 0)
        ImageDraw.Draw(mask).polygon(THREE_QUARTER, fill=255)
        product = image.convert('RGBA')
        product.putalpha(mask)
        product = product.crop(BOXES['three-quarter-blue-context'])
        product.save(prep / 'three-quarter-blue-alpha.png')
        preview = Image.new('RGBA', product.size, (240, 244, 248, 255))
        preview.alpha_composite(product)
        preview.convert('RGB').save(prep / 'three-quarter-blue-preview.png')
        # Preserve the full front strap while excluding the layout-logo sliver.
        front = image.crop(BOXES['front-blue']).convert('RGBA')
        front_mask = Image.new('L', front.size, 255)
        ImageDraw.Draw(front_mask).rectangle((0, 0, 25, 190), fill=0)
        front.putalpha(front_mask)
        front.save(prep / 'front-blue-product-only.png')
        front_preview = Image.new('RGBA', front.size, (240, 244, 248, 255))
        front_preview.alpha_composite(front)
        front_preview.convert('RGB').save(prep / 'front-blue-preview.png')
        # An opaque neutral silhouette removes transparent-blade ambiguity for
        # shape inference. This is explicitly separate from literal evidence.
        neutral = Image.new('RGBA', product.size, (180, 180, 180, 255))
        neutral.putalpha(product.getchannel('A'))
        neutral.save(prep / 'three-quarter-shape-neutral.png')
    (output / 'crops.json').write_text(json.dumps({
        'original': str(source), 'literal_boxes_xyxy': BOXES,
        'generation_polygon_source_xy': THREE_QUARTER,
        'canonical_variant': 'blue', 'original_modified': False,
        'note': 'Product markings remain in literal pixels. No layout text/person. Context 3q rectangle contains a neighbouring product edge; only alpha-separated version is a generation input. Neutral silhouette is preprocessing, not reference evidence.'
    }, indent=2) + '\n')


def inspect_raw(source, output):
    """First Blender stage: four raw views, no decimation/cleanup/registration.

    Run only after the parent's separate serial release. Keep the original raw
    +Z-up/-Y-front axes; any later alignment must follow observed geometry.
    """
    import bpy
    from mathutils import Vector
    if not source.is_file():
        raise FileNotFoundError(source)
    output.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 8
    scene.render.resolution_x = scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.world = bpy.data.worlds.new('Raw review plain world')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .18, .21, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .6
    bpy.ops.wm.ply_import(filepath=str(source))
    raw = bpy.context.object
    raw.name = 'TRELLIS raw saber — unchanged geometry'
    # Smooth normals/clay are for inspection only; never weld, remesh, simplify
    # or replace generated pieces before opening the actual four renders.
    for polygon in raw.data.polygons:
        polygon.use_smooth = True
    material = bpy.data.materials.new('raw-inspection/clay')
    material.use_nodes = True
    material.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.42, .46, .5, 1)
    material.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .65
    raw.data.materials.clear()
    raw.data.materials.append(material)
    minimum = [min(v.co[i] for v in raw.data.vertices) for i in range(3)]
    maximum = [max(v.co[i] for v in raw.data.vertices) for i in range(3)]
    center = Vector([(a+b)/2 for a,b in zip(minimum,maximum)])
    span = max(b-a for a,b in zip(minimum,maximum))
    for name, offset, energy in [('key',(-2,-3,3),450),('fill',(3,-1,1),220),('rim',(0,3,2),320)]:
        data = bpy.data.lights.new(name, 'AREA')
        data.energy = energy * span * span
        data.shape, data.size = 'DISK', 2 * span
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = center + Vector(offset) * span
        obj.rotation_euler = (center-obj.location).to_track_quat('-Z','Y').to_euler()
    data = bpy.data.cameras.new('Raw inspection fixed azimuths')
    data.type, data.ortho_scale = 'ORTHO', span * 1.16
    camera = bpy.data.objects.new('Raw inspection fixed azimuths', data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    views = [('front',(0,-3,0)),('side',(3,0,0)),('back',(0,3,0)),('three-quarter',(2.12,-2.12,.25))]
    for name, offset in views:
        camera.location = center + Vector(offset) * span
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath = str(output / (name + '.png'))
        bpy.ops.render.render(write_still=True)
    raw.data.calc_loop_triangles()
    report = {'source': str(source), 'vertices': len(raw.data.vertices),
              'triangles': len(raw.data.loop_triangles), 'rawBounds': [minimum, maximum],
              'rawUp': '+Z', 'rawFront': '-Y', 'geometryEdited': False,
              'registered': False, 'decimated': False, 'textured': False,
              'views': [name for name,_ in views], 'stage': 'raw inspection ONLY',
              'next': 'Open all four actual views before selecting corrections/retopology.'}
    (output / 'inspection.json').write_text(json.dumps(report, indent=2)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'raw-inspection.blend'))
    print(json.dumps(report), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    crop = sub.add_parser('crops')
    crop.add_argument('--source', type=Path, default=SOURCE)
    crop.add_argument('--output', type=Path, default=DEFAULT_OUT)
    shape = sub.add_parser('shape', help='HEAVY: only after parent serial admission')
    shape.add_argument('image', type=Path)
    shape.add_argument('output', type=Path)
    shape.add_argument('--root', type=Path, default=Path('/w'))
    shape.add_argument('--seed', type=int, default=31)
    inspect = sub.add_parser('inspect-raw', help='HEAVY Blender: separate serial release required')
    inspect.add_argument('source', type=Path)
    inspect.add_argument('output', type=Path)
    cleanup = sub.add_parser('cleanup', help='HEAVY Blender: observed correction; separate release required')
    cleanup.add_argument('source', type=Path)
    cleanup.add_argument('output', type=Path)
    argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    if args.command == 'crops':
        crops(args.source, args.output)
    elif args.command == 'inspect-raw':
        inspect_raw(args.source, args.output)
    elif args.command == 'cleanup':
        import importlib.util
        path = Path(__file__).with_name('ghosts-r7-reference-saber-cleanup.py')
        spec = importlib.util.spec_from_file_location('reference_saber_cleanup', path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        module.run(args.source, args.output)
    else:
        runner = Path(__file__).with_name('ghosts-r5-trellis-geometry.py')
        subprocess.run([sys.executable, str(runner), str(args.image), str(args.output),
                        '--root', str(args.root), '--seed', str(args.seed),
                        '--pipeline-type', '512', '--max-num-tokens', '16384'], check=True)


if __name__ == '__main__':
    main()
