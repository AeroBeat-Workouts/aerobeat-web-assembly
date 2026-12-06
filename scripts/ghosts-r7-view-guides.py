#!/usr/bin/env python3
"""Small direct 2D illustrations; inferred views, NOT a 3D projection/model.
Run: python3 scripts/ghosts-r7-view-guides.py [side|back|three-quarter|all]
The original front generator is imported read-only; its default stays untouched.
"""
import hashlib
import json
import runpy
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/round7-guides-002'
S = 4
N = 1536
GREY = 193
FRONT_SHA = '3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298'


def curve(start, segments):
    """Sample cubic 2D illustration paths, no world coordinates or camera."""
    points = [start]
    p = start
    for a, b, c in segments:
        for i in range(1, 33):
            t = i / 32
            u = 1-t
            points.append(tuple(u**3*p[j]+3*u*u*t*a[j]+3*u*t*t*b[j]+t**3*c[j] for j in (0, 1)))
        p = c
    return points


def polygon(im, points, shade=GREY):
    ImageDraw.Draw(im).polygon([(round(x*S), round(y*S)) for x, y in points], fill=(shade,)*3)


def ellipse(im, box, shade=GREY):
    ImageDraw.Draw(im).ellipse(tuple(round(v*S) for v in box), fill=(shade,)*3)


def blank():
    return Image.new('RGB', (N*S, N*S), 'white')


def side():
    im = blank()
    # One overlapped torso/leg/foot silhouette. All depth is authored in pixels.
    polygon(im, curve((737, 332), [
        ((737, 355), (739, 376), (722, 396)),
        ((696, 420), (673, 470), (672, 516)),
        ((672, 568), (687, 622), (694, 660)),
        ((700, 690), (697, 729), (691, 770)),
        ((682, 817), (689, 862), (701, 904)),
        ((712, 947), (719, 1004), (718, 1038)),
        ((714, 1069), (704, 1090), (704, 1120)),
        ((704, 1168), (731, 1224), (737, 1260)),
        ((737, 1292), (713, 1311), (674, 1324)),
        ((650, 1331), (624, 1342), (624, 1353)),
        ((624, 1366), (652, 1368), (685, 1368)),
        ((731, 1368), (792, 1368), (817, 1368)),
        ((839, 1368), (842, 1351), (838, 1330)),
        ((832, 1301), (813, 1280), (811, 1260)),
        ((815, 1220), (836, 1166), (836, 1120)),
        ((836, 1085), (818, 1060), (816, 1038)),
        ((816, 997), (848, 942), (858, 894)),
        ((869, 845), (867, 807), (855, 770)),
        ((843, 731), (835, 702), (836, 670)),
        ((836, 620), (853, 562), (854, 516)),
        ((855, 465), (844, 425), (820, 400)),
        ((799, 379), (793, 359), (795, 332)),
    ]))
    ellipse(im, (691, 168, 839, 352))
    # Both world-T arms overlap in strict profile. The near hand occludes the
    # forearm/upper arm; a simple end-on hand footprint is the only visible layer.
    ellipse(im, (731, 422, 805, 494), 174)
    return im


def soft_shade(im, box, value, blur):
    """A broad soft 2D tonal patch clipped to the existing silhouette."""
    alpha = Image.new('L', im.size)
    ImageDraw.Draw(alpha).ellipse(tuple(round(v*S) for v in box), fill=180)
    alpha = alpha.filter(ImageFilter.GaussianBlur(blur*S))
    mask = Image.eval(im.convert('L'), lambda p: 255 if p < 250 else 0)
    alpha = ImageChops.multiply(alpha, mask)
    im.paste(Image.new('RGB', im.size, (value,)*3), (0, 0), alpha)


def back():
    im = blank()
    front = runpy.run_path(str(ROOT / 'scripts/ghosts-r7-tpose-guide.py'))
    polygon(im, front['sample_contour']())
    # Back-view dorsal hands and rounded heel pads, no fingernails, seams or toes.
    # Soft shading is intentionally weak: a featureless silhouette cannot prove
    # front/back direction by outline alone. No invented back anatomy is drawn.
    for box in [(134, 431, 233, 480), (1303, 431, 1402, 480),
                (638, 1326, 738, 1384), (798, 1326, 898, 1384)]:
        soft_shade(im, box, 164, 14)
    soft_shade(im, (714, 180, 822, 292), 207, 26)
    return im


def three_quarter():
    im = blank()
    # Directly authored front-left three-quarter shapes. No depth vertices,
    # camera transform, 3D blockout or implied measurement of unseen surfaces.
    # Far arm, kept straight at shoulder height, partially hidden at its root.
    polygon(im, curve((819, 415), [
        ((872, 405), (916, 414), (947, 418)),
        ((991, 421), (1014, 424), (1046, 424)),
        ((1085, 420), (1116, 432), (1150, 435)),
        ((1171, 435), (1183, 425), (1205, 425)),
        ((1231, 425), (1250, 438), (1250, 458)),
        ((1250, 479), (1230, 489), (1205, 489)),
        ((1189, 490), (1177, 504), (1168, 499)),
        ((1159, 495), (1158, 485), (1150, 483)),
        ((1116, 483), (1082, 496), (1046, 494)),
        ((1015, 494), (988, 497), (947, 500)),
        ((907, 503), (870, 515), (830, 507)),
    ]), 180)
    # Far leg: full thickness retained, its root is occluded by pelvis.
    polygon(im, curve((758, 779), [
        ((805, 758), (865, 790), (881, 864)),
        ((890, 924), (872, 988), (870, 1038)),
        ((870, 1076), (882, 1094), (882, 1120)),
        ((882, 1170), (860, 1224), (856, 1260)),
        ((855, 1287), (866, 1310), (868, 1336)),
        ((871, 1358), (858, 1368), (835, 1368)),
        ((803, 1368), (758, 1368), (744, 1368)),
        ((724, 1368), (721, 1353), (734, 1340)),
        ((755, 1321), (785, 1291), (786, 1260)),
        ((784, 1216), (768, 1164), (768, 1120)),
        ((768, 1084), (775, 1064), (775, 1038)),
        ((775, 991), (753, 941), (744, 893)),
        ((732, 844), (733, 799), (758, 779)),
    ]))
    # Torso: a smooth neutral convex front, with no pectoral/breast patches.
    polygon(im, curve((706, 333), [
        ((708, 360), (706, 378), (685, 391)),
        ((661, 402), (634, 420), (624, 467)),
        ((618, 517), (635, 569), (649, 609)),
        ((664, 650), (674, 672), (674, 688)),
        ((674, 724), (652, 763), (644, 801)),
        ((634, 841), (651, 870), (701, 870)),
        ((746, 858), (799, 861), (839, 869)),
        ((872, 864), (886, 838), (878, 801)),
        ((868, 763), (848, 722), (848, 688)),
        ((848, 652), (872, 588), (883, 541)),
        ((894, 493), (892, 449), (870, 421)),
        ((850, 397), (817, 395), (793, 383)),
        ((777, 371), (777, 349), (778, 333)),
    ]))
    # Near leg and toe point diagonally toward image-left, not away/rear.
    polygon(im, curve((671, 795), [
        ((639, 827), (634, 864), (638, 905)),
        ((644, 954), (655, 1007), (655, 1038)),
        ((655, 1073), (648, 1095), (648, 1120)),
        ((648, 1171), (666, 1225), (670, 1260)),
        ((670, 1290), (645, 1315), (612, 1332)),
        ((589, 1345), (585, 1357), (601, 1365)),
        ((624, 1370), (678, 1368), (706, 1368)),
        ((729, 1368), (737, 1354), (733, 1334)),
        ((729, 1308), (737, 1280), (739, 1260)),
        ((742, 1223), (752, 1167), (752, 1120)),
        ((752, 1088), (756, 1064), (756, 1038)),
        ((756, 991), (780, 937), (779, 894)),
        ((779, 849), (758, 819), (728, 805)),
        ((706, 794), (683, 789), (671, 795)),
    ]))
    # Near arm: same full cross-thickness but shorter illustrated reach than
    # front; continuous root merges into torso without shoulder/joint marks.
    polygon(im, curve((700, 403), [
        ((658, 397), (629, 408), (601, 414)),
        ((564, 414), (534, 421), (498, 421)),
        ((463, 421), (440, 417), (414, 422)),
        ((385, 427), (354, 433), (328, 433)),
        ((308, 433), (294, 425), (274, 425)),
        ((248, 425), (231, 438), (231, 458)),
        ((231, 479), (252, 491), (277, 491)),
        ((293, 491), (304, 504), (314, 500)),
        ((322, 496), (323, 485), (328, 483)),
        ((355, 483), (385, 492), (414, 495)),
        ((444, 499), (467, 495), (498, 495)),
        ((533, 495), (565, 502), (601, 502)),
        ((631, 503), (640, 518), (648, 539)),
        ((667, 515), (692, 462), (700, 403)),
    ]))
    ellipse(im, (679, 168, 819, 352))
    # One broad front-left light plane, not anatomy or a face feature.
    soft_shade(im, (792, 922, 889, 1353), 172, 28)
    soft_shade(im, (625, 371, 762, 803), 208, 35)
    soft_shade(im, (681, 187, 742, 335), 210, 24)
    return im


def save(name, im):
    OUT.mkdir(parents=True, exist_ok=True)
    im = im.resize((N, N), Image.Resampling.LANCZOS)
    path = OUT / f'{name}-guide.png'
    im.save(path)
    bounds = Image.eval(im.convert('L'), lambda p: 255-p).getbbox()
    assert bounds and min(bounds[0], bounds[1], N-bounds[2], N-bounds[3]) >= 120
    assert bounds[1] in range(165, 169) and bounds[3] in range(1368, 1372)
    assert im.getpixel((0, 0)) == (255,)*3
    if name == 'side':
        # No lateral T, one superimposed foot/leg, and left-pointing toe.
        assert bounds[2]-bounds[0] < 260
        assert im.getpixel((400, 458)) == (255,)*3
        assert im.getpixel((1100, 458)) == (255,)*3
        assert im.getpixel((650, 1350)) != (255,)*3
        assert im.getpixel((870, 1350)) == (255,)*3
    elif name == 'back':
        assert bounds[2]-bounds[0] in range(1265, 1271)
        assert im.getpixel((768, 1100)) == (255,)*3
        assert im.getpixel((150, 458)) != (255,)*3
        assert im.getpixel((1380, 458)) != (255,)*3
    elif name == 'three-quarter':
        assert 950 < bounds[2]-bounds[0] < 1100
        assert im.getpixel((300, 458)) != (255,)*3
        assert im.getpixel((1200, 458)) != (255,)*3
        assert im.getpixel((150, 458)) == (255,)*3
        assert im.getpixel((760, 1100)) == (255,)*3
    print(json.dumps({'view': name, 'bounds': bounds, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}))


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if mode not in ('side', 'back', 'three-quarter', 'all'):
        raise SystemExit('choose side, back, three-quarter or all')
    front = ROOT / 'design/ghosts/evidence/round7-guide-001/front-guide.png'
    assert hashlib.sha256(front.read_bytes()).hexdigest() == FRONT_SHA
    if mode in ('side', 'all'):
        save('side', side())
    if mode in ('back', 'all'):
        save('back', back())
    if mode in ('three-quarter', 'all'):
        save('three-quarter', three_quarter())


if __name__ == '__main__':
    main()
