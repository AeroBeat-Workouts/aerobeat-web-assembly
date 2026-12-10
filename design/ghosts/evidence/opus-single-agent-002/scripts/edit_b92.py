E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b91.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.385,0.0,1.354,0.064,0.064,","(0.385,0.0,1.354,0.068,0.07,")
R("(0.44,0.0,1.352,0.066,0.069,","(0.44,0.0,1.352,0.07,0.074,")
open(E+'params_b92.py','w').write(s)
