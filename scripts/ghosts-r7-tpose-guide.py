#!/usr/bin/env python3
"""CPU-only concept-B measurement notes and smooth 2D conditioning silhouette.
Run from anywhere: python3 scripts/ghosts-r7-tpose-guide.py
Requires only the already-installed Pillow and Python standard library.
"""
import hashlib
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/round7-guide-001'
SCALE = 4
SIZE = 1536
CENTER = 768
FILL = (193, 193, 193)

# Manually read OUTER body boundaries on the actual original 1024-square PNGs.
# Endpoints are approximate, not subpixel segmentation; cyan bloom is excluded.
SOURCES = {
    'flow': {
        'path': 'design/ghosts/concepts/round3/b-contour-flow.png',
        'sha256': '671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00',
        'head_top_bottom': [[507, 68], [507, 220]],
        'segments': {
            'head_outer': [[455, 140], [559, 140]],
            'shoulder_outer_span': [[367, 300], [660, 300]],
            'torso_lower_chest': [[420, 380], [609, 380]],
            'waist': [[442, 460], [585, 460]],
            'hip_transition': [[420, 548], [617, 548]],
            'upper_arm_image_left_oblique': [[355, 378], [411, 401]],
            'upper_arm_image_right_oblique': [[615, 383], [672, 361]],
            'forearm_image_left_oblique': [[309, 417], [326, 474]],
            'forearm_image_right_oblique': [[702, 415], [683, 465]],
            'thigh_image_left_oblique': [[363, 601], [454, 664]],
            'thigh_image_right_oblique': [[580, 651], [671, 603]],
            'calf_image_left_horizontal': [[325, 780], [402, 780]],
            'calf_image_right_horizontal': [[635, 790], [717, 790]],
        },
    },
    'boxing': {
        'path': 'design/ghosts/concepts/round3/b-contour-boxing.png',
        'sha256': 'f0433c441e1a949532ee5b02e2f1be70ed57f78566a3a4ef2ec3c5970dcf9c51',
        'head_top_bottom': [[511, 44], [511, 210]],
        'segments': {
            'head_outer_excluding_visible_ear': [[455, 110], [570, 110]],
            'shoulder_outer_span': [[365, 260], [679, 260]],
            'torso_lower_chest': [[427, 360], [615, 360]],
            'waist': [[447, 430], [594, 430]],
            'hip_transition': [[429, 515], [624, 515]],
            'thigh_image_left_oblique': [[389, 570], [486, 625]],
            'calf_image_left_horizontal': [[320, 790], [400, 790]],
            'calf_image_right_horizontal': [[646, 790], [726, 790]],
        },
        'occlusion_note': 'Gloves/cuffs and folded arms obstruct reliable arm/upper-chest sections; no arm thickness is claimed from this view.',
    },
}

# One connected right-half outer contour, head crown to crotch; mirrored below.
# Cubic curves keep the exterior smooth without internal primitives/seams.
START = (768, 168)
CURVES = [
    ((807, 168), (832, 204), (832, 250)),
    ((832, 299), (818, 343), (798, 352)),
    ((800, 363), (802, 377), (807, 384)),
    ((832, 397), (869, 392), (899, 400)),
    ((932, 405), (950, 414), (982, 414)),
    ((1020, 414), (1060, 421), (1100, 421)),
    ((1135, 421), (1150, 416), (1180, 421)),
    ((1218, 427), (1252, 433), (1280, 433)),
    ((1303, 433), (1316, 425), (1342, 425)),
    ((1373, 425), (1400, 436), (1400, 458)),
    ((1400, 481), (1374, 491), (1344, 491)),
    ((1323, 491), (1317, 505), (1305, 503)),
    ((1294, 501), (1289, 487), (1280, 483)),
    ((1247, 483), (1219, 491), (1180, 495)),
    ((1147, 499), (1124, 495), (1100, 495)),
    ((1058, 495), (1018, 502), (982, 502)),
    ((949, 502), (933, 513), (922, 528)),
    ((908, 550), (904, 582), (893, 611)),
    ((878, 650), (864, 670), (864, 688)),
    ((864, 720), (879, 752), (890, 780)),
    ((901, 810), (911, 850), (916, 890)),
    ((920, 939), (900, 1008), (900, 1038)),
    ((900, 1067), (898, 1093), (898, 1120)),
    ((898, 1170), (888, 1224), (882, 1260)),
    ((881, 1287), (895, 1309), (898, 1337)),
    ((901, 1357), (895, 1368), (876, 1368)),
    ((852, 1368), (829, 1368), (815, 1368)),
    ((799, 1368), (797, 1356), (800, 1337)),
    ((803, 1305), (814, 1283), (814, 1260)),
    ((811, 1214), (798, 1165), (798, 1120)),
    ((798, 1089), (796, 1067), (796, 1038)),
    ((796, 1008), (782, 945), (780, 902)),
    ((779, 871), (780, 850), (768, 850)),
]


def sample_contour():
    points = [START]
    p = START
    for a, b, c in CURVES:
        for i in range(1, 33):
            t = i / 32
            u = 1 - t
            points.append(tuple(u**3*p[j] + 3*u*u*t*a[j] + 3*u*t*t*b[j] + t**3*c[j] for j in (0, 1)))
        p = c
    return points + [(2*CENTER-x, y) for x, y in reversed(points[:-1])]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, source in SOURCES.items():
        raw = ROOT / source['path']
        assert hashlib.sha256(raw.read_bytes()).hexdigest() == source['sha256'], name
        assert Image.open(raw).size == (1024, 1024)
        head_key = next(iter(source['segments']))
        head_width = math.dist(*source['segments'][head_key])
        source['head_height_px'] = math.dist(*source['head_top_bottom'])
        source['measurements'] = {
            label: {'endpoints_px': ends, 'outer_width_px': round(math.dist(*ends), 2),
                    'ratio_to_same_view_head_width': round(math.dist(*ends)/head_width, 3)}
            for label, ends in source.pop('segments').items()
        }
    image = Image.new('RGB', (SIZE*SCALE, SIZE*SCALE), 'white')
    ImageDraw.Draw(image).polygon([(round(x*SCALE), round(y*SCALE)) for x, y in sample_contour()], fill=FILL)
    image = image.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    # Raster symmetry around the boundary between the two center pixel columns.
    image.paste(image.crop((0, 0, CENTER, SIZE)).transpose(Image.Transpose.FLIP_LEFT_RIGHT), (CENTER, 0))
    image.save(OUT / 'front-guide.png')
    # Small source annotation exists only to let a human audit the chosen sections.
    annotated = Image.new('RGB', (1024, 512), 'white')
    for index, (name, source) in enumerate(SOURCES.items()):
        panel = Image.open(ROOT / source['path']).convert('RGB')
        draw = ImageDraw.Draw(panel)
        for number, measurement in enumerate(source['measurements'].values(), 1):
            a, b = measurement['endpoints_px']
            draw.line([tuple(a), tuple(b)], fill='#ffcc66', width=2)
            for x, y in (a, b):
                draw.ellipse((x-3, y-3, x+3, y+3), fill='#ffcc66')
            draw.text((a[0]-17, a[1]-15), str(number), fill='white', stroke_width=1, stroke_fill='black')
        annotated.paste(panel.resize((512, 512), Image.Resampling.LANCZOS), (index*512, 0))
    annotated.save(OUT / 'measured-source-sections.png')
    joints = {'left_shoulder': [632, 458], 'left_elbow': [436, 458], 'left_wrist': [256, 458],
              'right_shoulder': [904, 458], 'right_elbow': [1100, 458], 'right_wrist': [1280, 458]}
    assert len({p[1] for p in joints.values()}) == 1
    assert joints['left_shoulder'][0] - joints['left_elbow'][0] == joints['right_elbow'][0] - joints['right_shoulder'][0]
    difference = Image.eval(image.convert('L'), lambda p: 255-p)
    bounds = difference.getbbox()
    assert bounds and min(bounds[0], bounds[1], SIZE-bounds[2], SIZE-bounds[3]) >= 120
    assert image.getpixel((0, 0)) == (255, 255, 255)
    assert image.getpixel((768, 600)) == FILL
    assert image.getpixel((768, 1100)) == (255, 255, 255)
    assert image.tobytes() == image.transpose(Image.Transpose.FLIP_LEFT_RIGHT).tobytes()
    report = {
        'purpose': 'Measured-source-informed 2D FLUX conditioning guide; NOT approved anatomy, final reference or 3D model.',
        'source_measurement_method': 'Manual outer-contour endpoint readings on actual original PNGs; approximately +/-4 px per endpoint (up to ~8 px width uncertainty). No glow, interior cyan lines, equipment or muscle edges used as body contour.',
        'sources': SOURCES,
        'inference_limits': ['Posed/foreshortened views do not establish neutral limb lengths, exact joint centers, standing height, side/depth or hidden contours.',
                             'Oblique arm/thigh sections approximate local perpendicular thickness; horizontal calf sections are projected widths, not true diameters.',
                             'Shoulder spans include rounded deltoid caps, not shoulder-joint spacing; hip sections are posed torso/thigh transitions, not an anatomical pelvis measurement.',
                             'Front symmetry, straight lengths, neutral hands and forward feet are authored inferences; no R5, generated R7 or R6 mesh anatomy used.'],
        'guide_authored_px': {'size': [1536, 1536], 'fill_rgb': list(FILL), 'head_width': 128, 'head_height': 184,
                              'head_to_sole_height': 1200, 'rounded_shoulder_envelope_approx': 364,
                              'torso_lower_chest_approx': 280, 'waist': 192, 'hip_transition_approx': 244,
                              'upper_arm_section': 88, 'elbow_section': 74, 'forearm_section': 74,
                              'thigh_section_approx': 136, 'knee_section': 104, 'calf_section': 100, 'ankle_section': 68,
                              'leg_center_x': [688, 848], 'shoulder_elbow_wrist_centers': joints},
        'tests': {'generator': 'PASS', 'full_frame_nonwhite_bounds_xyxy_exclusive': bounds,
                  'minimum_margin_px': min(bounds[0], bounds[1], SIZE-bounds[2], SIZE-bounds[3]),
                  'horizontal_joint_centers_y': 458, 'exact_left_right_pixel_symmetry': True,
                  'opaque_RGB': image.mode == 'RGB'},
        'acceptance': 'Parent must visually judge against originals; coordinate/raster checks DO NOT accept proportions.'
    }
    (OUT / 'measured-proportions.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['tests']))


if __name__ == '__main__':
    main()
