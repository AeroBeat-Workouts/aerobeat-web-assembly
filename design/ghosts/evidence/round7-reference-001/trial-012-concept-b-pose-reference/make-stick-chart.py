"""Pure 2D joint-layout chart. No body outline, muscle widths, surface or depth."""
from pathlib import Path
from PIL import Image, ImageDraw


def main():
    image = Image.new('RGB', (1024, 1024), 'white')
    draw = ImageDraw.Draw(image)
    ink = '#303030'
    # Centerline skeleton only. All arm joints and hand endpoints share y=300.
    left_arm = [(400, 300), (295, 300), (190, 300), (130, 300)]
    right_arm = [(624, 300), (729, 300), (834, 300), (894, 300)]
    spine = [(512, 220), (512, 300), (512, 570)]
    hips = [(452, 570), (572, 570)]
    legs = [[hips[0], (452, 730), (452, 910)],
            [hips[1], (572, 730), (572, 910)]]
    for path in [left_arm, right_arm, spine, [left_arm[0], right_arm[0]], hips, *legs,
                 [(452, 910), (452, 950)], [(572, 910), (572, 950)]]:
        draw.line(path, fill=ink, width=5)
    draw.ellipse((470, 126, 554, 210), outline=ink, width=5)
    for x, y in [*left_arm, *right_arm, (512, 300), *hips,
                 (452, 730), (572, 730), (452, 910), (572, 910)]:
        draw.ellipse((x-7, y-7, x+7, y+7), fill=ink)
    image.save(Path(__file__).with_name('stick-t-pose.png'))


if __name__ == '__main__':
    main()
