"""Builds shots/comparison.jpg (current bubble theme vs. this concept) and contact-sheet.jpg
from the screenshots in shots/. Called by shots.mjs; needs Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
SHOTS = HERE / 'shots'
CURRENT = HERE / '../../theme-demo/truescale-shots/aero-gpu-16x10.jpg'


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf'):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def label(im, text, size=30):
    d = ImageDraw.Draw(im)
    f = font(size)
    w = d.textlength(text, font=f)
    d.rounded_rectangle((14, 14, 14 + w + 28, 14 + size + 22), radius=12, fill=(10, 40, 110))
    d.text((28, 24), text, font=f, fill='white')
    return im


def comparison():
    new = SHOTS / 'home-idle.jpg'
    if not new.exists() or not CURRENT.exists():
        return
    a = label(Image.open(CURRENT).convert('RGB').resize((1600, 1000)), 'Current: bubbles (frutiger-aero today)')
    b = label(Image.open(new).convert('RGB'), 'Concept: floating frosted-glass panels')
    sheet = Image.new('RGB', (3220, 1000), (255, 255, 255))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (1620, 0))
    sheet.save(SHOTS / 'comparison.jpg', quality=88)
    print('shots/comparison.jpg')


def pop_strip():
    tiles = [SHOTS / f'pop-{i}-zoom.jpg' for i in (1, 2, 3)]
    if not all(t.exists() for t in tiles):
        return
    names = ['1 intact', '2 tear (40 ms)', '3 droplet ring (240 ms)']
    S = 460
    strip = Image.new('RGB', (S * 3 + 40, S), (255, 255, 255))
    for i, t in enumerate(tiles):
        strip.paste(label(Image.open(t).convert('RGB').resize((S, S)), names[i], 24), (i * (S + 20), 0))
    strip.save(SHOTS / 'pop-sequence.jpg', quality=90)
    print('shots/pop-sequence.jpg')


def contact():
    order = [('home-idle', 'Home, idle'), ('home-hover-hero', 'Home, hover hero'), ('home-hold-rec', 'Home, hold 50% on a rec'),
             ('preview-idle', 'Preview, idle'), ('preview-hold-play', 'Preview, hold 50% on Play'), ('preview-select-play', 'Preview, Play selected'),
             ('home-side', '3/4 side view: depth tiers'), ('preview-side', '3/4 side view, preview'), ('pop-sequence', 'Bubble pop: intact, tear, droplets')]
    tiles = [(SHOTS / f'{n}.jpg', t) for n, t in order if (SHOTS / f'{n}.jpg').exists()]
    TW, TH, G = 800, 500, 16
    cols = 3
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * TW + (cols + 1) * G, rows * TH + (rows + 1) * G), (232, 244, 255))
    for i, (p, t) in enumerate(tiles):
        im = Image.open(p).convert('RGB')
        im.thumbnail((TW, TH))
        tile = Image.new('RGB', (TW, TH), (255, 255, 255))
        tile.paste(im, ((TW - im.width) // 2, (TH - im.height) // 2))
        label(tile, t, 20)
        sheet.paste(tile, (G + (i % cols) * (TW + G), G + (i // cols) * (TH + G)))
    sheet.save(HERE / 'contact-sheet.jpg', quality=88)
    print('contact-sheet.jpg')


comparison()
pop_strip()
contact()
