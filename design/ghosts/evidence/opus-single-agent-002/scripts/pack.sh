#!/bin/bash
# pack.sh <tag>: render game-LOD + close-ups for current model and build critic panels in iter/<tag>/critic/
E=$(dirname $0)/..; T=$1
cat $E/scripts/render.py > /tmp/_p.py
cat >> /tmp/_p.py <<PY
import math, os
sc=bpy.context.scene
exec(open('/work/bake.py').read())
hi=bpy.data.objects['GhostHigh']; gm=bpy.data.objects['GhostGame']
hi.hide_render=True; gm.hide_render=False; s0=sc.cycles.samples; sc.cycles.samples=96
render_views('${T}_game',('front','side','tq','back'))
sc.cycles.samples=s0; hi.hide_render=False; gm.hide_render=True
os.makedirs('/work/out/${T}_close',exist_ok=True)
def shot(name,loc,rot,scale=None,lens=None):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]
    if scale: o.data.type='ORTHO'; o.data.ortho_scale=scale
    else: o.data.type='PERSP'; o.data.lens=lens
    o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]
    sc.camera=o; sc.render.filepath=f'/work/out/${T}_close/{name}.png'; bpy.ops.render.render(write_still=True)
shot('torsoFront',(0.0146,-3,1.22),(90,0,0),scale=0.75)
shot('torso3q',(1.3,-1.6,1.3),(90,0,39),lens=50)
shot('torsoBack',(0,3,1.22),(90,0,180),scale=0.75)
shot('legsFront',(0.0146,-3,0.45),(90,0,0),scale=1.0)
shot('legs3q',(1.6,-1.9,0.5),(90,0,40),lens=50)
shot('handTop',(0.74,0,3),(0,0,0),scale=0.3)
shot('handFront',(0.74,-3,1.36),(90,0,0),scale=0.3)
import mathutils
def look(name,loc,tgt,lens=50):
    if name not in bpy.data.objects:
        c=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    o=bpy.data.objects[name]; o.data.type='PERSP'; o.data.lens=lens; o.location=loc
    o.rotation_euler=(mathutils.Vector(tgt)-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sc.camera=o; sc.render.filepath=f'/work/out/${T}_close/{name}.png'; bpy.ops.render.render(write_still=True)
look('feet3q',(0.55,-0.6,0.25),(0.21,-0.1,0.04),lens=70)
shot('headSide',(3,0,1.66),(90,0,90),scale=0.45)
shot('faceFront',(0.0146,-3,1.67),(90,0,0),scale=0.32)
shot('shoulder3q',(0.9,-0.9,1.45),(85,0,45),lens=50)
shot('shoulderFront',(0.25,-3,1.38),(90,0,0),scale=0.35)
shot('elbowFront',(0.5,-3,1.36),(90,0,0),scale=0.25)
shot('elbowTop',(0.5,0,3),(0,0,0),scale=0.25)
shot('kneeFront',(0.15,-3,0.48),(90,0,0),scale=0.3)
shot('knee3q',(0.75,-0.8,0.5),(90,0,45),lens=50)
shot('handPalm',(0.76,0,-1.5),(180,0,0),scale=0.28)
PY
scp -q -o ControlMaster=no -o ControlPath=none $E/scripts/bake.py spark-b:/home/derrick/aerobeat-opus-single-002/bake.py
OUT=$($E/scripts/run.sh /tmp/_p.py); echo "$OUT" | head -2; echo "$OUT" | grep -q "^ERR" && { echo "$OUT" | tail -8; exit 1; }
$E/scripts/fetch.sh ${T}_game $E/iter/$T/game && $E/scripts/fetch.sh ${T}_close $E/iter/$T/close && python3 $E/scripts/panels.py $E/iter/$T
$E/scripts/refm.sh $T >/dev/null && for f in $E/iter/$T/refm/m*.png; do cp $f $E/iter/$T/critic/0-PRIMARY-$(basename $f); done
python3 $E/scripts/turnpanel.py $E/iter/$T; rm -f $E/iter/$T/critic/12-matched-*
