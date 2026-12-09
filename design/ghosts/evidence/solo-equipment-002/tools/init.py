exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read());setup_scene();clear()
hands={}
hm=mat('hand',(.1,.7,.8),.6)
for lod in ('low','high'):
  for h in ('left','right'):
    o=load_obj(R/'hands'/f'hand-{lod}-{h}.obj','H_'+lod+h);o.data.materials.append(hm);hands[lod+h]=o
import json as _j
FREE={float(k):v for k,v in _j.load(open(R/'out'/'free16.json')).items()} if (R/'out'/'free16.json').exists() else None
GD=_j.load(open(R/'glovepts.json'));PTS=[g2b(p) for p in GD['pts']]
print('init ok',FREE is None)
