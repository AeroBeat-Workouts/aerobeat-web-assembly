"""Reference illustration over an immutable existing GLB. Writes only 2D images/data."""
import argparse
import hashlib
import json
import math
import os
import resource
import struct
import threading
import time
import traceback
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SOURCE_SHA = 'e45151b6e0865a5eac8326e89056fd2e916f30a3c5558066892d62f77cc56f9a'
W, H, SCALE, BASE, SS = 1024, 880, 440, 830, 2
BG = (237, 242, 243)

def dot(a, b):
    return sum(x*y for x, y in zip(a, b))

def unit(a):
    n = max(math.sqrt(dot(a, a)), 1e-12)
    return tuple(x/n for x in a)

def stroke_distance(p):
    """ONE surface-paint rule, in normalized metres; hidden returns are proposals."""
    x, y, z = p
    q = abs(x)
    d = 10.0
    if z > 1.21 and q > .235:  # Circumferential upper-arm, elbow and wrist stations.
        d = min(abs(q-(.300+.40*(z-1.37)))/1.077, abs(q-.480), abs(q-.695))
        if .49 < q < .69 and y < -.005:
            d = min(d, abs(z-(1.357+.035*(q-.49))))
    if q < .235 and z > .80:
        if y < -.015:
            if 1.245 < z < 1.445:
                d = min(d, q)
            if q < .085:
                d = min(d, abs(z-(1.443+.54*q))/.88)
            if .075 < q < .205:
                d = min(d, abs(z-(1.545-.75*q))/1.25)
            if .195 < q < .235:
                d = min(d, abs(z-1.398))
            if 1.475 < z < 1.555:
                d = min(d, abs(q-(.063+.20*(z-1.48))))
            if q < .185:
                # Smooth under-pec arch, not a cut or a separate chest object.
                arch = 1.242-.065*math.exp(-((q-.139)/.041)**2)
                d = min(d, abs(z-arch)*.8)
            if .875 < z < 1.188:
                rail = .098+.34*(z-1.035)**2
                d = min(d, abs(q-rail))
        if y > .015:  # Sparse rear collar/shoulder return; no mirrored front abs.
            if q < .085:
                d = min(d, abs(z-(1.485-.32*q)))
            if .080 < q < .235:
                d = min(d, abs(z-(1.485-.32*q)))
        if .075 < q < .195:  # One continuous slanted flank/hip return.
            d = min(d, abs(z-(1.018-.60*(q-.09)))/1.166)
    if .095 < z < .875 and q > .055:
        centre = .18-.035*min(1, max(0, (z-.15)/.45))
        knee = .405+.40*abs(q-centre)
        ankle = .140+.55*abs(q-.18)
        d = min(d, abs(z-knee), abs(z-ankle))
        if y < -.005:
            if .62 < z < .87:
                d = min(d, abs(q-(.070+.50*(z-.62)))/1.118)
            if .14 < z < .415:
                rail = .180+.027*math.sin(math.pi*(z-.14)/.275)
                d = min(d, abs(q-rail))
    return d

def illustrate(source, out):
    out.mkdir(parents=True, exist_ok=True)
    b = source.read_bytes()
    assert hashlib.sha256(b).hexdigest() == SOURCE_SHA
    size = struct.unpack_from('<I', b, 12)[0]
    g = json.loads(b[20:20+size])
    binary = b[28+size:]
    assert g['nodes'] == [{'mesh': 0, 'name': 'GhostHigh'}]
    def accessor(index):
        a = g['accessors'][index]
        v = g['bufferViews'][a['bufferView']]
        count = 3 if a['type'] == 'VEC3' else 1
        fmt = '<'+{5126:'f', 5125:'I', 5123:'H'}[a['componentType']]*count
        start = v.get('byteOffset', 0)+a.get('byteOffset', 0)
        stride = v.get('byteStride', struct.calcsize(fmt))
        return [struct.unpack_from(fmt, binary, start+i*stride) for i in range(a['count'])]
    prim = g['meshes'][0]['primitives'][0]
    raw = accessor(prim['attributes']['POSITION'])
    low, high = min(v[1] for v in raw), max(v[1] for v in raw)
    factor = 1.80/(high-low)
    # GLTF Y-up -> original Blender Z-up; then whole-object display normalization.
    points = [(x*factor, -z*factor, (y-low)*factor) for x, y, z in raw]
    normals = [(x, -z, y) for x, y, z in accessor(prim['attributes']['NORMAL'])]
    ids = [a[0] for a in accessor(prim['indices'])]
    triangles = [ids[j:j+3] for j in range(0, len(ids), 3)]
    light = unit((-.55, -.85, 1.0))
    fill = unit((.55, .85, .6))
    sheet = Image.new('RGB', (2048, 2048), BG)
    pen = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=30)
    small = ImageFont.load_default(size=20)
    pen.text((42, 24), 'CONCEPT B | NEUTRAL MALE BODY', font=font, fill='#243b43')
    pen.text((42, 66), '1.80 m | neutral T-pose | one body, four orthographic views | 440 pixels/metre', font=small, fill='#435a63')
    metadata = {'sourceSHA256': SOURCE_SHA, 'sourceHeight': high-low, 'sourceFloor': low,
                'wholeObjectDisplayScale': factor, 'targetHeightMetres': 1.80,
                'trianglesReadOnly': len(triangles), 'pixelsPerMetre': SCALE,
                'scaleBarMetres': .50, 'scaleBarPixels': 220, 'views': []}
    for index, (name, angle) in enumerate([('front', 0), ('side', 90), ('back', 180), ('three-quarter', 35)]):
        start = time.monotonic()
        yaw = math.radians(angle)
        camera = (math.sin(yaw), -math.cos(yaw), 0)
        right = (math.cos(yaw), math.sin(yaw), 0)
        half = unit(tuple(a+c for a, c in zip(light, camera)))
        xy = [(SS*(W/2+SCALE*dot(p, right)), SS*(BASE-SCALE*p[2])) for p in points]
        depth = [dot(p, camera) for p in points]
        facing = [dot(n, camera) for n in normals]
        colors = []
        for n, f in zip(normals, facing):
            illumination = .43+.53*max(0, dot(n, light))+.30*max(0, dot(n, fill))
            shine = 27*max(0, dot(n, half))**36
            rim = 19*max(0, 1-abs(f))**4
            body = [c*illumination+shine+rim*r for c, r in zip((90, 105, 115), (.35, .95, 1))]
            colors.append(tuple(body))
        image = Image.new('RGB', (W*SS, H*SS), BG)
        pixels = image.load()
        width, height = image.size
        zbuffer = [-1e9]*(width*height)
        bounds = [width, height, 0, 0]
        for tri in triangles:
            if sum(facing[k] for k in tri) <= 0:
                continue
            a, c, d = [xy[k] for k in tri]
            x0 = max(0, math.floor(min(a[0], c[0], d[0])))
            x1 = min(width-1, math.ceil(max(a[0], c[0], d[0])))
            y0 = max(0, math.floor(min(a[1], c[1], d[1])))
            y1 = min(height-1, math.ceil(max(a[1], c[1], d[1])))
            den = (c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1])
            if abs(den) < 1e-9:
                continue
            t0, t1, t2 = tri
            for py in range(y0, y1+1):
                for px in range(x0, x1+1):
                    xx, yy = px+.5, py+.5
                    u = ((c[1]-d[1])*(xx-d[0])+(d[0]-c[0])*(yy-d[1]))/den
                    v = ((d[1]-a[1])*(xx-d[0])+(a[0]-d[0])*(yy-d[1]))/den
                    w = 1-u-v
                    if min(u, v, w) < -1e-6:
                        continue
                    z = u*depth[t0]+v*depth[t1]+w*depth[t2]
                    slot = py*width+px
                    if z <= zbuffer[slot]:
                        continue
                    # Evaluate narrow paint at the actual visible surface sample, not
                    # sparsely at vertices: otherwise curved lines break into dashes.
                    world = tuple(u*points[t0][j]+v*points[t1][j]+w*points[t2][j] for j in range(3))
                    ink = min(1, max(0, (.004-stroke_distance(world))/.0015))
                    base = tuple(u*colors[t0][j]+v*colors[t1][j]+w*colors[t2][j] for j in range(3))
                    pixels[px, py] = tuple(int(min(255, max(0, (1-ink)*c+ink*i))) for c, i in zip(base, (135, 226, 236)))
                    zbuffer[slot] = z
                    bounds = [min(bounds[0], px), min(bounds[1], py), max(bounds[2], px), max(bounds[3], py)]
        image = image.resize((W, H), Image.Resampling.LANCZOS)
        image.save(out/f'{name}-unlabelled.png')
        draw = ImageDraw.Draw(image)
        draw.text((26, 7), name.upper().replace('THREE-QUARTER', '3/4')+' | ORTHOGRAPHIC', font=small, fill='#243b43')
        draw.line((100, BASE+2, 930, BASE+2), fill='#cbd6d9', width=1)
        draw.line((75, 38, 75, BASE), fill='#607a83', width=1)
        for y in (38, BASE):
            draw.line((68, y, 82, y), fill='#607a83', width=2)
        draw.text((20, 418), '1.80 m', font=small, fill='#435a63')
        image.save(out/f'{name}.png')
        sheet.paste(image, (index%2*W, 110+index//2*930))
        metadata['views'].append({'name': name, 'yawDegrees': angle, 'elevationDegrees': 0,
                                  'towardCamera': camera, 'screenRight': right, 'screenUp': [0, 0, 1],
                                  'pixelOrigin': [W/2, BASE], 'nativeBodyBounds': bounds,
                                  'supersample': SS, 'seconds': time.monotonic()-start})
        print('ACTUAL_VIEW_DONE', name, metadata['views'][-1], flush=True)
    pen.text((42, 1940), 'REFERENCE DRAWING - NO NEW MODEL. Back/depth and unseen line returns are proposed.', font=small, fill='#435a63')
    pen.text((42, 1980), 'Style/proportion authority: approved concept-B front. Existing Opus b72 guides only.', font=small, fill='#435a63')
    pen.line((1750, 2007, 1970, 2007), fill='#243b43', width=3)
    for x in (1750, 1970):
        pen.line((x, 1998, x, 2016), fill='#243b43', width=2)
    pen.text((1793, 1965), '0.50 m', font=small, fill='#243b43')
    sheet.save(out/'body-turnaround.png')
    assert hashlib.sha256(source.read_bytes()).hexdigest() == SOURCE_SHA
    (out/'guide.json').write_text(json.dumps(metadata, indent=2)+'\n')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    group = Path('/sys/fs/cgroup'+Path('/proc/self/cgroup').read_text().strip().split('::')[1])
    audit = {'host': os.uname().nodename, 'pid': os.getpid(), 'group': str(group), 'seen': {}, 'error': None,
             'cpus': sorted(os.sched_getaffinity(0)),
             'kernel': {n:(group/n).read_text().strip() for n in ('cpuset.cpus.effective', 'memory.max', 'memory.swap.max')}}
    stop = threading.Event()
    def observe():
        while not stop.is_set():
            for pid in (group/'cgroup.procs').read_text().split():
                try:
                    tids = [int(p.name) for p in Path('/proc', pid, 'task').iterdir()]
                    audit['seen'][pid] = sorted(set(audit['seen'].get(pid, [])+tids))
                except FileNotFoundError:
                    pass
            stop.wait(.05)
    observer = threading.Thread(target=observe, daemon=True)
    observer.start()
    started = time.monotonic()
    try:
        assert audit['host'] == 'dgx-spark-b' and audit['cpus'] == list(range(8, 16))
        assert audit['kernel'] == {'cpuset.cpus.effective':'8-15', 'memory.max':str(8*2**30), 'memory.swap.max':'0'}
        illustrate(args.source, args.output)
    except BaseException:
        audit['error'] = traceback.format_exc()
        raise
    finally:
        stop.set()
        observer.join()
        audit.update(seconds=time.monotonic()-started, peakRSSKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
        (args.output/'containment.json').write_text(json.dumps(audit, indent=2)+'\n')
