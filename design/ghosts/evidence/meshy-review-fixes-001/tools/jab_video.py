"""Pair jab-v2, cross-v1 or lead hook-v1 views at normal speed, then replay at quarter speed."""
import argparse
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont


CYAN = '#73ecfc'
LABEL = ImageFont.truetype('DejaVuSans-Bold.ttf', 21)
TITLE = ImageFont.truetype('DejaVuSans-Bold.ttf', 28)
CAPTION = 'Two beats: right steps forward, then left steps back. The supporting foot stays pinned.'


def phase(b, cross=False, hook=False):
    if b < 8 or 10 <= b < 12:
        return 'Orthodox idle'
    if b < 10:
        punch = 'Left hook' if hook else 'Right cross' if cross else 'Left jab'
        return f'{punch} · contact on beat 9'
    if b < 14:
        return 'Switch · right forward' if b < 13 else 'Switch · left back'
    if 22 <= b < 23.6:
        punch = 'Right hook' if hook else 'Left cross' if cross else 'Right jab'
        return f'{punch} · contact on beat 23'
    return 'Southpaw idle'


def compose(folder, frame, speed, avatar, cross=False, hook=False):
    b = frame / 30
    image = Image.new('RGB', (1120, 720), '#09101e')
    draw = ImageDraw.Draw(image)
    title = 'Lead hook v1' if hook else 'Cross v1' if cross else 'Jab v2'
    phase_x = 666 if hook else 610 if cross else 560
    draw.text((24, 32), f'Avatar {avatar} · {title}', 'white', TITLE, anchor='lm')
    draw.text((phase_x, 32), phase(b, cross, hook), CYAN, TITLE, anchor='mm')
    draw.text((1096, 32), speed, 'white', TITLE, anchor='rm')
    draw.text((560, 74), f'120 BPM   ·   Beat {b:05.2f} / 24', 'white', LABEL, anchor='mm')
    draw.line((560, 102, 560, 646), '#27364a')
    for x, view, label in [(0, 'front', 'Front'), (560, 'quarter', '¾ view')]:
        draw.text((x + 280, 74), label, CYAN, LABEL, anchor='mm')
        with Image.open(folder / f'{view}-{frame:04d}.png') as source:
            pose = source.convert('RGBA')
            image.paste(pose, (x, 94), pose)
    switching = 12 <= b < 14
    if switching:
        draw.rectangle((0, 654, 1119, 719), CYAN)
    draw.text((560, 687), CAPTION, '#09101e' if switching else '#bbcbdc', LABEL, anchor='mm')
    return image.tobytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames', type=Path, metavar='FRAMES')
    parser.add_argument('output', metavar='OUTPUT.mp4')
    parser.add_argument('--avatar', choices=['A','B'], default='A')
    punch = parser.add_mutually_exclusive_group()
    punch.add_argument('--cross', action='store_true', help='Label cross-v1 frames instead of jab-v2')
    punch.add_argument('--hook', action='store_true', help='Label lead hook-v1 frames instead of jab-v2')
    args = parser.parse_args()
    command = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', '1120x720', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast',
               '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args.output]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for speed, repeats in [('1× normal', 1), ('¼× replay', 4)]:
            for frame in range(720):
                data = compose(args.frames, frame, speed, args.avatar, args.cross, args.hook)
                for _ in range(repeats):
                    encoder.stdin.write(data)
    if encoder.returncode:
        raise SystemExit(encoder.returncode)


if __name__ == '__main__':
    main()
