E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b49.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.645,0.0,1.36,0.03,0.028)","(0.645,0.0,1.36,0.027,0.025)")
R("finger_r=[0.0185,0.019,0.0185,0.016]","finger_r=[0.0175,0.0185,0.0175,0.015]")
open(E+'params_b50.py','w').write(s)
