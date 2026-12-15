"""Compare Avatar A's orthodox idle loops for four bars at 120 BPM."""
import argparse
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont


CYAN = '#73ecfc'
LABEL = ImageFont.truetype('DejaVuSans-Bold.ttf', 21)
TITLE = ImageFont.truetype('DejaVuSans-Bold.ttf', 28)


def compose(current, bounce, frame):
    image = Image.new('RGB', (1120, 1216), '#09101e')
    draw = ImageDraw.Draw(image)
    draw.text((560, 28), 'Avatar A · Orthodox idle · 120 BPM', 'white', LABEL, anchor='mm')
    draw.line((560, 52, 560, 1200), '#27364a')
    draw.line((16, 656, 1104, 656), '#27364a')
    for x, folder, title in [(0, current, '1 · Current forward/back'), (560, bounce, '2 · Knee bounce')]:
        draw.text((x + 280, 70), title, CYAN, TITLE, anchor='mm')
        for y, view, label in [(96, 'front', 'Front'), (656, 'quarter', '¾ view')]:
            draw.text((x + 24, y + 30), label, 'white', LABEL, anchor='lm')
            with Image.open(folder / f'{view}-{frame:04d}.png') as source:
                pose = source.convert('RGBA')
                image.paste(pose, (x, y), pose)
    return image.tobytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('current', type=Path, metavar='CURRENT')
    parser.add_argument('bounce', type=Path, metavar='BOUNCE')
    parser.add_argument('output', metavar='OUTPUT.mp4')
    args = parser.parse_args()
    # At 60 fps one beat is 30 frames. Repeat without duplicating the endpoint.
    beat = [compose(args.current, args.bounce, frame) for frame in range(30)]
    command = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', '1120x1216', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast',
               '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args.output]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for _ in range(16):
            for frame in beat:
                encoder.stdin.write(frame)
    if encoder.returncode:
        raise SystemExit(encoder.returncode)


if __name__ == '__main__':
    main()
