from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path(__file__).parent/'attempt-003'
r=json.loads((p/'out/physical-return.json').read_text());assert r['physicalReturn'] and r['exitCode']==0
assert 'LOCAL_DRIVER_COLLECTED; run_exit=0' in (p/'local-return.txt').read_text()
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font=ImageFont.truetype(fontpath,23);small=ImageFont.truetype(fontpath,18)
for name in ['saber','glove']:
 sheet=Image.new('RGB',(1536,1536),(137,137,137));d=ImageDraw.Draw(sheet)
 d.text((24,12),name.upper()+' | EXISTING ASSET PROPORTION GUIDE | ORTHOGRAPHIC',fill='white',font=font)
 for i,label in enumerate(['FRONT','SIDE','BACK','TOP','3q']):
  col=i%3;row=i//3;x=col*512;y=64+row*736
  img=Image.open(p/'out'/f'{name}-{label}.png').convert('RGB');assert img.size==(512,704)
  sheet.paste(img,(x,y));d.text((x+18,y+6),'3/4' if label=='3q' else label,fill='white',font=font)
 # Deliberately no re-fitting or TOP enlargement. All native panels copied 1:1.
 x=1042;y=848
 lines=([ '1.500 WU TOTAL (configured x2)','0.360 hilt / 1.140 blade + tip','400 pixels / WU, all five views','No strap in existing GLB','TOP looks down +Z long axis'] if name=='saber' else ['0.280 W x 0.320 H x 0.190 D WU','Temporary whole-object scaling','1500 pixels / WU, all five views','Existing standard glove blockout','TOP looks from closed knuckles'])
 for line in lines:d.text((x,y),line,fill='white',font=small);y+=40
 d.text((x,y+50),'GUIDE ONLY - NOT FIT OR ART APPROVAL',fill='white',font=small)
 px=200 if name=='saber' else 150
 d.line((x,y+135,x+px,y+135),fill='white',width=3)
 d.text((x,y+145),'0.5 WU' if name=='saber' else '0.1 WU',fill='white',font=small)
 sheet.save(p/(name+'-guide.png'))
