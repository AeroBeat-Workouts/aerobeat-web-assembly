#!/usr/bin/env python3
"""Raw TRELLIS.2 shape master, no texture, cleanup, remesh, bake or simplification.

For installed source 75fbf018, using the existing pilot image/cache/shims.
Call path: preprocess_image -> get_cond -> sample_sparse_structure ->
sample_shape_slat[_cascade] -> decode_shape_slat ->
FlexiDualGridVaeDecoder.forward -> SparseUnetVaeDecoder.forward ->
o_voxel.convert.flexible_dual_grid_to_mesh(train=False) -> Mesh -> write_ply.
Cascade also calls SparseUnetVaeDecoder.upsample. Converter uses torch and
O-Voxel _C hashmap_insert_3d_idx_as_val_cuda/hashmap_lookup_3d_cuda, not BVH.

Observed import hazards: o_voxel.__init__ eagerly imports postprocess and
rasterize (including nvdiffrast); Mesh's module eagerly imports cumesh, although
Mesh.__init__ only casts tensors. Bypass ONLY the O-Voxel package initializer;
provide a fail-on-use cumesh placeholder and deny rasterizer imports. Never
call pipeline.run/decode_latent (the latter calls fill_holes), texture methods,
Mesh cleanup methods or a textured exporter. These guards enforce the explicit
no-nvdiffrast requirement, not blanket licence clearance or GPU validation.
CPU tests do not exercise model inference or establish native binary provenance.
"""

import argparse
import copy
import importlib.abc
import importlib.machinery
import importlib.util
import json
import math
import numbers
import os
from pathlib import Path
import struct
import sys
import time
import types


def make_config(source, snapshot, sparse_snapshot, dino_snapshot, biref):
    """Copy installed substitutions, dropping every texture model weight."""
    cfg = copy.deepcopy(source)
    args = cfg['args']
    args['models'] = {
        name: str(Path(snapshot) / value) if value.startswith('ckpts/') else value
        for name, value in args['models'].items()
        if not name.startswith('tex_slat_')
    }
    args['models']['sparse_structure_decoder'] = str(
        Path(sparse_snapshot) / 'ckpts/ss_dec_conv3d_16l8_fp16')
    args['image_cond_model']['args']['model_name'] = str(dino_snapshot)
    args['rembg_model']['args']['model_name'] = str(biref)
    # Retain unused texture sampler/normalization metadata: installed
    # from_pretrained reads these unconditionally, but loads no texture models.
    return cfg


def cached_snapshot(root, repo):
    candidates = sorted((root / 'hf/hub' / ('models--' + repo.replace('/', '--')) /
                         'snapshots').glob('*'))
    candidates = [p for p in candidates if p.is_dir()]
    if len(candidates) != 1:
        raise RuntimeError(f'Expected one installed {repo} snapshot; found {candidates}')
    return candidates[0]


class GeometryImportsOnly(importlib.abc.MetaPathFinder):
    def find_spec(self, fullname, path=None, target=None):
        if (fullname.split('.')[0] in {'nvdiffrast', 'cumesh'} or
                fullname in {'o_voxel.postprocess', 'o_voxel.rasterize'}):
            raise ImportError(f'Shape-only export forbids {fullname}')
        return None


class UnusedCuMesh(types.ModuleType):
    def __getattr__(self, name):
        if name.startswith('__'):
            raise AttributeError(name)
        raise RuntimeError(f'Shape-only export forbids cumesh.{name}')


def geometry_imports_only():
    """Install before torch/TRELLIS; no restricted module is imported/executed."""
    for name in sys.modules:
        if name.split('.')[0] in {'nvdiffrast', 'cumesh', 'o_voxel'}:
            raise RuntimeError(f'Need a fresh process; {name} already loaded')
    spec = importlib.machinery.PathFinder.find_spec('o_voxel')
    if spec is None or not spec.submodule_search_locations:
        raise ImportError('Installed O-Voxel package not found')
    # Preserve real installed submodule/extension search paths, skip eager init.
    package_spec = importlib.machinery.ModuleSpec('o_voxel', loader=None,
                                                 is_package=True)
    package_spec.submodule_search_locations = list(spec.submodule_search_locations)
    sys.modules['o_voxel'] = importlib.util.module_from_spec(package_spec)
    sys.modules['cumesh'] = UnusedCuMesh('cumesh')
    sys.meta_path.insert(0, GeometryImportsOnly())


def infer_shape(pipe, image, pipeline_type, max_num_tokens):
    """The installed run() geometry branch, stopping before texture sampling."""
    if pipeline_type not in {'512', '1024', '1024_cascade'}:
        raise ValueError(f'Unsupported geometry pipeline: {pipeline_type}')
    cond_512 = pipe.get_cond([image], 512)
    cond_1024 = pipe.get_cond([image], 1024) if pipeline_type != '512' else None
    coords = pipe.sample_sparse_structure(cond_512, 64 if pipeline_type == '1024' else 32, 1)
    if pipeline_type == '1024_cascade':
        slat, resolution = pipe.sample_shape_slat_cascade(
            cond_512, cond_1024,
            pipe.models['shape_slat_flow_model_512'],
            pipe.models['shape_slat_flow_model_1024'],
            512, 1024, coords, {}, max_num_tokens)
    else:
        resolution = int(pipeline_type)
        slat = pipe.sample_shape_slat(
            cond_512 if resolution == 512 else cond_1024,
            pipe.models[f'shape_slat_flow_model_{resolution}'], coords)
    meshes, _subs = pipe.decode_shape_slat(slat, resolution)
    if len(meshes) != 1:
        raise RuntimeError(f'Expected one master mesh, got {len(meshes)}')
    return meshes[0], resolution


def validate_mesh(vertices, faces):
    """Accept Nx3 finite positions and Mx3 zero-based integer triangles only."""
    if not len(vertices) or not len(faces):
        raise ValueError('Mesh must contain vertices and triangles')
    for vertex in vertices:
        if len(vertex) != 3 or any(not isinstance(v, numbers.Real) or
                                   not math.isfinite(v) for v in vertex):
            raise ValueError('Vertices must be finite Nx3 positions')
    for face in faces:
        if len(face) != 3 or any(isinstance(i, bool) or
                                 not isinstance(i, numbers.Integral) or
                                 i < 0 or i >= len(vertices) for i in face):
            raise ValueError('Faces must be Mx3 in-range integer indices')
    if len(vertices) > 2147483647:
        raise ValueError('PLY int32 index capacity exceeded')


def write_ply(path, vertices, faces):
    """Write raw float32 positions/int32 triangles; keep order/winding/units."""
    validate_mesh(vertices, faces)
    header = ('ply\nformat binary_little_endian 1.0\n'
              f'element vertex {len(vertices)}\n'
              'property float x\nproperty float y\nproperty float z\n'
              f'element face {len(faces)}\n'
              'property list uchar int vertex_indices\nend_header\n')
    with Path(path).open('xb') as out:
        out.write(header.encode('ascii'))
        for vertex in vertices:
            out.write(struct.pack('<3f', *vertex))
        for face in faces:
            out.write(struct.pack('<B3i', 3, *face))
    return {'vertices': len(vertices), 'faces': len(faces)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('image', type=Path)
    parser.add_argument('output', type=Path, help='New, private output directory')
    parser.add_argument('--root', type=Path, default=Path('/w'))
    parser.add_argument('--seed', type=int, default=0)
    parser.add_argument('--pipeline-type', choices=['512', '1024', '1024_cascade'],
                        default='1024_cascade')
    parser.add_argument('--max-num-tokens', type=int, default=49152)
    args = parser.parse_args()
    root, output = args.root.resolve(), args.output.resolve()
    shared = root / 'trellis_local'
    if output == shared or shared in output.parents:
        parser.error('Output must not be in shared trellis_local')
    if not args.image.is_file():
        parser.error('Input image does not exist')
    snapshot = cached_snapshot(root, 'microsoft/TRELLIS.2-4B')
    sparse = cached_snapshot(root, 'microsoft/TRELLIS-image-large')
    dino = cached_snapshot(root, 'camenduru/dinov3-vitl16-pretrain-lvd1689m')
    source = json.loads((snapshot / 'pipeline.json').read_text())
    cfg = make_config(source, snapshot, sparse, dino, root / 'models_local/BiRefNet')
    output.mkdir(parents=True, exist_ok=False)
    config_dir = output / 'config'
    config_dir.mkdir()
    (config_dir / 'pipeline.json').write_text(json.dumps(cfg, indent=2) + '\n')
    os.environ['HF_HUB_OFFLINE'] = '1'
    os.environ['TRANSFORMERS_OFFLINE'] = '1'
    os.environ.setdefault('HF_HOME', str(root / 'hf'))
    os.environ.setdefault('PYTORCH_CUDA_ALLOC_CONF', 'expandable_segments:True')
    sys.path.insert(0, str(root / 'src/TRELLIS.2'))
    geometry_imports_only()
    import torch
    from PIL import Image
    from trellis2.pipelines import Trellis2ImageTo3DPipeline
    started = time.monotonic()
    pipe = Trellis2ImageTo3DPipeline.from_pretrained(str(config_dir))
    pipe.rembg_model.model.float()  # Installed BiRefNet substitution needs fp32.
    pipe.cuda()
    with torch.no_grad(), Image.open(args.image) as image:
        preprocessed = pipe.preprocess_image(image)
        preprocessed.save(output / 'preprocessed.png')
        torch.manual_seed(args.seed)
        mesh, resolution = infer_shape(pipe, preprocessed, args.pipeline_type,
                                       args.max_num_tokens)
        # Do not invoke Mesh.cpu() or any cleanup/exporter; copy raw tensors only.
        counts = write_ply(output / 'master.ply',
                           mesh.vertices.detach().cpu().numpy(),
                           mesh.faces.detach().cpu().numpy())
    counts.update(input=str(args.image.resolve()), seed=args.seed,
                  pipeline_type=args.pipeline_type, resolution=resolution,
                  preprocessing_size=list(preprocessed.size),
                  seconds=time.monotonic() - started,
                  peak_torch_allocated_bytes=torch.cuda.max_memory_allocated(),
                  mesh='master.ply', processed=False, textured=False)
    (output / 'counts.json').write_text(json.dumps(counts, indent=2) + '\n')
    print(json.dumps(counts), flush=True)


if __name__ == '__main__':
    main()
