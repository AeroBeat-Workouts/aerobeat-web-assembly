#!/usr/bin/env python3
"""Flat 2D layout sketches for image editing, not meshes or new 3D models.

Pass001 omitted required views and ignored the Saber blade/handle proportion.
These five-slot sketches make the intended projections and common scale explicit.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path('design/ghosts/evidence/turnarounds-001/layout-002')
OUT.mkdir(exist_ok=False)
BG = '#e2e2e2'
WHITE, EDGE, DARK, AQUA = '#f5f6f5', '#777f82', '#596368', '#a9e1dc'
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 34)

def canvas():
    image = Image.new('RGB', (1536, 1536), BG)
    draw = ImageDraw.Draw(image)
    for text, x, y in [('FRONT',256,48),('SIDE',768,48),('BACK',1280,48),('TOP',384,808),('3/4',1152,808)]:
        draw.text((x,y), text, font=FONT, fill='#343e43', anchor='mt')
    return image, draw

def saber(draw, cx, top, view):
    # One scale: 400px/WU. Configured total1.50, blade1.14, hilt.36.
    scale = 400
    end, shoulder, half = top + 600, top + 456, 24
    if view == 'top':
        draw.rounded_rectangle((cx+18,top-2,cx+106,top+2), radius=2, fill=DARK, outline=EDGE, width=1)
        draw.ellipse((cx-32,top-32,cx+32,top+32), fill=WHITE, outline=EDGE, width=3)
        draw.ellipse((cx-20,top-20,cx+20,top+20), fill=AQUA, outline=EDGE, width=2)
        return
    narrow = 0.82 if view == 'three' else 1
    blade = 19.2 * narrow
    draw.rounded_rectangle((cx-blade,top,cx+blade,shoulder+3),radius=blade,fill=AQUA,outline=EDGE,width=3)
    draw.rounded_rectangle((cx-half*narrow,shoulder,cx+half*narrow,end),radius=20*narrow,fill=WHITE,outline=EDGE,width=3)
    draw.rounded_rectangle((cx-32*narrow,shoulder-2,cx+32*narrow,shoulder+18),radius=8,fill=WHITE,outline=EDGE,width=3)
    draw.rounded_rectangle((cx-16*narrow,shoulder+40,cx+16*narrow,end-15),radius=12,fill=DARK)
    if view in ('front','three'):
        draw.ellipse((cx-9*narrow,shoulder+23,cx+9*narrow,shoulder+41),fill=AQUA,outline=EDGE,width=2)
    side = -1 if view == 'back' else 1
    if view != 'side':
        # Clear hand-loop opening96×64px = .24×.16WU; band12px = .03WU.
        x0, x1 = sorted((cx+side*18, cx+side*106))
        draw.rounded_rectangle((x0,shoulder+12,x1,end-12),radius=34,outline=DARK,width=12)
    else:
        draw.line((cx,shoulder+12,cx,end-12),fill=DARK,width=10)

image, draw = canvas()
saber(draw,256,120,'front')
saber(draw,768,120,'side')
saber(draw,1280,120,'back')
saber(draw,384,1140,'top')
saber(draw,1152,885,'three')
image.save(OUT/'saber-layout.png')

def glove(draw, cx, top, view):
    # One scale: 1750px/WU. Outer .28×.32×.19WU.
    width, height, depth = 490, 560, 332.5
    if view == 'top':
        draw.ellipse((cx-width/2,top-depth/2,cx+width*.35,top+depth/2),fill=WHITE,outline=EDGE,width=4)
        draw.ellipse((cx+width*.16,top-depth*.35,cx+width/2,top+depth*.35),fill=WHITE,outline=EDGE,width=4)
        draw.arc((cx-width*.35,top-depth*.35,cx+width*.2,top+depth*.35),180,360,fill=EDGE,width=3)
        return
    if view == 'side':
        width = depth
        draw.rounded_rectangle((cx-width/2,top,cx+width/2,top+height*.77),radius=width*.44,fill=WHITE,outline=EDGE,width=4)
        draw.ellipse((cx-width*.48,top+height*.28,cx+width*.18,top+height*.72),fill=WHITE,outline=EDGE,width=4)
    else:
        flip = -1 if view == 'back' else 1
        a,b = sorted((cx-flip*width*.5,cx+flip*width*.35))
        draw.rounded_rectangle((a,top,b,top+height*.78),radius=width*.35,fill=WHITE,outline=EDGE,width=4)
        a,b = sorted((cx+flip*width*.13,cx+flip*width*.5))
        draw.ellipse((a,top+height*.25,b,top+height*.73),fill=WHITE,outline=EDGE,width=4)
        if view == 'back':
            draw.rounded_rectangle((cx-width*.25,top+height*.27,cx+width*.24,top+height*.69),radius=65,fill=DARK)
        else:
            # Same restrained dorsal inset in front and 3/4 only.
            badge = 70 if view == 'front' else 55
            draw.ellipse((cx-badge-20,top+height*.3,cx+badge-20,top+height*.3+140),fill=AQUA,outline=EDGE,width=4)
    cuff = width*.72
    draw.rounded_rectangle((cx-cuff/2,top+height*.73,cx+cuff/2,top+height),radius=40,fill=WHITE,outline=EDGE,width=4)
    draw.line((cx-cuff/2+20,top+height*.82,cx+cuff/2-20,top+height*.82),fill=AQUA,width=10)
    draw.line((cx-cuff/2+20,top+height-12,cx+cuff/2-20,top+height-12),fill=DARK,width=12)

image, draw = canvas()
glove(draw,256,130,'front')
glove(draw,768,130,'side')
glove(draw,1280,130,'back')
glove(draw,384,1150,'top')
glove(draw,1152,885,'three')
image.save(OUT/'glove-layout.png')
print('Created two flat2D five-view layout guides; no3Dgeometry or model exported.')
