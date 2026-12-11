"""Authored pose timing and render selection, not recorded gameplay."""
from math import pi,cos

def ease(t):return .5-.5*cos(pi*max(0,min(t,1)))

def sequence(mode):
    if mode=='boxing':
        yield ('guard',1,0,False,2.)
        for h in (1,0,-1):
            for action,s in [('jab',-1),('cross',1),('hook',-1),('uppercut',1)]:
                yield action,s,h,False,1.
        yield 'knee',-1,0,False,1.5
        yield 'knee',1,0,False,1.5
    else:
        for i,vec in enumerate([(0,-1),(0,1),(-1,0),(1,0),(-.707,.707),(.707,-.707),(.707,.707),(-.707,-.707),(0,0),(0,0),(0,-1),(.707,.707)]):
            yield vec,(-1 if i%2==0 else 1),0,i>=10,1.

def reel_frames(mode,fps=24):
    t=0
    for index,(action,s,h,double,duration) in enumerate(sequence(mode)):
        count=round(fps*duration)
        label=str(action) if mode=='boxing' else ['down','up','left','right','up-left','down-right','up-right','down-left','dot-left','dot-right','double-down','double-diagonal'][index]
        if mode=='boxing' and action not in ('guard','knee'):label+='-'+['low','middle','high'][h+1]
        if action=='knee':label+='-left' if s<0 else '-right'
        for i in range(count):
            p=i/count
            if action=='guard':weight=.45*sin(pi*p)**2;phase=0
            elif action=='knee':weight=ease(p/.45)*ease((1-p)/.47);phase=0
            elif action in ('jab','cross'):weight=ease((p-.1)/.32)*ease((1-p)/.48);phase=0
            else:weight=ease(p/.30)*ease((1-p)/.32);phase=ease((p-.28)/.41)
            yield label,i,(mode,t/fps,action,s,h,weight,phase,double)
            t+=1

def draw_reel(sex,mode,version,frames=None,fps=24,res=640,samples=6):
    d=DRESSED[sex];bpy.context.scene.cycles.samples=samples
    # Framing is constant across the entire take.
    target=(0,.18,1.76) if mode=='boxing' else (0,.38,2.32)
    size=4.18 if mode=='boxing' else 5.75
    for n,(label,i,args) in enumerate(reel_frames(mode,fps)):
        if frames is not None and n not in frames:continue
        objs=pose_reel(d,*args)
        render_prod(objs,target,size,'v46kl/'+version+'/'+sex+'-'+mode,res=res,tag='%04d-'%n,up=(0,0,1),views={'front':(1.32,3,.26)})
        print(n,label,i)
