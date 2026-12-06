#!/usr/bin/env python3
"""Opt-in concept-B masculine comparison; direct 2D art, never a 3D model.
Run: python3 scripts/ghosts-r7-masculine-guides.py [front|side|back|three-quarter|all]
Old generators and outputs are read-only. All depth/neutral lengths are inferred.
"""
import hashlib
import json
import runpy
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/round7-guides-003-masculine'
# Reuse only small 2D drawing operations, NOT the old unisex contour.
TOOLS = runpy.run_path(str(ROOT / 'scripts/ghosts-r7-view-guides.py'))
curve, polygon, ellipse = (TOOLS[k] for k in ('curve', 'polygon', 'ellipse'))
blank, soft_shade = (TOOLS[k] for k in ('blank', 'soft_shade'))
S = 4
N = 1536


def front_outline():
    # Newly authored right-half contour: substantial deltoids/shaft mass,
    # expanded upper chest, straighter compact pelvis and stronger V taper.
    p = curve((768, 168), [
        ((806, 168), (831, 203), (831, 250)),
        ((831, 292), (816, 337), (799, 352)),
        ((800, 365), (802, 375), (812, 382)),
        ((840, 393), (866, 387), (890, 390)),
        ((917, 390), (946, 397), (964, 407)),
        ((981, 415), (1005, 411), (1030, 410)),
        ((1061, 409), (1089, 416), (1110, 416)),
        ((1131, 416), (1149, 406), (1175, 408)),
        ((1210, 410), (1250, 430), (1284, 430)),
        ((1306, 430), (1327, 420), (1353, 420)),
        ((1385, 420), (1400, 437), (1400, 458)),
        ((1400, 479), (1380, 494), (1350, 494)),
        ((1327, 494), (1320, 510), (1308, 507)),
        ((1298, 504), (1291, 490), (1284, 488)),
        ((1252, 488), (1211, 503), (1175, 504)),
        ((1146, 506), (1132, 500), (1110, 500)),
        ((1085, 500), (1058, 509), (1030, 510)),
        ((1000, 511), (981, 504), (964, 508)),
        ((944, 510), (934, 525), (920, 548)),
        ((902, 578), (891, 603), (881, 624)),
        ((868, 653), (855, 675), (855, 700)),
        ((855, 725), (868, 752), (879, 784)),
        ((899, 824), (922, 869), (921, 907)),
        ((921, 958), (900, 1008), (899, 1038)),
        ((900, 1068), (908, 1095), (908, 1124)),
        ((908, 1172), (887, 1227), (883, 1260)),
        ((883, 1291), (898, 1316), (900, 1340)),
        ((902, 1360), (889, 1368), (868, 1368)),
        ((847, 1368), (824, 1368), (810, 1368)),
        ((794, 1368), (793, 1351), (799, 1332)),
        ((808, 1306), (815, 1282), (815, 1260)),
        ((811, 1217), (796, 1169), (796, 1124)),
        ((796, 1093), (800, 1064), (801, 1038)),
        ((801, 996), (775, 947), (775, 902)),
        ((775, 867), (780, 840), (768, 840)),
    ])
    return p + [(1536-x, y) for x, y in reversed(p[:-1])]


def front(back=False):
    im = blank()
    polygon(im, front_outline())
    if back:
        for box in [(137, 430, 239, 493), (1297, 430, 1399, 493),
                    (635, 1325, 740, 1384), (796, 1325, 901, 1384)]:
            soft_shade(im, box, 169, 16)
    else:
        # Single broad lighting field: no split pec/ab/shoulder muscle patches.
        soft_shade(im, (656, 397, 849, 629), 204, 48)
    soft_shade(im, (721, 184, 798, 318), 207, 24)
    return im


def side():
    im = blank()
    # Fresh direct profile path: single convex full chest, strong neck,
    # substantial thigh/calf; left toe, perfectly superimposed limbs.
    polygon(im, curve((731, 331), [
        ((731, 363), (729, 380), (711, 397)),
        ((678, 420), (651, 466), (651, 512)),
        ((651, 559), (675, 604), (688, 645)),
        ((698, 674), (701, 704), (695, 737)),
        ((682, 778), (674, 815), (681, 861)),
        ((686, 910), (708, 986), (711, 1038)),
        ((710, 1070), (694, 1097), (694, 1124)),
        ((694, 1176), (724, 1229), (732, 1260)),
        ((733, 1293), (700, 1317), (663, 1329)),
        ((632, 1339), (610, 1346), (610, 1356)),
        ((610, 1368), (648, 1368), (685, 1368)),
        ((732, 1368), (790, 1368), (821, 1368)),
        ((844, 1368), (849, 1350), (842, 1327)),
        ((836, 1301), (815, 1278), (813, 1260)),
        ((814, 1225), (842, 1176), (842, 1124)),
        ((842, 1087), (820, 1063), (817, 1038)),
        ((819, 991), (858, 938), (869, 889)),
        ((879, 844), (877, 798), (860, 759)),
        ((843, 724), (833, 701), (836, 668)),
        ((841, 618), (867, 560), (869, 512)),
        ((871, 465), (854, 422), (829, 400)),
        ((808, 382), (804, 361), (803, 331)),
    ]))
    ellipse(im, (688, 168, 840, 352))
    # Soft hand-end footprint, not a hard outlined joint disk.
    soft_shade(im, (723, 418, 811, 502), 169, 12)
    return im


def three_quarter():
    im = blank()
    # 2D illustrator's shortening/remapping of the NEW masculine outline.
    # This is not a camera/depth projection: each region has an authored 2D
    # offset and compression, no z coordinates or mesh are constructed.
    points = []
    for x, y in front_outline():
        if y < 355:
            factor, shift = 1.08, -20  # oval width between front and profile
        elif y < 520:
            factor, shift = .79, -10
        elif y < 800:
            factor, shift = .87, -8
        else:
            factor, shift = .80, -5
        # Smooth changes across band boundaries keep contour continuous.
        if 335 < y < 390:
            t = (y-335)/55
            factor, shift = 1.08*(1-t)+.79*t, -20*(1-t)-10*t
        if 490 < y < 560:
            t = (y-490)/70
            factor, shift = .79*(1-t)+.87*t, -10*(1-t)-8*t
        if 770 < y < 850:
            t = (y-770)/80
            factor, shift = .87*(1-t)+.80*t, -8*(1-t)-5*t
        if x > 768 and 335 < y < 560:
            factor *= 1-.10*min(1, (y-335)/55, (560-y)/70)
        points.append((768+(x-768)*factor+shift, y))
    polygon(im, points)
    # Directly draw forward diagonal toes over the compressed foot shapes.
    # Near toe is longer leftward; feet keep a modest neutral stance gap.
    polygon(im, curve((803, 1230), [
        ((808, 1293), (790, 1319), (766, 1340)),
        ((752, 1352), (754, 1366), (780, 1368)),
        ((806, 1368), (842, 1368), (859, 1368)),
        ((873, 1368), (875, 1352), (869, 1334)),
        ((860, 1305), (851, 1265), (852, 1230)),
    ]))
    polygon(im, curve((675, 1230), [
        ((674, 1290), (630, 1320), (602, 1339)),
        ((583, 1353), (586, 1366), (611, 1368)),
        ((640, 1368), (690, 1368), (712, 1368)),
        ((730, 1368), (729, 1350), (725, 1334)),
        ((721, 1307), (724, 1266), (724, 1230)),
    ]))
    # Broad continuous tonal occlusion only, no pec/ab/hip root outlines.
    soft_shade(im, (893, 414, 1273, 502), 174, 20)
    soft_shade(im, (790, 893, 878, 1360), 175, 25)
    soft_shade(im, (620, 373, 759, 808), 209, 38)
    soft_shade(im, (685, 188, 740, 334), 210, 23)
    return im


def save(view, im):
    OUT.mkdir(parents=True, exist_ok=True)
    im = im.resize((N, N), Image.Resampling.LANCZOS)
    bounds = Image.eval(im.convert('L'), lambda p: 255-p).getbbox()
    assert min(bounds[0], bounds[1], N-bounds[2], N-bounds[3]) >= 120
    assert 165 <= bounds[1] <= 168 and 1368 <= bounds[3] <= 1372
    assert im.mode == 'RGB' and im.getpixel((0, 0)) == (255,)*3
    if view in ('front', 'back'):
        assert im.getpixel((150, 458)) != (255,)*3
        assert im.getpixel((1380, 458)) != (255,)*3
        assert im.getpixel((768, 1100)) == (255,)*3
    elif view == 'side':
        assert bounds[2]-bounds[0] < 300
        assert im.getpixel((400, 458)) == (255,)*3
        assert im.getpixel((1100, 458)) == (255,)*3
        assert im.getpixel((630, 1350)) != (255,)*3
    else:
        assert 900 < bounds[2]-bounds[0] < 1100
        assert im.getpixel((300, 458)) != (255,)*3
        assert im.getpixel((1170, 458)) != (255,)*3
        assert im.getpixel((150, 458)) == (255,)*3
        assert im.getpixel((760, 1100)) == (255,)*3
    path = OUT / f'{view}-guide.png'
    im.save(path)
    print(json.dumps({'view': view, 'bounds': bounds, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}))


def main():
    mode = sys.argv[1] if len(sys.argv)>1 else 'all'
    if mode not in ('front', 'side', 'back', 'three-quarter', 'all'):
        raise SystemExit('choose front, side, back, three-quarter or all')
    old = ROOT / 'design/ghosts/evidence/round7-guide-001/front-guide.png'
    assert hashlib.sha256(old.read_bytes()).hexdigest() == '3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298'
    if mode in ('front', 'all'):
        save('front', front())
    if mode in ('back', 'all'):
        save('back', front(back=True))
    if mode in ('side', 'all'):
        save('side', side())
    if mode in ('three-quarter', 'all'):
        save('three-quarter', three_quarter())


if __name__ == '__main__':
    main()
