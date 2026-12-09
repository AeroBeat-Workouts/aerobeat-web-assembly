"""2D concept guides from existing-asset camera PNGs; never creates/exports geometry."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path('design/ghosts/evidence/turnarounds-001')
name, source = sys.argv[1], Path(sys.argv[2])
assert name in ('saber', 'glove')
returned = json.loads((source / 'out/physical-return.json').read_text())
assert returned['physicalReturn'] and returned['exitCode'] == 0
assert 'LOCAL_DRIVER_COLLECTED; run_exit=0' in (source / 'local-return.txt').read_text()
record = next(r for r in json.loads((source / 'out/cameras.json').read_text()) if r['asset'] == name)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 23)
out = HERE / 'layout-004'; out.mkdir(exist_ok=True)
sheet = Image.new('RGB', (1536, 1536), (64, 64, 64))
ImageDraw.Draw(sheet).text((24, 16), name.upper() + ' | SAME OBJECT / FIXED ORTHOGRAPHIC VIEWS', font=font, fill='white')

def rounded(x0, x1, z0, z1, radius):
    points = []
    for cx, cz, start in [(x0+radius,z0+radius,180),(x1-radius,z0+radius,270),(x1-radius,z1-radius,0),(x0+radius,z1-radius,90)]:
        for k in range(17):
            angle = math.radians(start + 90*k/16)
            points.append((cx + radius*math.cos(angle), cz + radius*math.sin(angle)))
    return points

def clip_left(points, limit):
    result = []
    for previous, current in zip(points[-1:] + points[:-1], points):
        a, b = previous[0] >= limit, current[0] >= limit
        if a != b:
            t = (limit-previous[0])/(current[0]-previous[0])
            result.append((limit, previous[1]+t*(current[1]-previous[1])))
        if b: result.append(current)
    return result

for i, view in enumerate(record['views']):
    label = view['label']; x, y = (i % 3)*512, 64+(i//3)*736
    panel = Image.open(source / 'out' / f'{name}-{label}.png').convert('RGBA')
    assert panel.size == (512, 704)
    basis = view['pixelProjectionBasis']
    # Normalize the observed TOP camera's 180-degree roll to world+Y screen-up.
    # A whole-panel camera roll preserves its genuine end-on view and scale.
    if label == 'TOP' and basis['X'][0] < basis['origin'][0]:
        panel = panel.transpose(Image.Transpose.ROTATE_180)
        basis = {key: [512-value[0],704-value[1]] for key,value in basis.items()}
    if name == 'saber':
        origin = basis['origin']
        def project(wx, wy, wz):
            return tuple(origin[j] + sum(v*(basis[axis][j]-origin[j]) for v,axis in [(wx,'X'),(wy,'Y'),(wz,'Z')]) for j in (0,1))
        # A flat 2D strap design, projected with the EXISTING camera basis.
        # Opening .16 outward × .24 along hilt, band .03, edge thickness .008WU.
        radius = record['bounds'][1][0]
        z0 = record['bounds'][0][2] + .03
        outer = clip_left(rounded(radius-.015, radius+.205, z0, z0+.30, .055), radius)
        inner = rounded(radius+.015, radius+.175, z0+.03, z0+.27, .025)
        art = Image.new('RGBA', panel.size)
        pen = ImageDraw.Draw(art); color = (120,154,165,255)
        if label in ('SIDE', 'TOP'):
            corners = ([(radius+.205,-.004,z0),(radius+.205,.004,z0),(radius+.205,.004,z0+.30),(radius+.205,-.004,z0+.30)] if label == 'SIDE' else [(radius,-.004,z0+.30),(radius+.205,-.004,z0+.30),(radius+.205,.004,z0+.30),(radius,.004,z0+.30)])
            pen.polygon([project(*p) for p in corners], fill=color)
        else:
            depth = .004 if label == 'BACK' else -.004
            edge = [project(px,depth,pz) for px,pz in outer]
            hole = [project(px,depth,pz) for px,pz in inner]
            pen.polygon(edge, fill=color); pen.polygon(hole, fill=(0,0,0,0))
            pen.line(edge+[edge[0]], fill=(180,205,213,255), width=1)
            pen.line(hole+[hole[0]], fill=(82,109,119,255), width=1)
        panel = Image.alpha_composite(panel, art)
    sheet.paste(panel.convert('RGB'), (x, y))
    ImageDraw.Draw(sheet).text((x+18,y+6), '3/4' if label == '3q' else label, font=font, fill='white')
sheet.save(out / f'{name}-layout.png')
# Only the plain actual second-pass front supplies identity/finish, not the ornate original3q.
for item, box in [('saber',(128,96,416,752)), ('glove',(0,96,512,752))]:
    raw = Image.open(HERE / 'raw-002' / f'{item}-raw-002.png').convert('RGB')
    assert raw.size == (1536,1536)
    raw.crop(box).save(HERE / 'references' / f'{item}-front-002.png')
print(name, '2D_GUIDE_READY', out / f'{name}-layout.png', 'native pixels/WU', record['pixelsPerWU'])
