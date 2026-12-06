#!/usr/bin/env python3
"""Focused CPU checks; no torch, models, GPU, renderer or install required."""
import copy
import importlib.util
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('ghosts-r5-trellis-geometry.py')
spec = importlib.util.spec_from_file_location('geometry', SCRIPT)
geometry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(geometry)


class GeometryTests(unittest.TestCase):
    def test_ply_preserves_raw_positions_indices_and_winding(self):
        vertices = [[-0.5, 0.25, 0], [1, 0, 0], [0, 1, 0], [9, 9, 9]]
        faces = [[2, 0, 1], [0, 1, 2]]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'master.ply'
            self.assertEqual(geometry.write_ply(path, vertices, faces),
                             {'vertices': 4, 'faces': 2})
            header, data = path.read_bytes().split(b'end_header\n', 1)
            self.assertIn(b'element vertex 4', header)
            self.assertIn(b'element face 2', header)
            self.assertIn(b'binary_little_endian', header)
            self.assertEqual(len(data), 4 * 12 + 2 * 13)
            for index, vertex in enumerate(vertices):
                self.assertEqual(struct.unpack_from('<3f', data, index * 12), tuple(vertex))
            for index, face in enumerate(faces):
                self.assertEqual(struct.unpack_from('<B3i', data, 48 + index * 13),
                                 (3, *face))
            with self.assertRaises(FileExistsError):
                geometry.write_ply(path, vertices, faces)

    def test_reject_invalid_shape_or_indices_before_creating_file(self):
        triangle = [[0, 0, 0], [1, 0, 0], [0, 1, 0]]
        cases = [([], [[0, 1, 2]]), (triangle, []),
                 ([[0, 0]], [[0, 0, 0]]),
                 ([[float('nan'), 0, 0]], [[0, 0, 0]]),
                 ([[float('inf'), 0, 0]], [[0, 0, 0]]),
                 (triangle, [[0, 1]]), (triangle, [[0, 1, 3]]),
                 (triangle, [[-1, 0, 1]]), (triangle, [[0.0, 1, 2]]),
                 (triangle, [[False, 1, 2]])]
        with tempfile.TemporaryDirectory() as tmp:
            for vertices, faces in cases:
                with self.subTest(vertices=vertices, faces=faces):
                    path = Path(tmp) / 'invalid.ply'
                    with self.assertRaises(ValueError):
                        geometry.write_ply(path, vertices, faces)
                    self.assertFalse(path.exists())

    def test_config_is_private_and_drops_all_texture_weights(self):
        source = {'args': {
            'models': {'sparse_structure_decoder': 'old/repo/decoder',
                       'shape_slat_decoder': 'ckpts/shape',
                       'shape_slat_flow_model_512': 'ckpts/flow512',
                       'shape_slat_flow_model_1024': 'ckpts/flow1024',
                       'tex_slat_decoder': 'ckpts/texture',
                       'tex_slat_flow_model_512': 'ckpts/tex512',
                       'tex_slat_flow_model_1024': 'ckpts/tex1024'},
            'image_cond_model': {'args': {'model_name': 'remote/dino'}},
            'rembg_model': {'args': {'model_name': 'remote/biref'}},
            'tex_slat_sampler': {'name': 'unused metadata'}}}
        original = copy.deepcopy(source)
        cfg = geometry.make_config(source, '/cache/trellis', '/cache/sparse',
                                   '/cache/dino', '/models/BiRefNet')
        self.assertEqual(source, original)
        args = cfg['args']
        self.assertFalse(any(k.startswith('tex_slat_') for k in args['models']))
        self.assertEqual(args['models']['shape_slat_decoder'], '/cache/trellis/ckpts/shape')
        self.assertEqual(args['models']['sparse_structure_decoder'],
                         '/cache/sparse/ckpts/ss_dec_conv3d_16l8_fp16')
        self.assertEqual(args['image_cond_model']['args']['model_name'], '/cache/dino')
        self.assertEqual(args['rembg_model']['args']['model_name'], '/models/BiRefNet')
        self.assertEqual(args['tex_slat_sampler'], source['args']['tex_slat_sampler'])
        json.dumps(cfg)

    def test_geometry_orchestration_never_uses_full_run_or_texture(self):
        class Pipe:
            models = {'shape_slat_flow_model_512': 'flow512',
                      'shape_slat_flow_model_1024': 'flow1024'}
            def __init__(self):
                self.calls = []
            def get_cond(self, images, resolution):
                self.calls.append(('cond', resolution))
                return resolution
            def sample_sparse_structure(self, cond, resolution, samples):
                self.calls.append(('sparse', cond, resolution, samples))
                return 'coords'
            def sample_shape_slat(self, cond, model, coords):
                self.calls.append(('shape', cond, model, coords))
                return 'slat'
            def sample_shape_slat_cascade(self, *args):
                self.calls.append(('cascade', *args))
                return 'slat', 1024
            def decode_shape_slat(self, slat, resolution):
                self.calls.append(('decode', slat, resolution))
                return ['raw-mesh'], ['unused-subs']
        for kind in ['512', '1024', '1024_cascade']:
            with self.subTest(kind=kind):
                pipe = Pipe()
                mesh, resolution = geometry.infer_shape(pipe, 'preprocessed', kind, 49152)
                self.assertEqual(mesh, 'raw-mesh')
                self.assertEqual(resolution, 512 if kind == '512' else 1024)
                self.assertEqual(pipe.calls[-1], ('decode', 'slat', resolution))
                self.assertIn(('sparse', 512, 64 if kind == '1024' else 32, 1), pipe.calls)
                if kind == '1024_cascade':
                    self.assertIn(('cascade', 512, 1024, 'flow512', 'flow1024',
                                   512, 1024, 'coords', {}, 49152), pipe.calls)
                else:
                    self.assertIn(('shape', resolution, f'flow{resolution}', 'coords'), pipe.calls)

    def test_import_handling_skips_eager_initializer_and_fails_closed(self):
        # An isolated synthetic package tests Python import wiring only. It does
        # not stand in for installed O-Voxel/native/model inference acceptance.
        with tempfile.TemporaryDirectory() as tmp:
            package = Path(tmp) / 'o_voxel'
            package.mkdir()
            (package / '__init__.py').write_text("raise AssertionError('eager init ran')\n")
            (package / 'convert.py').write_text('MARKER = 42\n')
            code = f'''
import importlib.util, sys
sys.path.insert(0, {tmp!r})
spec = importlib.util.spec_from_file_location('geometry', {str(SCRIPT)!r})
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)
g.geometry_imports_only()
from o_voxel import convert
assert convert.MARKER == 42
import cumesh
try:
    cumesh.CuMesh()
except RuntimeError:
    pass
else:
    raise AssertionError('CuMesh was allowed')
for name in ['nvdiffrast', 'nvdiffrast.torch', 'cumesh.cuBVH',
             'o_voxel.postprocess', 'o_voxel.rasterize']:
    try:
        __import__(name)
    except ImportError:
        pass
    else:
        raise AssertionError(name + ' was allowed')
assert not any(k.startswith('nvdiffrast') for k in sys.modules)
'''
            result = subprocess.run([sys.executable, '-c', code], text=True,
                                    capture_output=True)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == '__main__':
    unittest.main(verbosity=2)
