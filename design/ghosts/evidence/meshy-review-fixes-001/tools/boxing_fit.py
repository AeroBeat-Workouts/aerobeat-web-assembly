"""Bake the approved Boxing fit from the original fitted GLBs at 23f8caac."""
import json
import math
import struct
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
FITTED = Path(__file__).resolve().parents[1] / 'fitted'


def ramp(x):
    return min(1, max(0, x))


def shell(x, y, z, b):
    cx, cy, cz = (.01032, 3.26958, .03067) if b else (-.00367, 3.27047, .06606)
    chin = ramp((3.2-y)/.13) * ramp(-z/.1)
    return (cx + (x-cx)*(.84 if b else .87),
            cy + (y-cy)*(.90 if b else .92) - (.012 if b else .01) - chin*.014,
            cz + (z-cz)*(.87 if b else .95) - (.048 if b else .012) - chin*(.034 if b else .012))


def tuck(x, y, z, b):
    if y < 3.01:
        return x, y, z
    top = ramp((y-3.36)/.13)
    rear = ramp((z-.11)/.15) * ramp((y-3.01)/.2)
    lock = ramp((abs(x)-.07)/.07) * ramp((y-3.08)/.12) * ramp((.01-z)/.1) if b else 0
    # Tuck the loose right lock below the ear pad, not the cheek or jaw.
    side = ramp((x-.14)/.075) * ramp((3.23-y)/.09) * ramp((.03-z)/.09) if b else 0
    return (x*(1-.18*lock)-.037*side, y-top*(.060 if b else .042),
            z-rear*(.122 if b else .024)+.046*lock)


def normal_at(point, normal, deform, b):
    # Transform split normals with the cofactor of the local deformation gradient.
    columns = []
    for i in range(3):
        p = list(point)
        p[i] += .00001
        hi = deform(*p, b)
        p[i] -= .00002
        lo = deform(*p, b)
        columns.append([(h-l)/.00002 for h, l in zip(hi, lo)])
    result = [0., 0., 0.]
    for i, weight in enumerate(normal):
        u, v = columns[i-2], columns[i-1]
        for j in range(3):
            result[j] += weight*(u[j-2]*v[j-1]-u[j-1]*v[j-2])
    length = math.hypot(*result)
    return [value/length for value in result]


def bake(source, target, deform, b):
    raw = subprocess.check_output(['git', 'show', '23f8caac:'+str(source.relative_to(ROOT))], cwd=ROOT)
    end = 20 + struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:end])
    data = bytearray(raw[end+8:])
    attrs = doc['meshes'][0]['primitives'][0]['attributes']

    def vectors(name):
        acc = doc['accessors'][attrs[name]]
        view = doc['bufferViews'][acc['bufferView']]
        assert acc['componentType'] == 5126 and view.get('byteStride', 12) == 12
        offset = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
        return acc, offset, list(struct.iter_unpack('<3f', data[offset:offset+12*acc['count']]))

    pos, start, points = vectors('POSITION')
    _, nstart, normals = vectors('NORMAL')
    for i, (point, normal) in enumerate(zip(points, normals, strict=True)):
        fitted = deform(*point, b)
        if fitted != point:
            struct.pack_into('<3f', data, start+i*12, *fitted)
            struct.pack_into('<3f', data, nstart+i*12, *normal_at(point, normal, deform, b))
    for name in ('POSITION', 'NORMAL'):
        acc, _, values = vectors(name)
        for key, fn in [('min', min), ('max', max)]:
            if key in acc:
                acc[key] = list(map(fn, zip(*values)))
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    target.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28+len(meta)+len(data), len(meta), b'JSON') + meta + raw[end:end+8] + data)
    print(target.name, 'width', pos['max'][0]-pos['min'][0])


if __name__ == '__main__':
    for style in ('male', 'female'):
        helmet = FITTED / 'gear' / f'ghost-{style}-headgear.glb'
        bake(helmet, helmet, shell, style == 'female')
        bake(FITTED / f'ghost-{style}-meshy-001.glb', FITTED / f'ghost-{style}-boxing-meshy-001.glb', tuck, style == 'female')
