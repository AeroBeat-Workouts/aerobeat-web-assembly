exec(open('/home/derrick/aerobeat-solo-equipment-001/glove.py').read())
GP.clear();KEEP=[];G=build_glove(1);print('tris',tris(G))
ho,co=contain(G);print('hand out',len(ho),'cuff out',len(co))
import collections
c=collections.Counter((round(p.z,2),'+x' if p.x>0 else '-x','palm' if p.y>0 else 'dors') for p in ho);print(sorted(c.items())[:30])
c=collections.Counter((round(p.z,2),round(p.x,1),round(p.y,1)) for p in co);print(sorted(c.items())[:30])
render_prod(G,(0,0,-.03),.6,'glove-it11',res=420,up=(0,0,1),views={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'threeq':(2.1,-2.1,.4)})
