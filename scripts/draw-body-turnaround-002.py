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

def collar(q):
    """Front 2D paint route: rounded neck point -> cap -> upper-arm ring."""
    if q <= .065:
        return 1.443+.54*(math.sqrt(q*q+.018**2)-.018), .54*q/math.sqrt(q*q+.018**2)
    peak = 1.443+.54*(math.sqrt(.065**2+.018**2)-.018)
    t = (q-.065)/(.304-.065)*math.pi/2
    return peak-(peak-1.38)*math.sin(t), -(peak-1.38)*math.cos(t)*math.pi/(2*(.304-.065))

def chest(q):
    """Original front's rounded central arch and outward under-pec branch."""
    if q <= .100:
        t = q/.100
        return 1.235-.056*t*t*(3-2*t), -3.36*t*(1-t)
    top = collar(.170)[0]
    if q >= .170:
        return top, 0
    t = (q-.100)/.070
    root = math.sqrt(1-t*t)
    return top-(top-1.179)*root, (top-1.179)*t/(.070*root)

def thigh(z):
    return .090+.140*(z-.620)+1.80*(z-.620)**2

def stroke_distance(p, normal=None):
    """One connected surface-paint map; these coordinates draw, not deform, the body."""
    x, y, z = p
    q = abs(x)
    d = 10.0
    if z > 1.21 and q > .235:
        d = min(abs(q-(.300+.40*(z-1.37)))/1.077, abs(q-.480), abs(q-.695))
        if .49 < q < .69 and y < -.005:
            d = min(d, abs(z-(1.357+.035*(q-.49))))
    if z > .76 and q < .305:
        if y < -.015:
            height, slope = collar(q)
            if q <= .304:
                d = min(d, abs(z-height)/math.sqrt(1+slope*slope))
            if q < .235:
                under, slope = chest(q)
                if 1.233 < z < 1.445:
                    d = min(d, q)
                if 1.465 < z < 1.555 and z >= height:
                    d = min(d, abs(q-(.063+.20*(z-1.48))))
                if q <= .100:
                    d = min(d, abs(z-under)/math.sqrt(1+slope*slope))
                # One quarter-ellipse joins the flat arch minimum smoothly, then
                # rises into the shoulder sweep. Measure width ALONG the existing
                # surface, not the X/Z projection that stretched the old stroke.
                top = collar(.170)[0]
                height = top-1.179
                if .100 < q < .175 and 1.175 <= z <= top+.002:
                    error = ((q-.100)/.070)**2+((z-top)/height)**2-1
                    gx = 2*(q-.100)/.070**2*(1 if x >= 0 else -1)
                    gz = 2*(z-top)/height**2
                    length = math.sqrt(gx*gx+gz*gz)
                    tangent = length
                    if normal is not None:
                        across = gx*normal[0]+gz*normal[2]
                        tangent = math.sqrt(max(0, length*length-across*across))
                    d = min(d, abs(error)/max(.10*length, tangent, 1e-9))
                if .780 <= z <= under:
                    if z >= .980:
                        rail = .098+.34*(z-1.035)**2
                    else:
                        t = (.980-z)/.200
                        rail = .099+(thigh(.780)-.099)*t*t*(3-2*t)
                    d = min(d, abs(q-rail))
        if y > .015 and q <= .304:
            # One restrained rear return joins the SAME upper-arm ring; no rear pec/abs.
            rear = 1.485-.105*(q/.304)**1.2
            d = min(d, abs(z-rear)/1.085)
        if .100 <= q < .195:
            flank = abs(z-(.965-.60*(q-.100)))/1.166
            if y > .015:
                flank /= min(1, max(.01, (q-.100)/.015))  # intentional tapered rear end
            d = min(d, flank)
    if .095 < z < .895 and q > .055:
        centre = .18-.035*min(1, max(0, (z-.15)/.45))
        knee = .405+.40*(math.sqrt((q-centre)**2+.035**2)-.035)
        ankle = .140+.55*(math.sqrt((q-.18)**2+.025**2)-.025)
        d = min(d, abs(z-knee), abs(z-ankle))
        if y < -.005:
            if z >= knee-.002:
                slope = .140+3.60*(z-.620)
                d = min(d, abs(q-thigh(z))/math.sqrt(1+slope*slope))
            if ankle-.001 <= z <= knee+.001:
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
            shine = 18*max(0, dot(n, half))**18
            rim = 36*max(0, 1-abs(f))**4
            body = [c*illumination+shine+rim*r for c, r in zip((80, 104, 112), (.25, 1, 1.06))]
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
                    normal = unit(tuple(u*normals[t0][j]+v*normals[t1][j]+w*normals[t2][j] for j in range(3)))
                    ink = min(1, max(0, (.004-stroke_distance(world, normal))/.0015))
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
