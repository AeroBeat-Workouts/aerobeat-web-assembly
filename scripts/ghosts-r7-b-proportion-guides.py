#!/usr/bin/env python3
"""Opt-in source-width correction. Direct 2D art, no 3D/depth projection.
python3 scripts/ghosts-r7-b-proportion-guides.py [front|side|back|three-quarter|all]
Preserves all existing generators/defaults and writes only the new004 directory.
"""
import hashlib
import json
import runpy
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/round7-guides-004-b-proportions'
TOOLS = runpy.run_path(str(ROOT / 'scripts/ghosts-r7-view-guides.py'))
curve, polygon, ellipse, blank, soft_shade = (TOOLS[k] for k in ('curve', 'polygon', 'ellipse', 'blank', 'soft_shade'))
N = 1536


def outline():
    # NEW contour targets, not the oversized003 contour scaled or relabelled.
    # At head126px: shoulder-cap transition355, torso229, waist173,
    # upper arm74, forearm68, thigh129, calf97. Neutral y locations inferred.
    p = curve((768, 168), [
        ((806, 168), (831, 203), (831, 250)),
        ((831, 292), (816, 337), (799, 352)),
        ((800, 365), (802, 376), (810, 384)),
        ((836, 398), (867, 391), (894, 397)),
        ((915, 399), (933, 403), (945.5, 410)),
        ((963, 420), (997, 421), (1030, 421)),
        ((1065, 421), (1089, 426), (1110, 426)),
        ((1131, 426), (1151, 424), (1175, 424)),
        ((1209, 424), (1252, 435), (1284, 435)),
        ((1306, 435), (1327, 425), (1353, 425)),
        ((1383, 425), (1400, 438), (1400, 458)),
        ((1400, 478), (1380, 491), (1350, 491)),
        ((1328, 491), (1320, 505), (1309, 502)),
        ((1299, 499), (1292, 484), (1284, 483)),
        ((1252, 483), (1209, 492), (1175, 492)),
        ((1148, 492), (1132, 490), (1110, 490)),
        ((1087, 490), (1062, 495), (1030, 495)),
        ((997, 495), (968, 493), (945.5, 498)),
        ((912, 502), (889, 521), (882.5, 548)),
        ((877, 575), (871, 600), (866, 624)),
        ((860, 652), (854.5, 675), (854.5, 700)),
        ((854.5, 728), (873, 760), (887.5, 784)),
        ((902, 815), (913, 866), (912.5, 902)),
        ((912.5, 951), (896, 1007), (896, 1038)),
        ((896, 1068), (896.5, 1097), (896.5, 1124)),
        ((896.5, 1171), (883, 1227), (882, 1260)),
        ((882, 1291), (897, 1316), (899, 1340)),
        ((901, 1360), (889, 1368), (868, 1368)),
        ((847, 1368), (824, 1368), (810, 1368)),
        ((794, 1368), (793, 1351), (799, 1332)),
        ((808, 1306), (814, 1282), (814, 1260)),
        ((811, 1217), (799.5, 1169), (799.5, 1124)),
        ((799.5, 1093), (800, 1064), (800, 1038)),
        ((800, 996), (783.5, 947), (783.5, 902)),
        ((783.5, 867), (780, 840), (768, 840)),
    ])
    return p + [(1536-x, y) for x, y in reversed(p[:-1])]


def front(back=False):
    im = blank()
    polygon(im, outline())
    if back:
        for box in [(139, 432, 235, 489), (1301, 432, 1397, 489),
                    (637, 1329, 740, 1380), (796, 1329, 899, 1380)]:
            soft_shade(im, box, 172, 17)
    # No anatomy lighting patches. Blank head and one single neutral body fill.
    return im


def side():
    im = blank()
    # Authored neutral depth, not measured B: chest178/waist130/thigh142/calf104.
    polygon(im, curve((733, 332), [
        ((734, 362), (731, 381), (718, 399)),
        ((692, 425), (678, 469), (678, 512)),
        ((678, 559), (696, 611), (704, 650)),
        ((710, 677), (711, 704), (707, 737)),
        ((700, 779), (696, 815), (701, 861)),
        ((705, 910), (722, 989), (723, 1038)),
        ((722, 1070), (716, 1097), (716, 1124)),
        ((716, 1176), (734, 1229), (738, 1260)),
        ((739, 1293), (708, 1317), (671, 1329)),
        ((640, 1339), (620, 1346), (620, 1356)),
        ((620, 1368), (650, 1368), (685, 1368)),
        ((732, 1368), (790, 1368), (817, 1368)),
        ((837, 1368), (841, 1350), (836, 1327)),
        ((830, 1301), (811, 1278), (810, 1260)),
        ((811, 1225), (820, 1176), (820, 1124)),
        ((820, 1087), (812, 1063), (811, 1038)),
        ((813, 991), (838, 938), (843, 889)),
        ((849, 844), (847, 798), (836, 759)),
        ((825, 724), (837, 701), (838, 668)),
        ((840, 618), (856, 560), (856, 512)),
        ((856, 465), (843, 423), (820, 400)),
        ((801, 382), (800, 361), (799, 332)),
    ]))
    ellipse(im, (690, 168, 838, 352))
    # A SMALL hand-shaped near occluder, not a shoulder circle/shadow.
    # Four shallow knuckle scallops and an external thumb lobe. No finger
    # creases/lines; no forearm hanging below it. Far hand/arm fully overlapped.
    hand = curve((739, 447), [
        ((737, 440), (738, 432), (742, 429)),
        ((746, 425), (750, 426), (753, 430)),
        ((756, 423), (764, 423), (767, 430)),
        ((771, 423), (779, 425), (781, 431)),
        ((788, 427), (795, 433), (795, 441)),
        ((795, 449), (793, 454), (792, 458)),
        ((797, 451), (804, 452), (806, 458)),
        ((809, 466), (801, 475), (793, 479)),
        ((789, 488), (782, 491), (771, 491)),
        ((754, 491), (742, 483), (740, 472)),
        ((738, 462), (739, 454), (739, 447)),
    ])
    polygon(im, hand, 150)
    return im


def three_quarter():
    im = blank()
    # Simple direct2D shortening of the NEW source-width contour. No mesh,
    # depth points or calibrated camera projection. Turn/hidden shapes inferred.
    points = []
    for x, y in outline():
        if y < 335:
            factor, shift = 1.08, -20
        elif y < 390:
            t = (y-335)/55
            factor, shift = 1.08*(1-t)+.79*t, -20*(1-t)-10*t
        elif y < 490:
            factor, shift = .79, -10
        elif y < 560:
            t = (y-490)/70
            factor, shift = .79*(1-t)+.90*t, -10*(1-t)-8*t
        elif y < 770:
            factor, shift = .90, -8
        elif y < 850:
            t = (y-770)/80
            factor, shift = .90*(1-t)+.80*t, -8*(1-t)-5*t
        else:
            factor, shift = .80, -5
        if x > 768 and 335 < y < 560:
            factor *= 1-.10*min(1, (y-335)/55, (560-y)/70)
        points.append((768+(x-768)*factor+shift, y))
    polygon(im, points)
    # Front-facing diagonal toes point image-left; no rear heel interpretation.
    for dx in (0, 132):
        foot = curve((675+dx, 1200), [
            ((674+dx, 1290), (630+dx, 1320), (602+dx, 1339)),
            ((583+dx, 1353), (586+dx, 1366), (611+dx, 1368)),
            ((640+dx, 1368), (690+dx, 1368), (712+dx, 1368)),
            ((730+dx, 1368), (729+dx, 1350), (725+dx, 1334)),
            ((721+dx, 1307), (724+dx, 1266), (724+dx, 1200)),
        ])
        polygon(im, foot)
    soft_shade(im, (903, 422, 1240, 494), 175, 18)
    soft_shade(im, (788, 925, 863, 1360), 178, 26)
    soft_shade(im, (664, 397, 745, 787), 207, 35)
    soft_shade(im, (687, 188, 740, 332), 209, 23)
    return im


def runs(image, fixed, vertical=False):
    values = [i for i in range(N) if image.getpixel((fixed, i) if vertical else (i, fixed))[0] < 230]
    result = []
    for i in values:
        if not result or i > result[-1][-1]+1:
            result.append([i])
        else:
            result[-1].append(i)
    return [[r[0], r[-1], len(r)] for r in result]


def save(view, im):
    OUT.mkdir(parents=True, exist_ok=True)
    im = im.resize((N, N), Image.Resampling.LANCZOS)
    bounds = Image.eval(im.convert('L'), lambda p: 255-p).getbbox()
    assert min(bounds[0], bounds[1], N-bounds[2], N-bounds[3]) >= 120
    assert 165 <= bounds[1] <= 168 and 1368 <= bounds[3] <= 1372
    assert im.mode == 'RGB' and im.getpixel((0, 0)) == (255,)*3
    measurements = {}
    if view in ('front', 'back'):
        for key, row, target in [('head', 250, 126), ('torso', 548, 229), ('waist', 700, 173), ('hips', 784, 239)]:
            section = runs(im, row)
            assert len(section) == 1 and abs(section[0][2]-target) <= 2, (key, section)
            measurements[key] = {'axis': 'horizontal', 'row': row, 'width': section[0][2], 'target': target}
        for key, col, target in [('upper_arm', 1030, 74), ('forearm', 1175, 68)]:
            section = [r for r in runs(im, col, True) if 390 < r[0] < 500]
            assert len(section) == 1 and abs(section[0][2]-target) <= 2, (key, section)
            measurements[key] = {'axis': 'vertical', 'column': col, 'width': section[0][2], 'target': target}
        for key, row, target in [('thigh', 902, 129), ('calf', 1124, 97)]:
            sections = runs(im, row)
            assert len(sections) == 2 and all(abs(r[2]-target) <= 2 for r in sections), (key, sections)
            measurements[key] = {'axis': 'horizontal', 'row': row, 'widths': [r[2] for r in sections], 'target': target}
        assert im.getpixel((150, 458)) != (255,)*3 and im.getpixel((1380, 458)) != (255,)*3
    elif view == 'side':
        assert bounds[2]-bounds[0] < 260
        assert im.getpixel((400, 458)) == (255,)*3 and im.getpixel((1100, 458)) == (255,)*3
        assert im.getpixel((770, 458))[0] < 170  # hand, not body-only/shadow
        assert im.getpixel((770, 520))[0] >= 190  # no hanging arm
    else:
        assert 900 < bounds[2]-bounds[0] < 1100
        assert im.getpixel((300, 458)) != (255,)*3 and im.getpixel((1170, 458)) != (255,)*3
    path = OUT / f'{view}-guide.png'
    im.save(path)
    result = {'view': view, 'bounds': bounds, 'measurements': measurements, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    print(json.dumps(result))
    return result


def main():
    mode = sys.argv[1] if len(sys.argv)>1 else 'all'
    if mode not in ('front', 'side', 'back', 'three-quarter', 'all'):
        raise SystemExit('choose front, side, back, three-quarter or all')
    old = ROOT / 'design/ghosts/evidence/round7-guide-001/front-guide.png'
    assert hashlib.sha256(old.read_bytes()).hexdigest() == '3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298'
    results = []
    for name, draw in [('front', front), ('side', side), ('back', lambda: front(True)), ('three-quarter', three_quarter)]:
        if mode in (name, 'all'):
            results.append(save(name, draw()))
    if mode == 'all':
        (OUT / 'guide-sections.json').write_text(json.dumps(results, indent=2)+'\n')


if __name__ == '__main__':
    main()
