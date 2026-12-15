"""Build the jab-v2 gallery by default, or select a cross, lead hook or rear hook."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
modes = parser.add_mutually_exclusive_group()
modes.add_argument('--cross', action='store_true', help='Use cross-v1 frames and captions')
modes.add_argument('--hook', action='store_true', help='Use lead-hook-v1 frames and captions')
modes.add_argument('--rear-hook', action='store_true', help='Use rear-hook-v1 frames and captions')
args = parser.parse_args()
view_tip = ('the arc of the glove from windup through follow-through' if args.hook or args.rear_hook
            else 'both gloves during windup and the extra reach after contact')
if args.rear_hook:
    folder, punch, heading = 'rear-hook-v1', 'rear hook', 'Rear hook v1'
    intro = ('The rear hook uses the right hand in orthodox and the left hand in southpaw. '
             'The elbow stays bent as the glove sweeps across and the lead shoulder retreats.')
elif args.hook:
    folder, punch, heading = 'lead-hook-v1', 'lead hook', 'Lead hook v1'
    intro = ('The lead hook uses the left hand in orthodox and the right hand in southpaw. '
             'The elbow stays bent as the glove sweeps across and the opposite shoulder retreats.')
elif args.cross:
    folder, punch, heading = 'cross-v1', 'cross', 'Cross v1'
    intro = ('The cross is a rear straight: right hand in orthodox, left hand in southpaw. '
             'The lead shoulder retreats as the rear glove extends.')
else:
    folder, punch, heading = 'jab-v2', 'jab', 'Jab v2'
    intro = ('Orthodox leads with the left foot and glove. Southpaw leads with the right. '
             'The opposite shoulder turns back as the jab extends.')
root = Path(__file__).resolve().parents[1] / folder
phases = ['base', 'windup', 'contact', 'follow', 'recovery']
labels = ['Guard', 'Windup', 'Contact', 'Follow-through', 'Recovery']
font = ImageFont.truetype('DejaVuSans-Bold.ttf', 23)
page = f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Boxing · {heading}</title>
''' + '''<style>body{background:#09101e;color:white;margin:3% auto;width:94%;max-width:1500px;font:16px/1.45 system-ui}a{color:#73ecfc}img{display:block;width:100%}h2{margin-top:2em}nav{display:flex;gap:1em;flex-wrap:wrap}div{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;font-size:clamp(11px,1.5vw,20px);margin-bottom:1em}</style>
''' + f'''<h1>Boxing · {heading}</h1><p>{intro} Read each row left to right. Start with the ¾ row to see {view_tip}. The three-quarter and side cameras switch sides with the stance.</p>
<a href="guards.jpg"><img src="guards.jpg" alt="Both guards, front and three-quarter views"></a><nav>'''
guards = Image.new('RGB', (1792, 1220), '#162337')
sections = ''
for row, (style, avatar) in enumerate([('male', 'A'), ('female', 'B')]):
    for col, guard in enumerate(['orthodox', 'southpaw']):
        key = f'{style}-{guard}'
        name = f'{avatar} · {guard.title()}'
        page += f'<a href="#{key}">{name}</a>'
        sections += f'<h2 id="{key}">{name}</h2><a href="{key}.jpg"><img src="{key}.jpg" alt="{name} {punch} sequence"></a><p>Open an original frame:</p>'
        out = Image.new('RGB', (2120, 1830), '#131d30')
        draw = ImageDraw.Draw(out)
        for j, view in enumerate(['front', 'quarter', 'side']):
            title = ['Front', '¾', 'Side'][j]
            sections += f'<strong>{title}</strong><div>'
            paths = [f'{key}-boxing-{p}-{view}.png' for p in phases]
            frames = [Image.open(root / path) for path in paths]
            boxes = [im.getbbox() for im in frames]
            lo, hi = min(b[0] for b in boxes), max(b[2] for b in boxes)
            assert lo > 1 and hi < 895 and hi-lo < 680 and all(b[1] > 1 and b[3] < 895 for b in boxes), boxes
            center = (lo+hi)//2
            for i, (img, path, label) in enumerate(zip(frames, paths, labels)):
                x, y = i*424, j*610
                draw.rectangle((x,y,x+422,y+608), fill='#162337' if i%2 == 0 else '#131d30')
                draw.text((x+212,y+31), label, anchor='mm', font=font, fill='#91e5ff')
                if i == 0:
                    draw.text((x+13,y+74), title, font=font, fill='#b1c4da')
                crop = img.crop((center-344,0,center+344,896)).resize((424,552), Image.Resampling.LANCZOS)
                out.paste(crop, (x,y+53), crop)
                sections += f'<a href="{path}">{label}</a>'
                if i == 0 and j < 2:
                    gx, gy = col*896+j*448, row*610
                    guards.paste(crop, (gx+12,gy+53), crop)
                    ImageDraw.Draw(guards).text((gx+224,gy+31), name+' · '+title, anchor='mm', font=font, fill='#91e5ff')
            sections += '</div>'
        out.save(root / f'{key}.jpg', quality=96, subsampling=0)
guards.save(root / 'guards.jpg', quality=96, subsampling=0)
(root / 'index.html').write_text(page+'</nav>'+sections+'</html>\n')
