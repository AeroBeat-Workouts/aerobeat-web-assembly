E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b48.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.29,-0.005,1.415, 0.065,0.08,0.065, 0.034)","(0.255,-0.01,1.425, 0.075,0.09,0.07, 0.03)")
R("(0.215,0.0,1.465, 0.03,0.08,0.03, -0.009)","(0.19,0.0,1.47, 0.03,0.08,0.03, -0.006)")
open(E+'params_b49.py','w').write(s)
